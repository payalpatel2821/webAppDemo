# ARCHITECTURE.md -- Daily Planner Web App

## Architectural Approval Document

**Version:** 1.0
**Date:** 2026-02-27
**Reviewer:** Senior Architect
**Specification Reference:** `REQUIREMENT.md` v1.0
**Stack:** React.js + FastAPI + PostgreSQL

---

## 1. Folder and Project Structure

### 1.1 Backend (`backend/`)

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                  # FastAPI app factory, lifespan events, CORS config
│   ├── config.py                # Pydantic Settings: DATABASE_URL, SECRET_KEY, FRONTEND_ORIGIN
│   ├── database.py              # SQLAlchemy engine, SessionLocal, Base
│   ├── models/
│   │   ├── __init__.py
│   │   ├── user.py              # User ORM model
│   │   └── task.py              # Task ORM model
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── user.py              # Pydantic request/response schemas for auth
│   │   └── task.py              # Pydantic request/response schemas for tasks
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── auth.py              # /api/register, /api/login, /api/profile
│   │   └── tasks.py             # /api/tasks CRUD + complete
│   ├── services/
│   │   ├── __init__.py
│   │   ├── auth_service.py      # Password hashing, JWT creation/verification
│   │   └── task_service.py      # Task business logic, reminder_time computation
│   ├── dependencies.py          # get_db, get_current_user (JWT dependency)
│   └── scheduler.py             # APScheduler setup and reminder job
├── tests/
│   ├── __init__.py
│   ├── conftest.py              # Fixtures: test DB, test client, auth tokens
│   ├── test_auth.py
│   ├── test_tasks.py
│   └── test_reminders.py
├── alembic/                     # Database migrations
│   ├── env.py
│   └── versions/
├── alembic.ini
├── requirements.txt
├── .env.example
└── .gitignore
```

**Rationale:** The `app/` package separates concerns into models (ORM), schemas (validation), routers (HTTP layer), and services (business logic). This layered structure prevents circular imports and keeps each module testable in isolation. Alembic is included for repeatable schema migrations, which the spec implicitly requires ("Database migrations applied" in the deployment checklist).

### 1.2 Frontend (`frontend/`)

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── TaskCard.jsx
│   │   ├── TaskList.jsx
│   │   ├── TaskFormModal.jsx
│   │   ├── DeleteConfirmationModal.jsx
│   │   ├── FilterBar.jsx
│   │   ├── Navbar.jsx
│   │   ├── Loader.jsx
│   │   └── NotificationToast.jsx
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── DashboardPage.jsx
│   │   └── NotFoundPage.jsx
│   ├── services/
│   │   ├── api.js               # Axios instance with base URL and 401 interceptor
│   │   ├── authService.js       # register, login, getProfile
│   │   └── taskService.js       # CRUD + complete API calls
│   ├── hooks/
│   │   ├── useAuth.js
│   │   └── useTasks.js
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── TaskContext.jsx
│   ├── utils/
│   │   ├── dateUtils.js         # dayjs wrappers, deadline formatting, overdue check
│   │   └── constants.js         # Priority enum values, filter/sort options
│   ├── App.jsx
│   └── index.jsx
├── package.json
├── .env.example
├── tailwind.config.js
├── postcss.config.js
└── .gitignore
```

**Rationale:** Follows the spec's prescribed folder structure exactly. The `services/` layer centralizes all HTTP communication and wires up the Axios 401 interceptor in a single place. Hooks provide reusable logic wrappers over context for components.

---

## 2. Database Schema

### 2.1 `users` Table

