# AI Project Coordinator Memory

## Project: Daily Planner Web App
- Stack: React.js (Vite) + FastAPI + PostgreSQL
- All 10 tasks completed as of 2026-02-27

## Key Technical Notes
- Python 3.14 + passlib 1.7.4 requires bcrypt==4.1.x (bcrypt 5.x breaks passlib's wrap bug detection)
- SQLAlchemy `PG_UUID(as_uuid=True)` does not work with SQLite test DB; use `Uuid` from sqlalchemy instead
- `get_user_by_id` must accept UUID objects, not strings, when using cross-DB-compatible UUID columns
- Naive vs aware datetime comparisons cause TypeError in SQLite (no TZ storage); always guard with `.replace(tzinfo=timezone.utc)` before comparing

## Agent Availability
- No specialized agents (fastapi-backend-engineer, qa-automation-engineer, devops-engineer) are available as skills
- The coordinator must perform all work directly using available tools

## File Structure
- Backend: `D:\Payal\Workspace\vibecode\webAppDemo\backend\`
- Frontend: `D:\Payal\Workspace\vibecode\webAppDemo\frontend\`
- Task queue: `D:\Payal\Workspace\vibecode\webAppDemo\task_queue.json`
- Architecture: `D:\Payal\Workspace\vibecode\webAppDemo\ARCHITECTURE.md`
