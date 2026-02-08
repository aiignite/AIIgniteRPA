"""执行节点 API"""
from datetime import datetime, timedelta
from typing import List, Optional
from uuid import UUID
import io
import os
import zipfile

from fastapi import APIRouter, Depends, Header, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from models.agent import Agent, AgentStatus
from models.user import User
from schemas.agent import AgentRegister, AgentUpdate, AgentResponse
from auth import get_current_user

router = APIRouter(prefix="/api/agents", tags=["agents"])


def _ensure_admin(user: User) -> None:
    if not user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无管理员权限")


def _verify_agent_token(x_agent_token: Optional[str] = Header(None)) -> None:
    """校验 Agent 注册/心跳请求中的 Token。"""
    if settings.AGENT_TOKEN == "change-me":
        # 未配置 Token 时跳过校验（开发模式）
        return
    if x_agent_token != settings.AGENT_TOKEN:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Agent Token 无效")


def _is_online(last_heartbeat: Optional[datetime]) -> bool:
    if not last_heartbeat:
        return False
    return datetime.utcnow() - last_heartbeat <= timedelta(seconds=settings.AGENT_HEARTBEAT_TIMEOUT)


def _build_response(agent: Agent) -> AgentResponse:
    """统一构建 AgentResponse，避免重复代码。"""
    if not agent.is_active:
        online = False
        computed_status = AgentStatus.PENDING.value
    else:
        online = _is_online(agent.last_heartbeat)
        computed_status = AgentStatus.ONLINE.value if online else AgentStatus.OFFLINE.value
    return AgentResponse(
        id=agent.id,
        name=agent.name,
        host=agent.host,
        port=agent.port,
        description=agent.description,
        tags=agent.tags or [],
        status=computed_status,
        last_heartbeat=agent.last_heartbeat,
        is_active=agent.is_active,
        is_online=online,
        created_at=agent.created_at,
        updated_at=agent.updated_at,
    )


@router.get("/", response_model=List[AgentResponse])
def list_agents(
    db: Session = Depends(get_db),
):
    """获取执行节点列表。"""
    agents = db.query(Agent).order_by(Agent.created_at.desc()).all()
    return [_build_response(agent) for agent in agents]


@router.post("/register", response_model=AgentResponse)
def register_agent(
    data: AgentRegister,
    db: Session = Depends(get_db),
    _token: None = Depends(_verify_agent_token),
):
    """Agent 注册或更新（由节点自身调用，需携带 X-Agent-Token）。"""
    agent = db.query(Agent).filter(Agent.name == data.name).first()
    now = datetime.utcnow()
    if agent:
        agent.host = data.host
        agent.port = data.port
        agent.description = data.description
        agent.tags = data.tags
        agent.last_heartbeat = now
        if not agent.is_active:
            agent.status = AgentStatus.PENDING.value
        else:
            agent.status = AgentStatus.ONLINE.value
    else:
        agent = Agent(
            name=data.name,
            host=data.host,
            port=data.port,
            description=data.description,
            tags=data.tags,
            status=AgentStatus.PENDING.value,
            last_heartbeat=now,
            is_active=False,
        )
        db.add(agent)
    db.commit()
    db.refresh(agent)
    return _build_response(agent)


@router.post("/{agent_id}/heartbeat", response_model=AgentResponse)
def heartbeat_agent(
    agent_id: UUID,
    db: Session = Depends(get_db),
    _token: None = Depends(_verify_agent_token),
):
    """Agent 心跳上报（需携带 X-Agent-Token）。"""
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent 不存在")

    agent.last_heartbeat = datetime.utcnow()
    if agent.is_active:
        agent.status = AgentStatus.ONLINE.value
    else:
        agent.status = AgentStatus.PENDING.value
    db.commit()
    db.refresh(agent)
    return _build_response(agent)


@router.put("/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: UUID,
    data: AgentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """更新 Agent 信息。"""
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent 不存在")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(agent, key, value)

    db.commit()
    db.refresh(agent)
    return _build_response(agent)


@router.post("/{agent_id}/approve", response_model=AgentResponse)
def approve_agent(
    agent_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """审批通过 Agent（管理员）。"""
    _ensure_admin(current_user)
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent 不存在")

    agent.is_active = True
    agent.status = AgentStatus.ONLINE.value if _is_online(agent.last_heartbeat) else AgentStatus.OFFLINE.value
    db.commit()
    db.refresh(agent)
    return _build_response(agent)


@router.delete("/{agent_id}")
def delete_agent(
    agent_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """删除 Agent（管理员）。"""
    _ensure_admin(current_user)
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent 不存在")
    db.delete(agent)
    db.commit()
    return {"message": "Agent 已删除"}


@router.post("/{agent_id}/check")
def check_agent_connectivity(
    agent_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """主动探测 Agent 连通性。"""
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent 不存在")

    import httpx
    try:
        resp = httpx.get(f"http://{agent.host}:{agent.port}/status", timeout=5)
        if resp.status_code == 200:
            agent.last_heartbeat = datetime.utcnow()
            if agent.is_active:
                agent.status = AgentStatus.ONLINE.value
            db.commit()
            return {"reachable": True, "data": resp.json()}
    except Exception as e:
        if agent.is_active:
            agent.status = AgentStatus.OFFLINE.value
            db.commit()
        return {"reachable": False, "error": str(e)}


@router.get("/download/package")
def download_agent_package():
    """将 agent_client 目录打包为 zip 供下载。"""
    agent_dir = os.path.join(os.path.dirname(__file__), "..", "..", "agent_client")
    agent_dir = os.path.abspath(agent_dir)

    if not os.path.isdir(agent_dir):
        raise HTTPException(status_code=404, detail="agent_client 目录不存在")

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, _dirs, files in os.walk(agent_dir):
            # 跳过 __pycache__、.venv 等
            rel_root = os.path.relpath(root, agent_dir)
            if any(part.startswith((".", "__pycache__", ".venv", "venv")) for part in rel_root.split(os.sep)):
                if rel_root != ".":
                    continue
            for fname in files:
                if fname.endswith((".pyc",)):
                    continue
                full_path = os.path.join(root, fname)
                arc_name = os.path.join("agent_client", os.path.relpath(full_path, agent_dir))
                zf.write(full_path, arc_name)

    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/zip",
        headers={"Content-Disposition": "attachment; filename=agent_client.zip"},
    )
