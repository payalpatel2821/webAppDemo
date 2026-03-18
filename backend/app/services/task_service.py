import math
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import case
from sqlalchemy.orm import Session

from app.models.task import PriorityEnum, Task
from app.schemas.task import TaskCreate, TaskUpdate

PRIORITY_ORDER = {PriorityEnum.HIGH: 3, PriorityEnum.MEDIUM: 2, PriorityEnum.LOW: 1}


def _compute_reminder_time(deadline: datetime, offset_minutes: int) -> datetime:
    return deadline - timedelta(minutes=offset_minutes)


def create_task(db: Session, user_id: uuid.UUID, payload: TaskCreate) -> Task:
    now = datetime.now(timezone.utc)
    if payload.deadline.tzinfo is None:
        payload.deadline = payload.deadline.replace(tzinfo=timezone.utc)
    if payload.deadline <= now:
        raise ValueError("Deadline must be a future datetime")

    reminder_time = None
    if payload.reminder_enabled and payload.reminder_offset_minutes:
        reminder_time = _compute_reminder_time(payload.deadline, payload.reminder_offset_minutes)

    task = Task(
        user_id=user_id,
        title=payload.title,
        description=payload.description,
        priority=payload.priority,
        deadline=payload.deadline,
        reminder_enabled=payload.reminder_enabled,
        reminder_offset_minutes=payload.reminder_offset_minutes,
        reminder_time=reminder_time,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def get_tasks(
    db: Session,
    user_id: uuid.UUID,
    filter_by: str = "all",
    sort_by: str = "created_at",
    page: int = 1,
    limit: int = 50,
):
    query = db.query(Task).filter(Task.user_id == user_id, Task.is_deleted == False)

    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = now.replace(hour=23, minute=59, second=59, microsecond=999999)

    if filter_by == "completed":
        query = query.filter(Task.is_completed == True)
    elif filter_by == "pending":
        query = query.filter(Task.is_completed == False)
    elif filter_by == "today":
        query = query.filter(Task.deadline >= today_start, Task.deadline <= today_end)
    elif filter_by == "high":
        query = query.filter(Task.priority == PriorityEnum.HIGH)

    if sort_by == "deadline":
        query = query.order_by(Task.deadline.asc())
    elif sort_by == "priority":
        priority_order = case(
            (Task.priority == PriorityEnum.HIGH, 3),
            (Task.priority == PriorityEnum.MEDIUM, 2),
            (Task.priority == PriorityEnum.LOW, 1),
            else_=0,
        )
        query = query.order_by(priority_order.desc())
    elif sort_by == "created_at":
        query = query.order_by(Task.created_at.desc())

    total = query.count()
    pages = math.ceil(total / limit) if limit > 0 else 1
    items = query.offset((page - 1) * limit).limit(limit).all()

    return {"items": items, "total": total, "page": page, "limit": limit, "pages": pages}


class ForbiddenError(Exception):
    """Raised when a user attempts to access another user's task."""
    pass


def get_task_by_id(db: Session, task_id: uuid.UUID, user_id: uuid.UUID) -> Optional[Task]:
    task = (
        db.query(Task)
        .filter(Task.id == task_id, Task.is_deleted == False)
        .first()
    )
    if task is None:
        return None
    if task.user_id != user_id:
        raise ForbiddenError("Forbidden")
    return task


def update_task(db: Session, task: Task, payload: TaskUpdate) -> Task:
    update_data = payload.model_dump(exclude_unset=True)

    # BUG-007: Validate future deadline on update
    if "deadline" in update_data:
        new_deadline = update_data["deadline"]
        if new_deadline.tzinfo is None:
            new_deadline = new_deadline.replace(tzinfo=timezone.utc)
            update_data["deadline"] = new_deadline
        if new_deadline <= datetime.now(timezone.utc):
            raise ValueError("Deadline must be a future datetime")

    for field, value in update_data.items():
        setattr(task, field, value)

    # BUG-008 + BUG-009: Recalculate reminder_time whenever reminder is enabled with offset
    if task.reminder_enabled and task.reminder_offset_minutes:
        task.reminder_time = _compute_reminder_time(task.deadline, task.reminder_offset_minutes)
        # Ensure reminder_time is timezone-aware for comparison
        reminder_time_aware = task.reminder_time
        if reminder_time_aware is not None and reminder_time_aware.tzinfo is None:
            reminder_time_aware = reminder_time_aware.replace(tzinfo=timezone.utc)
        # BUG-009: Only reset reminder_sent if new reminder_time is in the future
        if reminder_time_aware is not None and reminder_time_aware > datetime.now(timezone.utc):
            task.reminder_sent = False
    elif not task.reminder_enabled:
        task.reminder_time = None
        task.reminder_sent = False

    db.commit()
    db.refresh(task)
    return task


def soft_delete_task(db: Session, task: Task) -> None:
    task.is_deleted = True
    db.commit()


def toggle_complete(db: Session, task: Task) -> Task:
    task.is_completed = not task.is_completed
    db.commit()
    db.refresh(task)
    return task
