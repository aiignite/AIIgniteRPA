"""Workflow instance model."""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, JSON, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from database import Base
import enum


class InstanceStatus(str, enum.Enum):
    PENDING = "pending"
    RUNNING = "running"
    PAUSED = "paused"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class WorkflowInstance(Base):
    __tablename__ = "workflow_instances"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True, index=True)
    workflow_id = Column(UUID(as_uuid=True), ForeignKey("workflows.id"), nullable=False, index=True)
    status = Column(String(20), default=InstanceStatus.PENDING.value, index=True)
    
    # Execution tracking
    current_node_id = Column(String(100), nullable=True)
    progress = Column(Integer, default=0)  # 0-100
    
    # Execution data
    variables = Column(JSON, default=dict)  # Runtime variables
    result = Column(JSON, default=dict)
    error_message = Column(Text, nullable=True)
    
    # Timing
    started_at = Column(DateTime, nullable=True)
    finished_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Trigger info
    triggered_by = Column(String(50), default="manual")  # manual, schedule, api
    schedule_id = Column(UUID(as_uuid=True), ForeignKey("schedules.id"), nullable=True)

    # Agent
    agent_id = Column(UUID(as_uuid=True), ForeignKey("agents.id"), nullable=True, index=True)
    
    # Relationships
    user = relationship("User", back_populates="instances")
    workflow = relationship("Workflow", back_populates="instances")
    logs = relationship("ExecutionLog", back_populates="instance", cascade="all, delete-orphan")
    agent = relationship("Agent", back_populates="instances")

    def __repr__(self):
        return f"<WorkflowInstance {self.id} [{self.status}]>"
