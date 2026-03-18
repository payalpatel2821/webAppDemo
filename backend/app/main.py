import logging
from contextlib import asynccontextmanager

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, tasks

logger = logging.getLogger(__name__)
scheduler = BackgroundScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Auto-create tables (safe for SQLite dev; use Alembic for PostgreSQL prod)
    from app.database import Base, engine
    from app.models import user, task  # noqa: F401 — ensure models are registered
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables ensured.")

    from app.services.reminder_service import check_and_send_reminders
    scheduler.add_job(check_and_send_reminders, "interval", seconds=60, coalesce=True, max_instances=1)
    scheduler.start()
    logger.info("Reminder scheduler started.")
    yield
    scheduler.shutdown()
    logger.info("Reminder scheduler stopped.")


app = FastAPI(title="Daily Planner API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(tasks.router)