| Column          | Type                     | Constraints                           |
|-----------------|--------------------------|---------------------------------------|
| `id`            | `UUID`                   | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` |
| `name`          | `VARCHAR(100)`           | `NOT NULL`                            |
| `email`         | `VARCHAR(255)`           | `NOT NULL`, `UNIQUE`                  |
| `password_hash` | `VARCHAR(255)`           | `NOT NULL`                            |
| `created_at`    | `TIMESTAMP WITH TIME ZONE` | `NOT NULL`, `DEFAULT NOW()`         |

**Indexes:**

| Index Name           | Column(s) | Type   |
|----------------------|-----------|--------|
| `pk_users`           | `id`      | Primary Key |
| `uq_users_email`     | `email`   | Unique |

### 2.2 `tasks` Table

| Column                    | Type                          | Constraints                                        |
|---------------------------|-------------------------------|----------------------------------------------------|
| `id`                      | `UUID`                        | `PRIMARY KEY`, `DEFAULT gen_random_uuid()`          |
| `user_id`                 | `UUID`                        | `NOT NULL`, `FOREIGN KEY REFERENCES users(id) ON DELETE CASCADE` |
| `title`                   | `VARCHAR(255)`                | `NOT NULL`, `CHECK (title <> '')`                  |
| `description`             | `TEXT`                        | `NULLABLE`                                         |
| `priority`                | `VARCHAR(6)`                  | `NOT NULL`, `CHECK (priority IN ('LOW','MEDIUM','HIGH'))`, `DEFAULT 'MEDIUM'` |
| `deadline`                | `TIMESTAMP WITH TIME ZONE`    | `NOT NULL`                                         |
| `reminder_enabled`        | `BOOLEAN`                     | `NOT NULL`, `DEFAULT FALSE`                        |
| `reminder_offset_minutes` | `INTEGER`                     | `NULLABLE`                                         |
| `reminder_time`           | `TIMESTAMP WITH TIME ZONE`    | `NULLABLE`                                         |
| `reminder_sent`           | `BOOLEAN`                     | `NOT NULL`, `DEFAULT FALSE`                        |
| `is_completed`            | `BOOLEAN`                     | `NOT NULL`, `DEFAULT FALSE`                        |
| `is_deleted`              | `BOOLEAN`                     | `NOT NULL`, `DEFAULT FALSE`                        |
| `created_at`              | `TIMESTAMP WITH TIME ZONE`    | `NOT NULL`, `DEFAULT NOW()`                        |
| `updated_at`              | `TIMESTAMP WITH TIME ZONE`    | `NOT NULL`, `DEFAULT NOW()`                        |

**Indexes:**

| Index Name                        | Column(s)                                                       | Type      |
|-----------------------------------|-----------------------------------------------------------------|-----------|
| `pk_tasks`                        | `id`                                                            | Primary Key |
| `ix_tasks_user_id`                | `user_id`                                                       | B-tree    |
| `ix_tasks_deadline`               | `deadline`                                                      | B-tree    |
| `ix_tasks_priority`               | `priority`                                                      | B-tree    |
| `ix_tasks_reminder_pending`       | `reminder_enabled`, `is_completed`, `is_deleted`, `reminder_sent`, `reminder_time` | Partial B-tree (WHERE `reminder_enabled = TRUE AND is_completed = FALSE AND is_deleted = FALSE AND reminder_sent = FALSE`) |

**Design Notes:**

- `reminder_offset_minutes` is persisted so that `reminder_time` can be recalculated when `deadline` changes. The formula is: `reminder_time = deadline - INTERVAL (reminder_offset_minutes) MINUTES`.
- The partial composite index `ix_tasks_reminder_pending` is specifically designed for the APScheduler query. It covers only the rows that the scheduler cares about, keeping the index small and scans fast.
- `ON DELETE CASCADE` on `user_id` means deleting a user removes all their tasks. This is acceptable for an MVP. For production, consider soft-deleting users instead.
- `priority` uses a `VARCHAR` with a `CHECK` constraint rather than a PostgreSQL `ENUM` type. This avoids the operational complexity of altering enum types during migrations.
- All timestamps use `TIMESTAMP WITH TIME ZONE` to store UTC values. The application layer is responsible for converting to the user's local timezone for display.

### 2.3 DDL Reference

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE tasks (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                  UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title                    VARCHAR(255) NOT NULL CHECK (title <> ''),
    description              TEXT,
    priority                 VARCHAR(6)   NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW','MEDIUM','HIGH')),
    deadline                 TIMESTAMPTZ  NOT NULL,
    reminder_enabled         BOOLEAN      NOT NULL DEFAULT FALSE,
    reminder_offset_minutes  INTEGER,
    reminder_time            TIMESTAMPTZ,
    reminder_sent            BOOLEAN      NOT NULL DEFAULT FALSE,
    is_completed             BOOLEAN      NOT NULL DEFAULT FALSE,
    is_deleted               BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX ix_tasks_user_id  ON tasks (user_id);
CREATE INDEX ix_tasks_deadline ON tasks (deadline);
CREATE INDEX ix_tasks_priority ON tasks (priority);

CREATE INDEX ix_tasks_reminder_pending ON tasks (reminder_time)
    WHERE reminder_enabled = TRUE
      AND is_completed = FALSE
      AND is_deleted = FALSE
      AND reminder_sent = FALSE;
```

