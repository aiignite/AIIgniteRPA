"""Execution logs API routes."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
from datetime import datetime

from database import get_db
from models.log import ExecutionLog
from schemas.log import LogResponse

router = APIRouter(prefix="/api/logs", tags=["logs"])


@router.get("/", response_model=List[LogResponse])
def list_logs(
    instance_id: Optional[UUID] = None,
    level: Optional[str] = None,
    action_type: Optional[str] = None,
    start_time: Optional[datetime] = None,
    end_time: Optional[datetime] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """List execution logs with filtering."""
    query = db.query(ExecutionLog)
    
    if instance_id:
        query = query.filter(ExecutionLog.instance_id == instance_id)
    if level:
        query = query.filter(ExecutionLog.level == level)
    if action_type:
        query = query.filter(ExecutionLog.action_type == action_type)
    if start_time:
        query = query.filter(ExecutionLog.timestamp >= start_time)
    if end_time:
        query = query.filter(ExecutionLog.timestamp <= end_time)
    if search:
        query = query.filter(ExecutionLog.message.ilike(f"%{search}%"))
    
    logs = query.order_by(ExecutionLog.timestamp.desc()).offset(skip).limit(limit).all()
    return logs


@router.get("/{log_id}", response_model=LogResponse)
def get_log(log_id: UUID, db: Session = Depends(get_db)):
    """Get a specific log entry."""
    log = db.query(ExecutionLog).filter(ExecutionLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Log not found")
    return log


@router.delete("/instance/{instance_id}")
def delete_instance_logs(instance_id: UUID, db: Session = Depends(get_db)):
    """Delete all logs for an instance."""
    count = db.query(ExecutionLog).filter(ExecutionLog.instance_id == instance_id).delete()
    db.commit()
    return {"message": f"Deleted {count} log entries"}


@router.get("/stats/summary")
def log_stats(
    instance_id: Optional[UUID] = None,
    db: Session = Depends(get_db)
):
    """Get log statistics."""
    query = db.query(ExecutionLog)
    if instance_id:
        query = query.filter(ExecutionLog.instance_id == instance_id)
    
    total = query.count()
    errors = query.filter(ExecutionLog.level == "error").count()
    warnings = query.filter(ExecutionLog.level == "warning").count()
    
    return {
        "total": total,
        "errors": errors,
        "warnings": warnings,
        "info": total - errors - warnings,
    }
