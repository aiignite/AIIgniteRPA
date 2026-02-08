"""Instance API routes."""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from uuid import UUID
from datetime import datetime
import threading

from database import get_db, SessionLocal
from models.instance import WorkflowInstance, InstanceStatus
from models.workflow import Workflow
from models.agent import Agent
from models.user import User
from auth import get_optional_user
from schemas.instance import InstanceCreate, InstanceUpdate, InstanceResponse, InstanceListResponse
from engine.executor import WorkflowExecutor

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
    
    # Start execution in background thread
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
    
    executor = _running_executors.get(str(instance_id))
    if executor:
        executor.stop()
        return {"message": "Instance stopped"}
    
    # If no executor found, just update status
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
    
    # Stop if running
    executor = _running_executors.get(str(instance_id))
    if executor:
        executor.stop()
    
    db.delete(instance)
    db.commit()
    return {"message": "Instance deleted"}
