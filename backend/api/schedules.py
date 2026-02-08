"""Schedule API routes."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from croniter import croniter

from database import get_db
from models.schedule import Schedule
from models.workflow import Workflow
from models.agent import Agent
from models.user import User
from auth import get_optional_user
from schemas.schedule import ScheduleCreate, ScheduleUpdate, ScheduleResponse

router = APIRouter(prefix="/api/schedules", tags=["schedules"])


@router.get("/", response_model=List[ScheduleResponse])
def list_schedules(
    workflow_id: Optional[UUID] = None,
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    """List all schedules."""
    query = db.query(Schedule).join(Workflow).options(
        joinedload(Schedule.workflow),
        joinedload(Schedule.agent),
    )
    
    # 权限过滤: admin 看所有，普通用户只看自己的
    if current_user and not current_user.is_admin:
        query = query.filter(Schedule.user_id == current_user.id)
    
    if workflow_id:
        query = query.filter(Schedule.workflow_id == workflow_id)
    if is_active is not None:
        query = query.filter(Schedule.is_active == is_active)
    
    schedules = query.order_by(Schedule.created_at.desc()).all()
    
    result = []
    for sch in schedules:
        # 已通过 join 加载了 Workflow，直接通过关系访问避免 N+1 查询
        wf = sch.workflow if hasattr(sch, 'workflow') else None
        ag = sch.agent if hasattr(sch, 'agent') else None
        result.append(ScheduleResponse(
            id=sch.id,
            workflow_id=sch.workflow_id,
            name=sch.name,
            cron_expression=sch.cron_expression,
            is_active=sch.is_active,
            next_run=sch.next_run,
            last_run=sch.last_run,
            run_count=sch.run_count,
            created_at=sch.created_at,
            updated_at=sch.updated_at,
            workflow_name=wf.name if wf else "",
            agent_id=sch.agent_id,
            agent_name=ag.name if ag else "",
        ))
    return result


@router.get("/{schedule_id}", response_model=ScheduleResponse)
def get_schedule(schedule_id: UUID, db: Session = Depends(get_db)):
    """Get a specific schedule."""
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    
    workflow = db.query(Workflow).filter(Workflow.id == schedule.workflow_id).first()
    return ScheduleResponse(
        id=schedule.id,
        workflow_id=schedule.workflow_id,
        name=schedule.name,
        cron_expression=schedule.cron_expression,
        is_active=schedule.is_active,
        next_run=schedule.next_run,
        last_run=schedule.last_run,
        run_count=schedule.run_count,
        created_at=schedule.created_at,
        updated_at=schedule.updated_at,
        workflow_name=workflow.name if workflow else "",
        agent_id=schedule.agent_id,
        agent_name="",
    )


@router.post("/", response_model=ScheduleResponse, status_code=201)
def create_schedule(data: ScheduleCreate, db: Session = Depends(get_db), current_user: Optional[User] = Depends(get_optional_user)):
    """Create a new schedule."""
    workflow = db.query(Workflow).filter(Workflow.id == data.workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    schedule = Schedule(
        workflow_id=data.workflow_id,
        name=data.name,
        cron_expression=data.cron_expression,
        is_active=data.is_active,
        user_id=current_user.id if current_user else None,
        agent_id=data.agent_id,
    )
    # 计算下次运行时间
    try:
        cron = croniter(data.cron_expression, datetime.utcnow())
        schedule.next_run = cron.get_next(datetime)
    except Exception:
        pass
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
    
    return ScheduleResponse(
        id=schedule.id,
        workflow_id=schedule.workflow_id,
        name=schedule.name,
        cron_expression=schedule.cron_expression,
        is_active=schedule.is_active,
        next_run=schedule.next_run,
        last_run=schedule.last_run,
        run_count=schedule.run_count,
        created_at=schedule.created_at,
        updated_at=schedule.updated_at,
        workflow_name=workflow.name,
        agent_id=schedule.agent_id,
        agent_name="",
    )


@router.put("/{schedule_id}", response_model=ScheduleResponse)
def update_schedule(schedule_id: UUID, data: ScheduleUpdate, db: Session = Depends(get_db)):
    """Update a schedule."""
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(schedule, key, value)
    
    db.commit()
    db.refresh(schedule)
    
    workflow = db.query(Workflow).filter(Workflow.id == schedule.workflow_id).first()
    return ScheduleResponse(
        id=schedule.id,
        workflow_id=schedule.workflow_id,
        name=schedule.name,
        cron_expression=schedule.cron_expression,
        is_active=schedule.is_active,
        next_run=schedule.next_run,
        last_run=schedule.last_run,
        run_count=schedule.run_count,
        created_at=schedule.created_at,
        updated_at=schedule.updated_at,
        workflow_name=workflow.name if workflow else "",
        agent_id=schedule.agent_id,
        agent_name="",
    )


@router.delete("/{schedule_id}")
def delete_schedule(schedule_id: UUID, db: Session = Depends(get_db)):
    """Delete a schedule."""
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    
    db.delete(schedule)
    db.commit()
    return {"message": "Schedule deleted"}


@router.post("/{schedule_id}/toggle")
def toggle_schedule(schedule_id: UUID, db: Session = Depends(get_db)):
    """Toggle schedule active status."""
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    
    schedule.is_active = not schedule.is_active
    db.commit()
    return {"message": f"Schedule {'activated' if schedule.is_active else 'deactivated'}", "is_active": schedule.is_active}
