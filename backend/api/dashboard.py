"""Dashboard API routes."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, cast, Date
from datetime import datetime, timedelta
from typing import Optional
from collections import defaultdict

from database import get_db
from models.workflow import Workflow
from models.instance import WorkflowInstance
from models.schedule import Schedule
from models.log import ExecutionLog
from models.user import User
from models.agent import Agent
from auth import get_optional_user
from config import settings

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


def _user_filter_workflow(query, user: Optional[User]):
    """为查询添加用户权限过滤（流程）"""
    if user and not user.is_admin:
        query = query.filter(or_(Workflow.user_id == user.id, Workflow.is_public == True))
    return query


def _user_filter_instance(query, user: Optional[User]):
    """为查询添加用户权限过滤（实例）"""
    if user and not user.is_admin:
        query = query.filter(WorkflowInstance.user_id == user.id)
    return query


def _user_filter_schedule(query, user: Optional[User]):
    """为查询添加用户权限过滤（计划）"""
    if user and not user.is_admin:
        query = query.filter(Schedule.user_id == user.id)
    return query


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Get dashboard overview statistics."""
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=7)

    # Workflow counts
    wf_query = _user_filter_workflow(db.query(Workflow), current_user)
    total_workflows = wf_query.count()
    active_workflows = _user_filter_workflow(
        db.query(Workflow).filter(Workflow.status == "active"), current_user
    ).count()

    # Instance counts
    inst_base = db.query(WorkflowInstance)
    total_instances = _user_filter_instance(inst_base, current_user).count()
    running_instances = _user_filter_instance(
        db.query(WorkflowInstance).filter(WorkflowInstance.status == "running"), current_user
    ).count()
    today_instances = _user_filter_instance(
        db.query(WorkflowInstance).filter(WorkflowInstance.created_at >= today_start), current_user
    ).count()

    # Success rate
    completed = _user_filter_instance(
        db.query(WorkflowInstance).filter(WorkflowInstance.status == "completed"), current_user
    ).count()
    failed = _user_filter_instance(
        db.query(WorkflowInstance).filter(WorkflowInstance.status == "failed"), current_user
    ).count()
    total_finished = completed + failed
    success_rate = round((completed / total_finished * 100), 1) if total_finished > 0 else 0

    # Schedule counts
    sch_base = db.query(Schedule)
    total_schedules = _user_filter_schedule(sch_base, current_user).count()
    active_schedules = _user_filter_schedule(
        db.query(Schedule).filter(Schedule.is_active == True), current_user
    ).count()

    # Error count today
    errors_today = db.query(ExecutionLog).filter(
        ExecutionLog.level == "error",
        ExecutionLog.timestamp >= today_start
    ).count()

    # Recent activity - last 7 days instance count per day (单次聚合查询替代 21 次查询)
    daily_query = _user_filter_instance(
        db.query(
            cast(WorkflowInstance.created_at, Date).label("day"),
            WorkflowInstance.status,
            func.count().label("cnt"),
        ).filter(
            WorkflowInstance.created_at >= week_start,
        ),
        current_user,
    ).group_by("day", WorkflowInstance.status)

    # 按日期组织数据
    day_data: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "success": 0, "failed": 0})
    for row in daily_query.all():
        key = row.day.strftime("%m-%d")
        day_data[key]["total"] += row.cnt
        if row.status == "completed":
            day_data[key]["success"] += row.cnt
        elif row.status == "failed":
            day_data[key]["failed"] += row.cnt

    daily_stats = []
    for i in range(7):
        day_start = today_start - timedelta(days=6 - i)
        key = day_start.strftime("%m-%d")
        entry = day_data.get(key, {"total": 0, "success": 0, "failed": 0})
        daily_stats.append({
            "date": key,
            "total": entry["total"],
            "success": entry["success"],
            "failed": entry["failed"],
        })

    # Agent counts
    total_agents = db.query(Agent).filter(Agent.is_active == True).count()
    heartbeat_cutoff = now - timedelta(seconds=settings.AGENT_HEARTBEAT_TIMEOUT)
    online_agents = db.query(Agent).filter(
        Agent.is_active == True,
        Agent.last_heartbeat >= heartbeat_cutoff,
    ).count()

    return {
        "workflows": {
            "total": total_workflows,
            "active": active_workflows,
        },
        "instances": {
            "total": total_instances,
            "running": running_instances,
            "today": today_instances,
            "success_rate": success_rate,
        },
        "schedules": {
            "total": total_schedules,
            "active": active_schedules,
        },
        "agents": {
            "total": total_agents,
            "online": online_agents,
        },
        "errors_today": errors_today,
        "daily_stats": daily_stats,
    }


@router.get("/recent-instances")
def get_recent_instances(
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Get most recent workflow instances."""
    query = db.query(WorkflowInstance).join(Workflow)
    query = _user_filter_instance(query, current_user)
    instances = query.order_by(WorkflowInstance.created_at.desc()).limit(limit).all()

    return [
        {
            "id": str(inst.id),
            "workflow_name": inst.workflow.name if inst.workflow else "Unknown",
            "status": inst.status,
            "progress": inst.progress,
            "started_at": inst.started_at.isoformat() if inst.started_at else None,
            "finished_at": inst.finished_at.isoformat() if inst.finished_at else None,
            "triggered_by": inst.triggered_by,
        }
        for inst in instances
    ]


@router.get("/recent-logs")
def get_recent_logs(limit: int = 20, db: Session = Depends(get_db)):
    """Get most recent logs."""
    logs = db.query(ExecutionLog).order_by(
        ExecutionLog.timestamp.desc()
    ).limit(limit).all()

    return [
        {
            "id": str(log.id),
            "level": log.level,
            "message": log.message,
            "node_name": log.node_name,
            "action_type": log.action_type,
            "timestamp": log.timestamp.isoformat(),
        }
        for log in logs
    ]
