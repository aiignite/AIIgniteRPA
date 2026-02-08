"""Schedule model."""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Integer, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from database import Base


class Schedule(Base):
    __tablename__ = "schedules"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True, index=True)
    workflow_id = Column(UUID(as_uuid=True), ForeignKey("workflows.id"), nullable=False, index=True)
    
    name = Column(String(255), nullable=False)
    cron_expression = Column(String(100), nullable=False)
    is_active = Column(Boolean, default=True)
    
    # Tracking
    next_run = Column(DateTime, nullable=True)
    last_run = Column(DateTime, nullable=True)
    run_count = Column(String(20), default="0")

    # 指定执行节点（可选，为 None 时在本机执行）
    agent_id = Column(UUID(as_uuid=True), ForeignKey("agents.id"), nullable=True, index=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="schedules")
    workflow = relationship("Workflow", back_populates="schedules")
    agent = relationship("Agent")
    instances = relationship("WorkflowInstance", backref="schedule_ref", foreign_keys="WorkflowInstance.schedule_id")

    def __repr__(self):
        return f"<Schedule {self.name} [{self.cron_expression}]>"
