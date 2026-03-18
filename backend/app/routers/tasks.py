import uuid
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.dependencies import get_db, get_current_user
from app.models.user import User
from app.schemas.task import PaginatedTaskResponse, TaskCreate, TaskResponse, TaskUpdate
from app.services import task_service
from app.services.task_service import ForbiddenError

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


def _get_task_or_error(db, task_id, user_id):
    """Helper to handle 403/404 logic for all task endpoints."""
    try:
        task = task_service.get_task_by_id(db, task_id, user_id)
    except ForbiddenError:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        task = task_service.create_task(db, current_user.id, payload)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return task


@router.get("", response_model=PaginatedTaskResponse)
def list_tasks(
    filter: Literal["all", "completed", "pending", "today", "high"] = Query("all"),
    sort: Literal["deadline", "priority", "created_at"] = Query("created_at"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return task_service.get_tasks(db, current_user.id, filter_by=filter, sort_by=sort, page=page, limit=limit)


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = _get_task_or_error(db, task_id, current_user.id)
    return task


@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: uuid.UUID,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = _get_task_or_error(db, task_id, current_user.id)
    try:
        return task_service.update_task(db, task, payload)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.delete("/{task_id}", status_code=status.HTTP_200_OK)
def delete_task(
    task_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = _get_task_or_error(db, task_id, current_user.id)
    task_service.soft_delete_task(db, task)
    return {"detail": "Task deleted"}


@router.patch("/{task_id}/complete", response_model=TaskResponse)
def toggle_complete(
    task_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = _get_task_or_error(db, task_id, current_user.id)
    return task_service.toggle_complete(db, task)