---

## 3. API Contract

All endpoints are prefixed with `/api`. All request and response bodies use `application/json`. All datetime values use ISO 8601 format with timezone (e.g., `2026-03-01T14:30:00Z`).

### 3.1 Error Response Shape (all endpoints)

```json
{
  "detail": "string"
}
```

For validation errors (422):

```json
{
  "detail": [
    {
      "loc": ["body", "field_name"],
      "msg": "description of error",
      "type": "error_type"
    }
  ]
}
```

---

### 3.2 POST /api/register

**Description:** Register a new user account.
**Auth:** None.

**Request Body:**

```json
{
  "name": "string (required, max 100)",
  "email": "string (required, valid email format)",
  "password": "string (required, min 8 characters)"
}
```

**Responses:**

| Status | Description          | Body |
|--------|----------------------|------|
| 201    | User created         | `{ "id": "uuid", "name": "string", "email": "string", "created_at": "ISO datetime" }` |
| 409    | Email already exists | `{ "detail": "Email already registered" }` |
| 422    | Validation error     | Standard FastAPI validation error |

---

### 3.3 POST /api/login

**Description:** Authenticate user and receive JWT.
**Auth:** None.

**Request Body:**

```json
{
  "email": "string (required)",
  "password": "string (required)"
}
```

**Responses:**

| Status | Description          | Body |
|--------|----------------------|------|
| 200    | Login successful     | `{ "access_token": "string", "token_type": "bearer" }` |
| 401    | Invalid credentials  | `{ "detail": "Invalid email or password" }` |
| 422    | Validation error     | Standard FastAPI validation error |

---

### 3.4 GET /api/profile

**Description:** Get the authenticated user's profile.
**Auth:** Required. `Authorization: Bearer <token>`

**Request Body:** None.

**Responses:**

| Status | Description        | Body |
|--------|--------------------|------|
| 200    | Success            | `{ "id": "uuid", "name": "string", "email": "string", "created_at": "ISO datetime" }` |
| 401    | Not authenticated  | `{ "detail": "Not authenticated" }` |

---

### 3.5 POST /api/tasks

**Description:** Create a new task for the authenticated user.
**Auth:** Required. `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "title": "string (required, max 255, non-empty)",
  "description": "string (optional, nullable)",
  "priority": "LOW | MEDIUM | HIGH (required, default MEDIUM)",
  "deadline": "ISO datetime (required, must be in the future)",
  "reminder_enabled": "boolean (optional, default false)",
  "reminder_offset_minutes": "integer (optional, required if reminder_enabled is true, must be > 0)"
}
```

**Responses:**

| Status | Description          | Body |
|--------|----------------------|------|
| 201    | Task created         | Full task object (see Task Response Shape below) |
| 400    | Deadline in the past | `{ "detail": "Deadline must be a future datetime" }` |
| 401    | Not authenticated    | `{ "detail": "Not authenticated" }` |
| 422    | Validation error     | Standard FastAPI validation error |

**Task Response Shape** (used by all task endpoints):

```json
{
  "id": "uuid",
  "user_id": "uuid",
  "title": "string",
  "description": "string | null",
  "priority": "LOW | MEDIUM | HIGH",
  "deadline": "ISO datetime",
  "reminder_enabled": "boolean",
  "reminder_offset_minutes": "integer | null",
  "reminder_time": "ISO datetime | null",
  "reminder_sent": "boolean",
  "is_completed": "boolean",
  "is_deleted": "boolean",
  "created_at": "ISO datetime",
  "updated_at": "ISO datetime"
}
```

