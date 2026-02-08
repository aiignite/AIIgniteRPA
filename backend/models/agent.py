"""执行节点模型"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean, Integer, JSON, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from database import Base
import enum


class AgentStatus(str, enum.Enum):
    ONLINE = "online"
    OFFLINE = "offline"
    PENDING = "pending"


class Agent(Base):
    __tablename__ = "agents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), unique=True, nullable=False, index=True)
    host = Column(String(255), nullable=False)
    port = Column(Integer, nullable=False)
    description = Column(Text, default="")
    tags = Column(JSON, default=list)
    status = Column(String(20), default=AgentStatus.PENDING.value, index=True)
    last_heartbeat = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    instances = relationship("WorkflowInstance", back_populates="agent")

    def __repr__(self):
        return f"<Agent {self.name} [{self.status}]>"
