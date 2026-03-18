# Senior Architect Memory -- Daily Planner Web App

## Stack
- Frontend: React.js (Vite), TailwindCSS, Axios, dayjs, react-router-dom
- Backend: FastAPI, SQLAlchemy, Alembic, psycopg2-binary, passlib[bcrypt], python-jose, apscheduler
- Database: PostgreSQL

## Key Architectural Decisions
- Soft delete for tasks (is_deleted flag, never hard delete)
- VARCHAR(6) + CHECK constraint for priority (not PG ENUM)
- All timestamps TIMESTAMPTZ in UTC; frontend handles timezone display
- Offset-based pagination (page/limit), not cursor-based
- JWT HS256, 24h expiry, no refresh token for MVP
- APScheduler BackgroundScheduler, 60s interval, coalesce=True, max_instances=1
- CORS restricted to single FRONTEND_ORIGIN env var
- 403 for wrong-user access, 404 for not-found/deleted

## Schema Conventions
- UUID primary keys via gen_random_uuid()
- snake_case column names
- Partial index ix_tasks_reminder_pending for scheduler query performance
- ON DELETE CASCADE from tasks.user_id -> users.id

## API Conventions
- All endpoints under /api prefix
- Paginated list returns envelope: { items, total, page, limit, pages }
- Error shape: { "detail": "string" } or FastAPI 422 validation array
- Task response includes all fields (full object, not partial)

## Key Files
- REQUIREMENT.md: authoritative spec
- ARCHITECTURE.md: approved architecture (v1.0, 2026-02-27)
- CLAUDE.md: project conventions for all agents