---

### 3.6 GET /api/tasks

**Description:** List all non-deleted tasks for the authenticated user with optional filter and sort.
**Auth:** Required. `Authorization: Bearer <token>`

**Query Parameters:**

| Param    | Type   | Required | Default | Values |
|----------|--------|----------|---------|--------|
| `filter` | string | No       | `all`   | `all`, `completed`, `pending`, `today`, `high` |
| `sort`   | string | No       | `created_at` | `deadline`, `priority`, `created_at` |
| `page`   | integer| No       | `1`     | >= 1 |
| `limit`  | integer| No       | `50`    | 1-100 |

**Filter Definitions:**

| Filter Value | SQL Condition (in addition to `is_deleted = FALSE`) |
|-------------|------------------------------------------------------|
| `all`       | No additional filter                                 |
| `completed` | `is_completed = TRUE`                                |
| `pending`   | `is_completed = FALSE`                               |
| `today`     | `deadline` falls within today (UTC start to UTC end) |
| `high`      | `priority = 'HIGH'`                                  |

**Sort Definitions:**

| Sort Value    | SQL Order                |
|---------------|--------------------------|
| `deadline`    | `deadline ASC`           |
| `priority`    | `priority DESC` (HIGH > MEDIUM > LOW via CASE expression) |
| `created_at`  | `created_at DESC`        |

**Responses:**

| Status | Description        | Body |
|--------|--------------------|------|
| 200    | Success            | `{ "items": [Task], "total": integer, "page": integer, "limit": integer, "pages": integer }` |
| 401    | Not authenticated  | `{ "detail": "Not authenticated" }` |

---

### 3.7 GET /api/tasks/{id}

**Description:** Get a single task by ID. Must belong to the authenticated user and not be soft-deleted.
**Auth:** Required. `Authorization: Bearer <token>`

**Path Parameters:** `id` (UUID)

**Responses:**

| Status | Description                        | Body |
|--------|------------------------------------|------|
| 200    | Success                            | Task Response Shape |
| 401    | Not authenticated                  | `{ "detail": "Not authenticated" }` |
| 403    | Task belongs to another user       | `{ "detail": "Forbidden" }` |
| 404    | Task not found or soft-deleted     | `{ "detail": "Task not found" }` |

---

### 3.8 PUT /api/tasks/{id}

**Description:** Update an existing task. Recalculates `reminder_time` if `deadline` or `reminder_offset_minutes` changes. Resets `reminder_sent` to `false` if `reminder_time` changes and the new `reminder_time` is in the future.
**Auth:** Required. `Authorization: Bearer <token>`

**Path Parameters:** `id` (UUID)

**Request Body:**

```json
{
  "title": "string (optional, max 255, non-empty if provided)",
  "description": "string (optional, nullable)",
  "priority": "LOW | MEDIUM | HIGH (optional)",
  "deadline": "ISO datetime (optional, must be in the future if provided)",
  "reminder_enabled": "boolean (optional)",
  "reminder_offset_minutes": "integer (optional)"
}
```

**Responses:**

| Status | Description                        | Body |
|--------|------------------------------------|------|
| 200    | Task updated                       | Task Response Shape |
| 400    | Deadline in the past               | `{ "detail": "Deadline must be a future datetime" }` |
| 401    | Not authenticated                  | `{ "detail": "Not authenticated" }` |
| 403    | Task belongs to another user       | `{ "detail": "Forbidden" }` |
| 404    | Task not found or soft-deleted     | `{ "detail": "Task not found" }` |
| 422    | Validation error                   | Standard FastAPI validation error |

**Important Behavior:** When updating a task:
1. `updated_at` is set to `NOW()`.
2. If `deadline` or `reminder_offset_minutes` changes, recalculate `reminder_time = deadline - reminder_offset_minutes`.
3. If the new `reminder_time` is in the future, reset `reminder_sent = FALSE` so the reminder fires again.
4. If `reminder_enabled` is set to `FALSE`, set `reminder_time = NULL` and `reminder_sent = FALSE`.

