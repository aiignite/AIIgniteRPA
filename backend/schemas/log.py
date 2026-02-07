"""Log schemas."""
from pydantic import BaseModel
from typing import Optional, Any
from datetime import datetime
from uuid import UUID


class LogCreate(BaseModel):
    instance_id: UUID
    node_id: Optional[str] = None
    node_name: Optional[str] = None
    action_type: Optional[str] = None
    level: str = "info"
    message: str
    details: dict = {}
    duration_ms: int = 0


class LogResponse(BaseModel):
    id: UUID
    instance_id: UUID
    node_id: Optional[str]
    node_name: Optional[str]
    action_type: Optional[str]
    level: str
    message: str
    details: dict
    screenshot_path: Optional[str]
    duration_ms: int
    timestamp: datetime

    class Config:
        from_attributes = True


class LogFilter(BaseModel):
    instance_id: Optional[UUID] = None
    level: Optional[str] = None
    action_type: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
