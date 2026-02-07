"""UI Element schemas."""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class ElementCreate(BaseModel):
    name: str
    element_type: str = "custom"
    description: str = ""
    workflow_id: Optional[UUID] = None
    x: Optional[float] = None
    y: Optional[float] = None
    width: Optional[float] = None
    height: Optional[float] = None
    match_threshold: float = 0.8
    extra_data: dict = {}


class ElementUpdate(BaseModel):
    name: Optional[str] = None
    element_type: Optional[str] = None
    description: Optional[str] = None
    match_threshold: Optional[float] = None
    extra_data: Optional[dict] = None


class ElementResponse(BaseModel):
    id: UUID
    name: str
    element_type: str
    description: str
    workflow_id: Optional[UUID]
    screenshot_path: Optional[str]
    template_path: Optional[str]
    x: Optional[float]
    y: Optional[float]
    width: Optional[float]
    height: Optional[float]
    match_threshold: float
    extra_data: dict
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ScreenCaptureRequest(BaseModel):
    """Request to capture a screen region."""
    x: int
    y: int
    width: int
    height: int
    element_name: str = "Untitled Element"
    element_type: str = "custom"
    workflow_id: Optional[UUID] = None


class ImageMatchRequest(BaseModel):
    """Request to find an element on screen using template matching."""
    template_id: Optional[UUID] = None
    template_path: Optional[str] = None
    threshold: float = 0.8
    region: Optional[dict] = None  # {"x": 0, "y": 0, "width": 1920, "height": 1080}
