"""Instance schemas."""
from pydantic import BaseModel
from typing import Optional, Any
from datetime import datetime
from uuid import UUID


class InstanceCreate(BaseModel):
    workflow_id: UUID
    triggered_by: str = "manual"
    variables: dict = {}
    agent_id: Optional[UUID] = None


class InstanceUpdate(BaseModel):
    status: Optional[str] = None
    current_node_id: Optional[str] = None
    progress: Optional[int] = None
    result: Optional[dict] = None
    error_message: Optional[str] = None


class InstanceResponse(BaseModel):
    id: UUID
    workflow_id: UUID
    status: str
    current_node_id: Optional[str]
    progress: int
    variables: dict
    result: dict
    error_message: Optional[str]
    started_at: Optional[datetime]
    finished_at: Optional[datetime]
    created_at: datetime
    triggered_by: str
    workflow_name: str = ""
    agent_id: Optional[UUID] = None
    agent_name: str = ""

    class Config:
        from_attributes = True


class InstanceListResponse(BaseModel):
    id: UUID
    workflow_id: UUID
    workflow_name: str = ""
    status: str
    progress: int
    started_at: Optional[datetime]
    finished_at: Optional[datetime]
    created_at: datetime
    triggered_by: str
    agent_id: Optional[UUID] = None
    agent_name: str = ""

    class Config:
        from_attributes = True