---

### 3.9 DELETE /api/tasks/{id}

**Description:** Soft-delete a task by setting `is_deleted = true`.
**Auth:** Required. `Authorization: Bearer <token>`

**Path Parameters:** `id` (UUID)

**Responses:**

| Status | Description                        | Body |
|--------|------------------------------------|------|
| 200    | Task soft-deleted                  | `{ "detail": "Task deleted" }` |
| 401    | Not authenticated                  | `{ "detail": "Not authenticated" }` |
| 403    | Task belongs to another user       | `{ "detail": "Forbidden" }` |
| 404    | Task not found or already deleted  | `{ "detail": "Task not found" }` |

---

### 3.10 PATCH /api/tasks/{id}/complete

**Description:** Toggle the `is_completed` flag on a task.
**Auth:** Required. `Authorization: Bearer <token>`

**Path Parameters:** `id` (UUID)

**Request Body:** None.

**Responses:**

| Status | Description                        | Body |
|--------|------------------------------------|------|
| 200    | Completion toggled                 | Task Response Shape |
| 401    | Not authenticated                  | `{ "detail": "Not authenticated" }` |
| 403    | Task belongs to another user       | `{ "detail": "Forbidden" }` |
| 404    | Task not found or soft-deleted     | `{ "detail": "Task not found" }` |

---

## 4. Authentication Design

### 4.1 Strategy

- **Algorithm:** HS256 (symmetric HMAC-SHA256)
- **Library:** `python-jose` with `passlib[bcrypt]` for password hashing
- **Token Type:** Bearer token in the `Authorization` header

### 4.2 Token Structure (JWT Payload)

```json
{
  "sub": "user-uuid-string",
  "exp": 1234567890
}
```

- `sub`: The user's UUID, used to look up the user on every protected request.
- `exp`: Expiration timestamp, set to 24 hours from token creation.

### 4.3 Token Lifecycle

| Event                  | Behavior |
|------------------------|----------|
| **Login**              | Validate credentials; return signed JWT with 24h expiry. |
| **Protected request**  | Extract token from `Authorization: Bearer <token>` header. Decode and verify signature + expiry. Look up user by `sub`. Inject user into route via FastAPI `Depends()`. |
| **Token expired**      | Return `401 Unauthorized` with `{ "detail": "Token has expired" }`. |
| **Invalid token**      | Return `401 Unauthorized` with `{ "detail": "Could not validate credentials" }`. |
| **Frontend on 401**    | Axios interceptor clears localStorage, clears AuthContext, redirects to `/login`. |

### 4.4 Refresh Strategy

The spec does not call for a refresh token. For the MVP, the single 24-hour access token is sufficient. If a refresh flow is needed later, it should be implemented as a separate `POST /api/token/refresh` endpoint using a long-lived HTTP-only refresh cookie.

### 4.5 Password Hashing

- **Algorithm:** bcrypt via `passlib.context.CryptContext(schemes=["bcrypt"])`
- **Work factor:** Default (12 rounds)
- Plaintext passwords are never stored or logged.

### 4.6 Frontend Storage

- JWT is stored in both **memory** (AuthContext state) and **localStorage** for persistence across page refreshes.
- On app initialization, the frontend reads the token from localStorage, validates it is not expired (client-side check on the `exp` claim via `dayjs`), and pre-populates AuthContext.
- On logout or 401, both localStorage and AuthContext are cleared.

**Security Note:** Storing JWT in localStorage is acceptable for this MVP. For a production system, HTTP-only cookies are preferred to mitigate XSS risks.

---

## 5. Reminder System Design

### 5.1 Integration Point

APScheduler is initialized inside the FastAPI lifespan event (using the `asynccontextmanager` lifespan pattern). The scheduler is started on app startup and shut down gracefully on app shutdown.

### 5.2 Job Configuration

| Setting         | Value          |
|-----------------|----------------|
| Scheduler type  | `BackgroundScheduler` |
| Job type        | `IntervalTrigger` |
| Interval        | 60 seconds     |
| Job ID          | `reminder_check` |
| Coalesce        | `True` (skip missed runs, run once) |
| Max instances   | `1` (prevent overlapping executions) |

