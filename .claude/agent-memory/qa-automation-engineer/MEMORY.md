# QA Automation Engineer - Agent Memory

## Project: Daily Planner Web App
- **Stack**: FastAPI + PostgreSQL + React.js
- **Spec files**: `REQUIREMENT.md`, `ARCHITECTURE.md` at repo root
- **Backend code**: `backend/app/` with models, schemas, routers, services, dependencies, main
- **Tests**: `backend/tests/` using pytest + SQLite test DB + FastAPI TestClient

## Key Patterns & Findings (2026-02-27)

### Test Infrastructure
- Tests use SQLite instead of PostgreSQL; this masks PG-specific issues (ENUM types, UUID, partial indexes, CHECK constraints)
- `conftest.py` creates/drops tables per function; no second-user fixture exists (ad hoc in test_tasks)
- `test_reminders.py` referenced in ARCHITECTURE.md but does NOT exist

### Recurring Defect Patterns
- **Spec vs implementation mismatches on HTTP status codes**: DELETE returns 204 (spec says 200 with body), create-task deadline error returns 422 (spec says 400)
- **Missing 403 Forbidden**: `get_task_by_id` in task_service filters by user_id, so cross-user access returns 404 instead of distinguishing 403 (ARCHITECTURE.md section 3.7-3.10 requires 403)
- **TaskResponse missing `is_deleted` field**: Schema omits it but ARCHITECTURE.md Task Response Shape includes it
- **Pagination default mismatch**: Router defaults limit=20, ARCHITECTURE.md says default=50
- **Reminder update logic**: Does not reset `reminder_sent=False` when re-enabling reminders (toggling reminder_enabled from false to true)
- **No deadline validation on update**: `update_task` in task_service does not check if updated deadline is in the future

### Areas with Zero Test Coverage
- reminder_service.py (no test_reminders.py)
- Cross-user update/delete/complete attempts
- Pagination edge cases
- Invalid/expired JWT tokens in task endpoints
- Sort by priority and created_at
- Filter=high
- Reminder offset + deadline recalculation on update
