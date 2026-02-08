"""执行节点 API"""
from datetime import datetime, timedelta
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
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
):
    """Agent 注册或更新（由节点自身调用）。"""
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
):
    """Agent 心跳上报。"""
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
