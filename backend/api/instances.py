"""Instance API routes."""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Header
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel
import threading
import logging
import httpx

from config import settings
from database import get_db, SessionLocal
from models.instance import WorkflowInstance, InstanceStatus
from models.workflow import Workflow
from models.agent import Agent, AgentStatus
from models.log import ExecutionLog
from models.user import User
from auth import get_optional_user
from schemas.instance import InstanceCreate, InstanceUpdate, InstanceResponse, InstanceListResponse
from engine.executor import WorkflowExecutor

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/instances", tags=["instances"])

# Track running executors
_running_executors: dict = {}


def _run_workflow(instance_id: UUID, workflow_nodes: list, workflow_edges: list):
    """Run a workflow in a background thread."""
    db = SessionLocal()
    try:
        instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()
        if not instance:
            return
        
        executor = WorkflowExecutor(db)
        _running_executors[str(instance_id)] = executor
        executor.execute(instance, workflow_nodes, workflow_edges)
    finally:
        _running_executors.pop(str(instance_id), None)
        db.close()


def _dispatch_to_agent(agent: Agent, instance_id: UUID, workflow_nodes: list, workflow_edges: list):
    """将工作流派发到远程 Agent 执行。"""
    callback_url = settings.BACKEND_EXTERNAL_URL
    payload = {
        "instance_id": str(instance_id),
        "nodes": workflow_nodes,
        "edges": workflow_edges,
        "callback_url": callback_url,
    }
    try:
        resp = httpx.post(
            f"http://{agent.host}:{agent.port}/execute",
            json=payload,
            timeout=10,
            headers={"X-Agent-Token": settings.AGENT_TOKEN},
        )
        if resp.status_code not in (200, 202):
            raise Exception(f"Agent 返回状态码 {resp.status_code}: {resp.text}")
        logger.info(f"工作流已派发到 Agent {agent.name} ({agent.host}:{agent.port})")
    except Exception as e:
        logger.error(f"派发工作流到 Agent {agent.name} 失败: {e}")
        # 标记实例为失败
        db = SessionLocal()
        try:
            inst = db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()
            if inst:
                inst.status = InstanceStatus.FAILED.value
                inst.error_message = f"派发到 Agent {agent.name} 失败: {e}"
                inst.finished_at = datetime.utcnow()
                db.commit()
        finally:
            db.close()


