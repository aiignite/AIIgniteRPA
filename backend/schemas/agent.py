"""执行节点 schemas"""
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from uuid import UUID


class AgentRegister(BaseModel):
    name: str
    host: str
    port: int
    description: str = ""
    tags: List[str] = []


class AgentUpdate(BaseModel):
    name: Optional[str] = None
    host: Optional[str] = None
    port: Optional[int] = None
    description: Optional[str] = None
    tags: Optional[List[str]] = None
    is_active: Optional[bool] = None


class AgentResponse(BaseModel):
    id: UUID
    name: str
    host: str
    port: int
    description: str
    tags: List[str]
    status: str
    last_heartbeat: Optional[datetime]
    is_active: bool
    is_online: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
