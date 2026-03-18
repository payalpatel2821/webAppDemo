# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Daily Planner web application — a fullstack project defined in `REQUIREMENT.md`. The project is currently in the pre-implementation phase; `REQUIREMENT.md` is the authoritative technical specification.

**Stack:** React.js (frontend) + FastAPI (backend) + PostgreSQL (database)

## Repository Structure

```
root/
├── frontend/          # React.js app (to be created)
└── backend/           # FastAPI app (to be created)
```

## Backend (FastAPI)

### Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install fastapi uvicorn sqlalchemy psycopg2-binary pydantic "passlib[bcrypt]" python-jose apscheduler
```

### Run
```bash
uvicorn main:app --reload
```

### Test
```bash
pytest
pytest --cov=. --cov-report=term-missing   # with coverage (target: 80%)
```

### Environment Variables (backend/.env)
- `DATABASE_URL` — PostgreSQL connection string
- `SECRET_KEY` — JWT signing secret
- `FRONTEND_ORIGIN` — CORS allowed origin

## Frontend (React.js)

### Setup
```bash
cd frontend
npm install
```

### Run
```bash
npm run dev       # or npm start, depending on scaffolding tool
```

### Build
```bash
npm run build
```

### Test
```bash
npm test
```

### Environment Variables (frontend/.env)
- `VITE_API_BASE_URL` (or `REACT_APP_API_BASE_URL`) — backend URL

## Architecture

### Backend

- **Auth:** JWT tokens (24h expiry), bcrypt password hashing, FastAPI dependency injection for protected routes.
- **Reminder system:** APScheduler background job runs every 1 minute. Queries tasks where `reminder_enabled=true`, `is_completed=false`, `is_deleted=false`, `reminder_sent=false`, and `reminder_time <= now`. Sets `reminder_sent=true` after processing.
- **Soft deletes:** Tasks are never hard-deleted; `is_deleted=true` excludes them from all queries.
- **reminder_time** is calculated as `deadline - reminder_offset_minutes`; must be recalculated on task update.
- DB indexes required on `user_id`, `deadline`, `priority`.
- Pagination required when tasks exceed 50.

### Frontend

- **State:** `AuthContext` (JWT in memory + localStorage, auto-logout on token expiry or 401) and `TaskContext` (task CRUD, filter, sort state).
- **Routing:** React Router DOM — protected routes redirect unauthenticated users to `/login`.
- **API errors:** All errors surface as toast notifications via `NotificationToast`; all API calls must manage loading state.
- **HTTP:** Axios with a shared service layer in `src/services/`; intercept 401 to trigger auto-logout.

### UI Rules

| Condition       | Visual treatment          |
|-----------------|---------------------------|
| High priority   | Red badge                 |
| Medium priority | Yellow badge              |
| Low priority    | Green badge               |
| Completed task  | Strikethrough text        |
| Overdue task    | Red border highlight      |

Mobile-responsive breakpoint: `<768px`.

## Key API Endpoints

| Method | Path                       | Description              |
|--------|----------------------------|--------------------------|
| POST   | /api/register              | Register new user        |
| POST   | /api/login                 | Login, returns JWT       |
| GET    | /api/profile               | Authenticated user info  |
| POST   | /api/tasks                 | Create task              |
| GET    | /api/tasks?filter=&sort=   | List tasks (filtered)    |
| GET    | /api/tasks/{id}            | Get single task          |
| PUT    | /api/tasks/{id}            | Update task              |
| DELETE | /api/tasks/{id}            | Soft delete task         |
| PATCH  | /api/tasks/{id}/complete   | Toggle completion        |

Filter values: `all`, `completed`, `pending`, `today`, `high`
Sort values: `deadline`, `priority`, `created_at`

## Constraints

- `deadline` must be a future datetime on creation.
- `title` is required (non-empty).
- All datetimes use ISO 8601 format.
- API response time target: <500ms.
