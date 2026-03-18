"""
Tests for the reminder scheduler service.
Covers R1-R10 test cases from QA report.
"""
import uuid
from datetime import datetime, timedelta, timezone
from unittest.mock import patch, MagicMock

import pytest
from sqlalchemy.orm import Session

from app.database import Base
from app.models.task import Task, PriorityEnum
from app.models.user import User
from app.services.reminder_service import check_and_send_reminders


def _create_user(db: Session) -> User:
    """Insert a test user directly into the DB."""
    from app.services.auth_service import hash_password
    user = User(
        id=uuid.uuid4(),
        name="Reminder Test User",
        email=f"reminder-{uuid.uuid4().hex[:8]}@test.com",
        password_hash=hash_password("testpass123"),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def _create_task(db: Session, user_id: uuid.UUID, **overrides) -> Task:
    """Insert a test task directly into the DB with given overrides."""
    defaults = {
        "id": uuid.uuid4(),
        "user_id": user_id,
        "title": "Reminder Test Task",
        "priority": PriorityEnum.MEDIUM,
        "deadline": datetime.now(timezone.utc) + timedelta(days=1),
        "reminder_enabled": True,
        "reminder_offset_minutes": 30,
        "reminder_time": datetime.now(timezone.utc) - timedelta(minutes=5),  # past = due
        "reminder_sent": False,
        "is_completed": False,
        "is_deleted": False,
    }
    defaults.update(overrides)
    task = Task(**defaults)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@pytest.fixture()
def db_session(setup_database):
    """Provide a raw DB session for direct model manipulation."""
    from tests.conftest import TestingSessionLocal
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


def test_r1_due_reminder_processed(db_session):
    """R1: Task with reminder_time in the past and reminder_sent=False gets processed."""
    user = _create_user(db_session)
    task = _create_task(db_session, user.id, reminder_time=datetime.now(timezone.utc) - timedelta(minutes=5))

    with patch("app.services.reminder_service.SessionLocal", return_value=db_session):
        # Prevent the function from closing our session
        db_session.close = lambda: None
        check_and_send_reminders()

    db_session.refresh(task)
    assert task.reminder_sent is True


def test_r2_already_sent_skipped(db_session):
    """R2: Task with reminder_sent=True is skipped."""
    user = _create_user(db_session)
    task = _create_task(db_session, user.id, reminder_sent=True)

    with patch("app.services.reminder_service.SessionLocal", return_value=db_session):
        db_session.close = lambda: None
        check_and_send_reminders()

    db_session.refresh(task)
    assert task.reminder_sent is True  # unchanged, still True


def test_r3_completed_task_skipped(db_session):
    """R3: Completed task is skipped."""
    user = _create_user(db_session)
    task = _create_task(db_session, user.id, is_completed=True)

    with patch("app.services.reminder_service.SessionLocal", return_value=db_session):
        db_session.close = lambda: None
        check_and_send_reminders()

    db_session.refresh(task)
    assert task.reminder_sent is False  # not processed


def test_r4_deleted_task_skipped(db_session):
    """R4: Deleted task is skipped."""
    user = _create_user(db_session)
    task = _create_task(db_session, user.id, is_deleted=True)

    with patch("app.services.reminder_service.SessionLocal", return_value=db_session):
        db_session.close = lambda: None
        check_and_send_reminders()

    db_session.refresh(task)
    assert task.reminder_sent is False  # not processed


def test_r5_reminder_disabled_skipped(db_session):
    """R5: Task with reminder_enabled=False is skipped."""
    user = _create_user(db_session)
    task = _create_task(db_session, user.id, reminder_enabled=False)

    with patch("app.services.reminder_service.SessionLocal", return_value=db_session):
        db_session.close = lambda: None
        check_and_send_reminders()

    db_session.refresh(task)
    assert task.reminder_sent is False  # not processed


def test_r6_future_reminder_skipped(db_session):
    """R6: Task with reminder_time in the future is skipped."""
    user = _create_user(db_session)
    task = _create_task(
        db_session, user.id,
        reminder_time=datetime.now(timezone.utc) + timedelta(hours=2),
    )

    with patch("app.services.reminder_service.SessionLocal", return_value=db_session):
        db_session.close = lambda: None
        check_and_send_reminders()

    db_session.refresh(task)
    assert task.reminder_sent is False  # not processed (future)


def test_r7_multiple_eligible_processed(db_session):
    """R7: Multiple eligible tasks are all processed in one run."""
    user = _create_user(db_session)
    task1 = _create_task(db_session, user.id, title="Task 1")
    task2 = _create_task(db_session, user.id, title="Task 2")
    task3 = _create_task(db_session, user.id, title="Task 3")

    with patch("app.services.reminder_service.SessionLocal", return_value=db_session):
        db_session.close = lambda: None
        check_and_send_reminders()

    for t in [task1, task2, task3]:
        db_session.refresh(t)
        assert t.reminder_sent is True


def test_r8_reminder_sent_set_true(db_session):
    """R8: reminder_sent is set to True after processing."""
    user = _create_user(db_session)
    task = _create_task(db_session, user.id)
    assert task.reminder_sent is False

    with patch("app.services.reminder_service.SessionLocal", return_value=db_session):
        db_session.close = lambda: None
        check_and_send_reminders()

    db_session.refresh(task)
    assert task.reminder_sent is True


def test_r9_database_error_causes_rollback(db_session):
    """R9: Database error causes rollback, not crash."""
    mock_session = MagicMock(spec=Session)
    mock_session.query.side_effect = Exception("DB connection lost")

    with patch("app.services.reminder_service.SessionLocal", return_value=mock_session):
        # Should not raise
        check_and_send_reminders()

    mock_session.rollback.assert_called_once()
    mock_session.close.assert_called_once()


def test_r10_update_deadline_recalculates_reminder_time(client, auth_headers):
    """R10: Updating deadline recalculates reminder_time."""
    from tests.test_tasks import future, make_task

    r = make_task(
        client, auth_headers,
        reminder_enabled=True,
        reminder_offset_minutes=60,
        deadline=future(2),
    )
    task_id = r.json()["id"]
    original_rt = r.json()["reminder_time"]

    new_deadline = future(5)
    response = client.put(
        f"/api/tasks/{task_id}",
        json={"deadline": new_deadline},
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert response.json()["reminder_time"] != original_rt
