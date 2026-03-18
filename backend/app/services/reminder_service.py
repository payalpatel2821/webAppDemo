import logging
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.task import Task

logger = logging.getLogger(__name__)


def check_and_send_reminders() -> None:
    """
    Background job that runs every 60 seconds.
    Finds tasks whose reminder_time has passed and reminder_sent is False,
    logs the reminder event, then marks reminder_sent = True.
    """
    db: Session = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        due_tasks = (
            db.query(Task)
            .filter(
                Task.reminder_enabled == True,
                Task.is_completed == False,
                Task.is_deleted == False,
                Task.reminder_sent == False,
                Task.reminder_time <= now,
            )
            .all()
        )

        for task in due_tasks:
            logger.info(
                "REMINDER: task_id=%s user_id=%s title=%r deadline=%s",
                task.id,
                task.user_id,
                task.title,
                task.deadline.isoformat(),
            )
            task.reminder_sent = True

        if due_tasks:
            db.commit()
            logger.info("Processed %d reminder(s).", len(due_tasks))
    except Exception:
        db.rollback()
        logger.exception("Error in reminder scheduler job")
    finally:
        db.close()