@router.get("/", response_model=List[InstanceListResponse])
def list_instances(
    workflow_id: Optional[UUID] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    """List workflow instances."""
    query = db.query(WorkflowInstance).options(
        joinedload(WorkflowInstance.workflow),
        joinedload(WorkflowInstance.agent),
    )
    
    # 权限过滤: admin 看所有，普通用户只看自己的
    if current_user and not current_user.is_admin:
        query = query.filter(WorkflowInstance.user_id == current_user.id)
    
    if workflow_id:
        query = query.filter(WorkflowInstance.workflow_id == workflow_id)
    if status:
        query = query.filter(WorkflowInstance.status == status)
    
    instances = query.order_by(WorkflowInstance.created_at.desc()).offset(skip).limit(limit).all()
    
    result = []
    for inst in instances:
        item = InstanceListResponse(
            id=inst.id,
            workflow_id=inst.workflow_id,
            workflow_name=inst.workflow.name if inst.workflow else "",
            status=inst.status,
            progress=inst.progress,
            started_at=inst.started_at,
            finished_at=inst.finished_at,
            created_at=inst.created_at,
            triggered_by=inst.triggered_by,
            agent_id=inst.agent_id,
            agent_name=inst.agent.name if inst.agent else "",
        )
        result.append(item)
    return result


@router.get("/{instance_id}", response_model=InstanceResponse)
def get_instance(instance_id: UUID, db: Session = Depends(get_db)):
    """Get a specific instance."""
    instance = db.query(WorkflowInstance).options(
        joinedload(WorkflowInstance.workflow),
        joinedload(WorkflowInstance.agent),
    ).filter(WorkflowInstance.id == instance_id).first()
    
    if not instance:
        raise HTTPException(status_code=404, detail="Instance not found")
    
    resp = InstanceResponse(
        id=instance.id,
        workflow_id=instance.workflow_id,
        status=instance.status,
        current_node_id=instance.current_node_id,
        progress=instance.progress,
        variables=instance.variables or {},
        result=instance.result or {},
        error_message=instance.error_message,
        started_at=instance.started_at,
        finished_at=instance.finished_at,
        created_at=instance.created_at,
        triggered_by=instance.triggered_by,
        workflow_name=instance.workflow.name if instance.workflow else "",
        agent_id=instance.agent_id,
        agent_name=instance.agent.name if instance.agent else "",
    )
    return resp


@router.post("/", response_model=InstanceResponse, status_code=201)
def create_and_run_instance(data: InstanceCreate, db: Session = Depends(get_db), current_user: Optional[User] = Depends(get_optional_user)):
    """Create a new instance and start execution."""
    workflow = db.query(Workflow).filter(Workflow.id == data.workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    agent = None
    if data.agent_id:
        agent = db.query(Agent).filter(Agent.id == data.agent_id).first()
        if not agent:
            raise HTTPException(status_code=404, detail="Agent 不存在")
        if not agent.is_active:
            raise HTTPException(status_code=400, detail="Agent 已禁用")

    # Create instance
    instance = WorkflowInstance(
        workflow_id=data.workflow_id,
        status=InstanceStatus.PENDING.value,
        triggered_by=data.triggered_by,
        variables=data.variables,
        user_id=current_user.id if current_user else None,
        agent_id=data.agent_id,
    )
    db.add(instance)
    db.commit()
    db.refresh(instance)
    
    # 根据是否指定了 Agent 决定执行方式
    if agent and agent.is_active:
        # 远程派发到 Agent
        thread = threading.Thread(
            target=_dispatch_to_agent,
            args=(agent, instance.id, workflow.nodes_data or [], workflow.edges_data or [])
        )
    else:
        # 本机执行
        thread = threading.Thread(
            target=_run_workflow,
            args=(instance.id, workflow.nodes_data or [], workflow.edges_data or [])
        )
    thread.daemon = True
    thread.start()
    
    return InstanceResponse(
        id=instance.id,
        workflow_id=instance.workflow_id,
        status=instance.status,
        current_node_id=instance.current_node_id,
        progress=instance.progress,
        variables=instance.variables or {},
        result=instance.result or {},
        error_message=instance.error_message,
        started_at=instance.started_at,
        finished_at=instance.finished_at,
        created_at=instance.created_at,
        triggered_by=instance.triggered_by,
        workflow_name=workflow.name,
        agent_id=instance.agent_id,
        agent_name=agent.name if agent else "",
    )


@router.post("/{instance_id}/stop")
def stop_instance(instance_id: UUID, db: Session = Depends(get_db)):
    """Stop a running instance."""
    instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()
    if not instance:
        raise HTTPException(status_code=404, detail="Instance not found")
    
    # 本地执行器
    executor = _running_executors.get(str(instance_id))
    if executor:
        executor.stop()
        return {"message": "Instance stopped"}
    
    # 远程 Agent：向 Agent 发送停止指令
    if instance.agent_id and instance.status in (InstanceStatus.RUNNING.value, InstanceStatus.PENDING.value):
        agent = db.query(Agent).filter(Agent.id == instance.agent_id).first()
        if agent:
            try:
                resp = httpx.post(
                    f"http://{agent.host}:{agent.port}/stop/{instance_id}",
                    headers={"X-Agent-Token": settings.AGENT_TOKEN},
                    timeout=5,
                )
                if resp.status_code == 200:
                    instance.status = InstanceStatus.CANCELLED.value
                    instance.finished_at = datetime.utcnow()
                    db.commit()
                    return {"message": f"已通知 Agent {agent.name} 停止执行"}
            except Exception as e:
                logger.warning(f"通知 Agent 停止失败: {e}")
    
    # 兜底：直接更新状态
    if instance.status in (InstanceStatus.RUNNING.value, InstanceStatus.PENDING.value):
        instance.status = InstanceStatus.CANCELLED.value
        instance.finished_at = datetime.utcnow()
        db.commit()
    
    return {"message": "Instance cancelled"}


@router.delete("/{instance_id}")
def delete_instance(instance_id: UUID, db: Session = Depends(get_db)):
    """Delete an instance."""
    instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()
    if not instance:
        raise HTTPException(status_code=404, detail="Instance not found")
    
    # 停止本地执行器
    executor = _running_executors.get(str(instance_id))
    if executor:
        executor.stop()
    
    # 通知远程 Agent 停止
    if instance.agent_id and instance.status in (InstanceStatus.RUNNING.value, InstanceStatus.PENDING.value):
        agent = db.query(Agent).filter(Agent.id == instance.agent_id).first()
        if agent:
            try:
                httpx.post(
                    f"http://{agent.host}:{agent.port}/stop/{instance_id}",
                    headers={"X-Agent-Token": settings.AGENT_TOKEN},
                    timeout=3,
                )
            except Exception:
                pass  # 删除操作不因通知失败而中断
    
    db.delete(instance)
    db.commit()
    return {"message": "Instance deleted"}


# ---- Agent 回调相关 ----

class AgentCallbackPayload(BaseModel):
    """Agent 执行状态回调。"""
    status: str  # running / completed / failed / cancelled
    progress: int = 0
    current_node_id: Optional[str] = None
    error_message: Optional[str] = None
    result: Optional[dict] = None
    log_entries: Optional[list] = None  # [{level, message, node_id, node_name, action_type, details}]


def _verify_agent_callback_token(x_agent_token: Optional[str] = Header(None)) -> None:
    """校验 Agent 回调请求的 Token。"""
    if settings.AGENT_TOKEN == "change-me":
        return
    if x_agent_token != settings.AGENT_TOKEN:
        raise HTTPException(status_code=401, detail="Agent Token 无效")


@router.post("/{instance_id}/agent-callback")
def agent_callback(
    instance_id: UUID,
    payload: AgentCallbackPayload,
    db: Session = Depends(get_db),
    _token: None = Depends(_verify_agent_callback_token),
):
    """Agent 执行状态回调 — 由远程 Agent 在执行过程中调用。"""
    instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()
    if not instance:
        raise HTTPException(status_code=404, detail="Instance not found")

    # 更新实例状态
    instance.status = payload.status
    instance.progress = payload.progress
    if payload.current_node_id:
        instance.current_node_id = payload.current_node_id
    if payload.error_message:
        instance.error_message = payload.error_message
    if payload.result:
        instance.result = payload.result

    # 判断是否结束
    if payload.status in (InstanceStatus.COMPLETED.value, InstanceStatus.FAILED.value, InstanceStatus.CANCELLED.value):
        instance.finished_at = datetime.utcnow()
        if payload.status == InstanceStatus.COMPLETED.value:
            instance.progress = 100
    elif payload.status == InstanceStatus.RUNNING.value and not instance.started_at:
        instance.started_at = datetime.utcnow()

    # 写入日志条目
    if payload.log_entries:
        for entry in payload.log_entries:
            log = ExecutionLog(
                instance_id=instance_id,
                node_id=entry.get("node_id"),
                node_name=entry.get("node_name"),
                action_type=entry.get("action_type"),
                level=entry.get("level", "info"),
                message=entry.get("message", ""),
                details=entry.get("details", {}),
            )
            db.add(log)

    db.commit()
    return {"message": "ok"}


@router.post("/batch-delete")
def batch_delete_instances(
    ids: list[str] = [],
    db: Session = Depends(get_db),
):
    """批量删除实例。"""
    if not ids:
        return {"deleted": 0}
    deleted = 0
    for id_str in ids:
        try:
            uid = UUID(id_str)
        except ValueError:
            continue
        inst = db.query(WorkflowInstance).filter(WorkflowInstance.id == uid).first()
        if not inst:
            continue
        # 停止运行中的
        executor = _running_executors.get(id_str)
        if executor:
            executor.stop()
        # 删除关联日志
        db.query(ExecutionLog).filter(ExecutionLog.instance_id == uid).delete()
        db.delete(inst)
        deleted += 1
    db.commit()
    return {"deleted": deleted}
