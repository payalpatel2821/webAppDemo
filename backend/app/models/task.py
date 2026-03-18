import enum
import uuid

from sqlalchemy import (
    Boolean, Column, DateTime, Enum, ForeignKey,
    Index, Integer, String, Text, Uuid,
)
from sqlalchemy.sql import func

from app.database import Base


class PriorityEnum(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(Enum(PriorityEnum), nullable=False, default=PriorityEnum.MEDIUM)
    deadline = Column(DateTime(timezone=True), nullable=False)
    reminder_enabled = Column(Boolean, nullable=False, default=False)
    reminder_offset_minutes = Column(Integer, nullable=True)
    reminder_time = Column(DateTime(timezone=True), nullable=True)
    reminder_sent = Column(Boolean, nullable=False, default=False)
    is_completed = Column(Boolean, nullable=False, default=False)
    is_deleted = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        Index("ix_tasks_user_deleted", "user_id", "is_deleted"),
        Index("ix_tasks_deadline", "deadline"),
        Index("ix_tasks_priority", "priority"),
        Index(
            "ix_tasks_reminder_scheduler",
            "reminder_enabled", "is_completed", "is_deleted", "reminder_sent", "reminder_time",
        ),
    )
