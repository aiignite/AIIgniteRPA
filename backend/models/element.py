"""UI Element model - for captured screen elements."""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, Float, JSON, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from database import Base
import enum


class ElementType(str, enum.Enum):
    BUTTON = "button"
    INPUT = "input"
    TEXT = "text"
    IMAGE = "image"
    ICON = "icon"
    LINK = "link"
    CHECKBOX = "checkbox"
    DROPDOWN = "dropdown"
    CUSTOM = "custom"


class UIElement(Base):
    __tablename__ = "ui_elements"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True, index=True)
    workflow_id = Column(UUID(as_uuid=True), ForeignKey("workflows.id"), nullable=True, index=True)
    
    name = Column(String(255), nullable=False)
    element_type = Column(String(50), default=ElementType.CUSTOM.value)
    description = Column(Text, default="")
    
    # Screenshot & template for image matching
    screenshot_path = Column(String(500), nullable=True)  # Full screenshot (legacy)
    template_path = Column(String(500), nullable=True)     # Cropped element image (legacy)
    image_data = Column(Text, nullable=True)               # Base64 encoded image data
    
    # Position info
    x = Column(Float, nullable=True)
    y = Column(Float, nullable=True)
    width = Column(Float, nullable=True)
    height = Column(Float, nullable=True)
    
    # Image matching settings
    match_threshold = Column(Float, default=0.8)
    
    # Additional extra data
    extra_data = Column(JSON, default=dict)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="elements")
    workflow = relationship("Workflow", back_populates="elements")

    def __repr__(self):
        return f"<UIElement {self.name} [{self.element_type}]>"
