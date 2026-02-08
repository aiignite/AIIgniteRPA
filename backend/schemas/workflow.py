"""Workflow schemas."""
from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime
from uuid import UUID


class WorkflowCreate(BaseModel):
    name: str
    description: str = ""
    nodes_data: List[Any] = []
    edges_data: List[Any] = []
    viewport: dict = {}
    tags: List[str] = []
    is_public: bool = False


class WorkflowUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    nodes_data: Optional[List[Any]] = None
    edges_data: Optional[List[Any]] = None
    viewport: Optional[dict] = None
    tags: Optional[List[str]] = None
    is_public: Optional[bool] = None


class WorkflowResponse(BaseModel):
    id: UUID
    name: str
    description: str
    status: str
    is_public: bool = False
    nodes_data: List[Any]
    edges_data: List[Any]
    viewport: dict
    tags: List[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class WorkflowListResponse(BaseModel):
    id: UUID
    name: str
    description: str
    status: str
    is_public: bool = False
    tags: List[str]
    node_count: int = 0
    run_count: int = 0
    last_run_status: Optional[str] = None
    last_run_at: Optional[datetime] = None
    owner_name: str = ""
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