### 5.3 Query Logic

Every 60 seconds, the job executes the following query:

```sql
SELECT * FROM tasks
WHERE reminder_enabled = TRUE
  AND is_completed = FALSE
  AND is_deleted = FALSE
  AND reminder_sent = FALSE
  AND reminder_time <= NOW();
```

This query is covered by the partial index `ix_tasks_reminder_pending`.

### 5.4 Processing

For each matching task:
1. Log the reminder event: `"Reminder triggered for task {task.id} (user: {task.user_id}, title: {task.title})"`.
2. Set `reminder_sent = TRUE`.
3. Commit the update.

For the MVP, the "notification" is a server-side log entry. Future iterations can integrate email, WebSocket push, or a notification queue.

### 5.5 Idempotency

The `reminder_sent` flag ensures each reminder fires exactly once. Once set to `TRUE`, the task is excluded from subsequent scheduler queries. The flag is reset to `FALSE` only when:
- The task's `deadline` or `reminder_offset_minutes` is updated AND the new `reminder_time` is in the future.
- The task's `reminder_enabled` is toggled from `FALSE` back to `TRUE` (and `reminder_time` is recalculated).

### 5.6 `reminder_time` Computation

```
reminder_time = deadline - timedelta(minutes=reminder_offset_minutes)
```

This computation happens:
- On task creation (if `reminder_enabled` is `true`).
- On task update (if `deadline` or `reminder_offset_minutes` changes).

If the computed `reminder_time` is in the past at the time of creation or update, it is still stored. The scheduler will pick it up on its next run, which is the correct behavior (the user wanted a reminder and the window has already passed).

---

## 6. Architectural Decisions

### ADR-001: Soft Delete for Tasks

- **Decision:** Tasks are soft-deleted via `is_deleted = TRUE`. They are never physically removed.
- **Context:** The spec explicitly requires soft delete behavior.
- **Rationale:** Allows future "trash" or "undo" functionality. Avoids cascading data loss.
- **Trade-offs:** All task queries must filter `is_deleted = FALSE`. Slightly larger table over time.

### ADR-002: Cursor-less Offset Pagination

- **Decision:** Use offset-based pagination with `page` and `limit` query parameters.
- **Context:** The spec requires pagination when tasks exceed 50.
- **Rationale:** Simpler to implement for a task list that will not grow to millions of rows per user. Sufficient for the MVP.
- **Trade-offs:** Performance degrades on very large offsets. Cursor-based pagination would be preferred at scale.

### ADR-003: VARCHAR with CHECK for Priority

- **Decision:** Use `VARCHAR(6)` with a `CHECK` constraint instead of PostgreSQL `ENUM` type.
- **Context:** Need to store `LOW`, `MEDIUM`, `HIGH` priority values.
- **Rationale:** PostgreSQL `ENUM` types require `ALTER TYPE` DDL statements to add values, which cannot run inside a transaction in older PostgreSQL versions. `VARCHAR` with `CHECK` is simpler to migrate.
- **Trade-offs:** Slightly less type safety at the database level; compensated by Pydantic validation at the application layer.

### ADR-004: All Timestamps in UTC

- **Decision:** All timestamps are stored as `TIMESTAMPTZ` (UTC). The frontend is responsible for display timezone conversion.
- **Context:** The spec requires ISO 8601 format for all datetime values.
- **Rationale:** UTC storage avoids ambiguity. The frontend uses `dayjs` for local timezone formatting.
- **Trade-offs:** The "today" filter must be computed relative to UTC unless a user timezone preference is added later.

### ADR-005: CORS Restricted to Single Frontend Origin

- **Decision:** CORS `allow_origins` is set to the value of the `FRONTEND_ORIGIN` environment variable.
- **Context:** The spec requires CORS restricted to the frontend domain.
- **Rationale:** Prevents cross-origin abuse. The env var allows different values per environment.
- **Trade-offs:** Only one origin is supported. Multi-origin support (e.g., staging and production) would require a list.

