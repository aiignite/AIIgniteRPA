"""Execution log model."""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, Integer, JSON, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from database import Base
import enum


class LogLevel(str, enum.Enum):
    DEBUG = "debug"
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"


class ExecutionLog(Base):
    __tablename__ = "execution_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    instance_id = Column(UUID(as_uuid=True), ForeignKey("workflow_instances.id"), nullable=False, index=True)
    
    # Log details
    node_id = Column(String(100), nullable=True)
    node_name = Column(String(255), nullable=True)
    action_type = Column(String(50), nullable=True)
    level = Column(String(20), default=LogLevel.INFO.value)
    
    message = Column(Text, nullable=False)
    details = Column(JSON, default=dict)
    
    # Screenshot taken during execution
    screenshot_path = Column(String(500), nullable=True)
    
    # Timing
    duration_ms = Column(Integer, default=0)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)

    # Relationships
    instance = relationship("WorkflowInstance", back_populates="logs")

    def __repr__(self):
        return f"<ExecutionLog [{self.level}] {self.message[:50]}>"
