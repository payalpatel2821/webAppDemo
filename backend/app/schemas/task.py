import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, model_validator

from app.models.task import PriorityEnum


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    priority: PriorityEnum = PriorityEnum.MEDIUM
    deadline: datetime
    reminder_enabled: bool = False
    reminder_offset_minutes: Optional[int] = Field(None, gt=0)

    @model_validator(mode="after")
    def reminder_offset_required_when_enabled(self):
        if self.reminder_enabled and self.reminder_offset_minutes is None:
            raise ValueError("reminder_offset_minutes is required when reminder_enabled is true")
        return self


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    priority: Optional[PriorityEnum] = None
    deadline: Optional[datetime] = None
    reminder_enabled: Optional[bool] = None
    reminder_offset_minutes: Optional[int] = Field(None, gt=0)


class TaskResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    title: str
    description: Optional[str]
    priority: PriorityEnum
    deadline: datetime
    reminder_enabled: bool
    reminder_offset_minutes: Optional[int]
    reminder_time: Optional[datetime]
    reminder_sent: bool
    is_completed: bool
    is_deleted: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PaginatedTaskResponse(BaseModel):
    items: list[TaskResponse]
    total: int
    page: int
    limit: int
    pages: int