### ADR-006: Alembic for Migrations

- **Decision:** Use Alembic for database schema migrations.
- **Context:** The deployment checklist requires "Database migrations applied."
- **Rationale:** Alembic is the standard migration tool for SQLAlchemy. It enables version-controlled, repeatable schema changes.
- **Trade-offs:** Adds a dependency and migration workflow that developers must follow.

### ADR-007: No Refresh Token for MVP

- **Decision:** Single 24-hour access token with no refresh mechanism.
- **Context:** The spec defines token expiry as 24 hours but does not mention refresh tokens.
- **Rationale:** Simplifies the auth flow for MVP. Users re-login once per day.
- **Trade-offs:** Poor UX if token expires mid-session. Acceptable for MVP.

### ADR-008: 403 vs 404 for Authorization

- **Decision:** Return `403 Forbidden` when a user attempts to access another user's task, and `404 Not Found` when the task does not exist or is soft-deleted.
- **Context:** Need to distinguish between "not yours" and "does not exist."
- **Rationale:** Provides clear, debuggable error messages during development.
- **Trade-offs:** In a production system, returning `404` for both cases is sometimes preferred to avoid revealing resource existence. For this MVP, clarity aids development.

---

## 7. Risks and Open Questions

### Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| JWT in localStorage is vulnerable to XSS | Medium | Acceptable for MVP. Migrate to HTTP-only cookies for production. |
| APScheduler runs in-process; if the server crashes, reminders are delayed | Low | Coalesce=True catches up on restart. For production, use a persistent job store (e.g., SQLAlchemy job store) or external scheduler (Celery). |
| "Today" filter uses UTC, which may not match user's local date | Medium | Document this behavior. Future enhancement: add user timezone preference. |
| Offset pagination performance on large datasets | Low | Unlikely to hit with per-user task lists. Monitor and switch to cursor-based if needed. |
| No rate limiting for MVP | Low | Spec marks this as optional. Add before public deployment. |

### Open Questions

1. **Email notifications:** The spec says "log for MVP." Is there a timeline for email/push notification integration? This would affect whether we need a notification queue now.
2. **User deletion:** The schema uses `ON DELETE CASCADE`. Should users be soft-deletable as well?
3. **Sort order for priority:** The spec says "Priority DESC." This document defines HIGH > MEDIUM > LOW. Confirm this is the intended order.
4. **Password policy:** The spec says "min 8 characters" is not explicitly stated. This document enforces it. Confirm minimum password length requirement.

---

## 8. Formal Approval

### APPROVED WITH CONDITIONS

The architecture described in this document is **approved for implementation** subject to the following mandatory conditions:

**Mandatory Revisions (must be addressed during implementation):**

1. **`reminder_offset_minutes` validation:** When `reminder_enabled` is `true`, `reminder_offset_minutes` must be a positive integer and must be provided. Pydantic validators must enforce this coupling. If `reminder_enabled` is `false`, `reminder_offset_minutes` should be ignored and `reminder_time` set to `NULL`.

2. **`updated_at` auto-update:** Implement a SQLAlchemy event listener or use `onupdate=func.now()` on the `updated_at` column to ensure it is always updated on any write. Do not rely on application code remembering to set it.

3. **Password minimum length:** Enforce a minimum password length of 8 characters in the Pydantic schema for `POST /api/register`. The spec does not state this explicitly, but it is a baseline security requirement.

4. **Pagination response envelope:** The `GET /api/tasks` endpoint must return the paginated envelope (`items`, `total`, `page`, `limit`, `pages`) as defined in Section 3.6, not a bare array. The frontend must consume this shape.

5. **Alembic initial migration:** The first Alembic migration must produce the exact schema defined in Section 2.3. Do not use `Base.metadata.create_all()` in production startup.

**Recommendations (non-blocking, implement if time permits):**

- Add request logging middleware for observability.
- Add a health check endpoint (`GET /api/health`) that verifies database connectivity.
- Consider adding `sort_order` query parameter (`asc`/`desc`) alongside `sort` for flexibility.

---

**Signed off by:** Senior Architect
**Date:** 2026-02-27
