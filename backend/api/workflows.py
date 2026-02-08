"""Workflow API routes."""
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from typing import List, Optional
from uuid import UUID
from urllib.parse import quote
import json
from datetime import datetime

from database import get_db
from models.workflow import Workflow
from models.instance import WorkflowInstance
from models.user import User
from schemas.workflow import WorkflowCreate, WorkflowUpdate, WorkflowResponse, WorkflowListResponse
from auth import get_optional_user, get_current_user

router = APIRouter(prefix="/api/workflows", tags=["workflows"])


def _check_workflow_access(workflow: Workflow, user: Optional[User], require_owner: bool = False):
    """检查用户是否有权访问该流程。admin 可访问所有，其他用户只能访问自己的或公开的。"""
    if not user:
        return  # 无认证模式兼容
    if user.is_admin:
        return  # admin 有最高权限
    if require_owner:
        # 需要所有者权限（编辑/删除）
        if workflow.user_id != user.id:
            raise HTTPException(status_code=403, detail="无权操作此流程")
    else:
        # 只需要查看权限
        if workflow.user_id != user.id and not workflow.is_public:
            raise HTTPException(status_code=403, detail="无权访问此流程")


@router.get("/", response_model=List[WorkflowListResponse])
def list_workflows(
    status: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """List all workflows with optional filtering."""
    query = db.query(Workflow)
    
    # 权限过滤: admin 看所有, 普通用户看自己的 + 公开的
    if current_user:
        if not current_user.is_admin:
            query = query.filter(
                or_(Workflow.user_id == current_user.id, Workflow.is_public == True)
            )
    
    if status:
        query = query.filter(Workflow.status == status)
    if search:
        query = query.filter(Workflow.name.ilike(f"%{search}%"))
    
    workflows = query.order_by(Workflow.updated_at.desc()).offset(skip).limit(limit).all()
    
    # 批量查询每个流程的执行次数
    wf_ids = [wf.id for wf in workflows]
    run_counts: dict = {}
    last_runs: dict = {}
    if wf_ids:
        counts = (
            db.query(WorkflowInstance.workflow_id, func.count(WorkflowInstance.id))
            .filter(WorkflowInstance.workflow_id.in_(wf_ids))
            .group_by(WorkflowInstance.workflow_id)
            .all()
        )
        run_counts = {wid: cnt for wid, cnt in counts}

        # 最近一次执行状态（子查询取每个 workflow 最新实例）
        from sqlalchemy import desc
        for wid in wf_ids:
            last_inst = (
                db.query(WorkflowInstance.status, WorkflowInstance.created_at)
                .filter(WorkflowInstance.workflow_id == wid)
                .order_by(desc(WorkflowInstance.created_at))
                .first()
            )
            if last_inst:
                last_runs[wid] = (last_inst.status, last_inst.created_at)

    result = []
    for wf in workflows:
        owner_name = ""
        if wf.owner:
            owner_name = wf.owner.display_name or wf.owner.username
        lr = last_runs.get(wf.id)
        item = WorkflowListResponse(
            id=wf.id,
            name=wf.name,
            description=wf.description,
            status=wf.status,
            is_public=wf.is_public or False,
            tags=wf.tags or [],
            node_count=len(wf.nodes_data) if wf.nodes_data else 0,
            run_count=run_counts.get(wf.id, 0),
            last_run_status=lr[0] if lr else None,
            last_run_at=lr[1] if lr else None,
            owner_name=owner_name,
            created_at=wf.created_at,
            updated_at=wf.updated_at,
        )
        result.append(item)
    return result


@router.get("/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(
    workflow_id: UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Get a specific workflow by ID."""
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    _check_workflow_access(workflow, current_user)
    return workflow


@router.post("/", response_model=WorkflowResponse, status_code=201)
def create_workflow(
    data: WorkflowCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Create a new workflow."""
    workflow = Workflow(
        name=data.name,
        description=data.description,
        nodes_data=data.nodes_data,
        edges_data=data.edges_data,
        viewport=data.viewport,
        tags=data.tags,
        is_public=data.is_public,
        user_id=current_user.id if current_user else None,
    )
    db.add(workflow)
    db.commit()
    db.refresh(workflow)
    return workflow


@router.put("/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(
    workflow_id: UUID,
    data: WorkflowUpdate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Update a workflow."""
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    _check_workflow_access(workflow, current_user, require_owner=True)
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(workflow, key, value)
    
    db.commit()
    db.refresh(workflow)
    return workflow


@router.delete("/{workflow_id}")
def delete_workflow(
    workflow_id: UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Delete a workflow."""
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    _check_workflow_access(workflow, current_user, require_owner=True)
    
    db.delete(workflow)
    db.commit()
    return {"message": "Workflow deleted"}


@router.post("/{workflow_id}/duplicate", response_model=WorkflowResponse)
def duplicate_workflow(workflow_id: UUID, db: Session = Depends(get_db),
                     current_user: Optional[User] = Depends(get_optional_user)):
    """Duplicate a workflow."""
    original = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not original:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    new_workflow = Workflow(
        name=f"{original.name} (Copy)",
        description=original.description,
        nodes_data=original.nodes_data,
        edges_data=original.edges_data,
        viewport=original.viewport,
        tags=original.tags,
        status="draft",
        user_id=current_user.id if current_user else original.user_id,
    )
    db.add(new_workflow)
    db.commit()
    db.refresh(new_workflow)
    return new_workflow


@router.get("/{workflow_id}/export")
def export_workflow(workflow_id: UUID, db: Session = Depends(get_db)):
    """Export a workflow as JSON file."""
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    export_data = {
        "rpa_copilot_version": "1.0.0",
        "export_type": "workflow",
        "exported_at": datetime.utcnow().isoformat(),
        "workflow": {
            "name": workflow.name,
            "description": workflow.description,
            "nodes_data": workflow.nodes_data or [],
            "edges_data": workflow.edges_data or [],
            "viewport": workflow.viewport or {},
            "tags": workflow.tags or [],
        }
    }

    return JSONResponse(
        content=export_data,
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{quote(workflow.name)}.json"
        }
    )


@router.post("/import")
def import_workflow(file_data: dict, db: Session = Depends(get_db)):
    """Import a workflow from JSON data."""
    # 支持直接 JSON body 导入
    if "workflow" not in file_data and "name" in file_data:
        # 兼容直接传入 workflow 数据
        wf_data = file_data
    elif "workflow" in file_data:
        wf_data = file_data["workflow"]
    else:
        raise HTTPException(status_code=400, detail="Invalid import format: missing 'workflow' key")

    name = wf_data.get("name", "导入的流程")
    # 检查是否有同名流程，如有则添加后缀
    existing = db.query(Workflow).filter(Workflow.name == name).first()
    if existing:
        name = f"{name} (导入)"

    # 兼容 nodes/edges 和 nodes_data/edges_data 两种格式
    nodes = wf_data.get("nodes_data") or wf_data.get("nodes", [])
    edges = wf_data.get("edges_data") or wf_data.get("edges", [])

    workflow = Workflow(
        name=name,
        description=wf_data.get("description", ""),
        nodes_data=nodes,
        edges_data=edges,
        viewport=wf_data.get("viewport", {}),
        tags=wf_data.get("tags", []),
        status="draft",
    )
    db.add(workflow)
    db.commit()
    db.refresh(workflow)
    return workflow


@router.get("/{workflow_id}/stats")
def get_workflow_stats(workflow_id: UUID, db: Session = Depends(get_db)):
    """获取流程统计数据：执行次数、成功率、平均耗时等。"""
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    instances = (
        db.query(WorkflowInstance)
        .filter(WorkflowInstance.workflow_id == workflow_id)
        .all()
    )
    total = len(instances)
    completed = sum(1 for i in instances if i.status == "completed")
    failed = sum(1 for i in instances if i.status == "failed")
    running = sum(1 for i in instances if i.status == "running")

    # 平均耗时（仅已完成的）
    durations = []
    for i in instances:
        if i.started_at and i.finished_at:
            durations.append((i.finished_at - i.started_at).total_seconds())
    avg_duration = round(sum(durations) / len(durations), 1) if durations else 0

    return {
        "workflow_id": str(workflow_id),
        "total_runs": total,
        "completed": completed,
        "failed": failed,
        "running": running,
        "success_rate": round(completed / total * 100, 1) if total > 0 else 0,
        "avg_duration_seconds": avg_duration,
        "node_count": len(workflow.nodes_data) if workflow.nodes_data else 0,
    }
