"""Schedule schemas."""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class ScheduleCreate(BaseModel):
    workflow_id: UUID
    name: str
    cron_expression: str
    is_active: bool = True
    agent_id: Optional[UUID] = None


class ScheduleUpdate(BaseModel):
    name: Optional[str] = None
    cron_expression: Optional[str] = None
    is_active: Optional[bool] = None
    agent_id: Optional[UUID] = None


class ScheduleResponse(BaseModel):
    id: UUID
    workflow_id: UUID
    name: str
    cron_expression: str
    is_active: bool
    next_run: Optional[datetime]
    last_run: Optional[datetime]
    run_count: str
    created_at: datetime
    updated_at: datetime
    workflow_name: str = ""
    agent_id: Optional[UUID] = None
    agent_name: str = ""

    class Config:
        from_attributes = True
