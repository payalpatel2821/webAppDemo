# DAILY PLANNER WEB APP
## Strict Agent-Ready Technical Specification
Version: 1.0
Tech Stack: React.js (Frontend) + FastAPI (Backend) + PostgreSQL

---

# 1. PROJECT STRUCTURE

## 1.1 Repository Structure

root/
 ├── frontend/
 └── backend/

---

# 2. BACKEND SPECIFICATION (FastAPI)

## 2.1 Backend Setup Tasks

[ ] Create Python virtual environment  
[ ] Install dependencies:
    - fastapi
    - uvicorn
    - sqlalchemy
    - psycopg2-binary
    - pydantic
    - passlib[bcrypt]
    - python-jose
    - apscheduler
[ ] Setup PostgreSQL connection
[ ] Configure environment variables (.env)
[ ] Enable CORS for frontend origin

---

## 2.2 Database Models

### User Model

Fields:
- id: UUID (Primary Key)
- name: String (100)
- email: String (unique, indexed)
- password_hash: String
- created_at: Timestamp

---

### Task Model

Fields:
- id: UUID (Primary Key)
- user_id: UUID (Foreign Key → users.id)
- title: String (255, required)
- description: Text (nullable)
- priority: Enum("LOW","MEDIUM","HIGH")
- deadline: DateTime (required)
- reminder_enabled: Boolean (default False)
- reminder_time: DateTime (nullable)
- is_completed: Boolean (default False)
- is_deleted: Boolean (default False)
- created_at: Timestamp
- updated_at: Timestamp

Constraints:
- deadline must be future datetime at creation
- title cannot be empty

---

## 2.3 Authentication Module

### Tasks

[ ] Implement password hashing using bcrypt  
[ ] Implement JWT token generation  
[ ] Create dependency for protected routes  
[ ] Token expiry: 24 hours  

### Endpoints

POST /api/register
POST /api/login
GET  /api/profile

Acceptance:
- Cannot register duplicate email
- Password must be hashed
- Protected routes require JWT

---

## 2.4 Task Module

### Create Task

POST /api/tasks

Request Body:
{
  "title": "string",
  "description": "string",
  "priority": "LOW|MEDIUM|HIGH",
  "deadline": "ISO datetime",
  "reminder_enabled": true|false,
  "reminder_offset_minutes": integer
}

Validation:
- Title required
- Deadline > current time

Response: 201 Created

---

### Get All Tasks

GET /api/tasks?filter=&sort=

Query Params:
- filter: all | completed | pending | today | high
- sort: deadline | priority | created_at

Must:
- Exclude is_deleted = true
- Return only authenticated user’s tasks

---

### Get Single Task

GET /api/tasks/{id}

---

### Update Task

PUT /api/tasks/{id}

Editable Fields:
- title
- description
- priority
- deadline
- reminder_enabled
- reminder_offset_minutes

Must:
- Update updated_at
- Recalculate reminder_time

---

### Delete Task

DELETE /api/tasks/{id}

Behavior:
- Soft delete (set is_deleted = true)

---

### Mark Complete

PATCH /api/tasks/{id}/complete

Behavior:
- Toggle is_completed

---

## 2.5 Reminder System

Implementation:
- Use APScheduler background job
- Run every 1 minute
- Query tasks where:
  reminder_enabled = true
  is_completed = false
  is_deleted = false
  reminder_time <= current_time
  reminder_sent = false (add this field)

Add Field:
- reminder_sent: Boolean (default false)

Action:
- Trigger notification event (log for MVP)
- Set reminder_sent = true

---

## 2.6 Backend Testing

[ ] Write unit tests for:
    - User registration
    - Login
    - Task creation
    - Task validation
    - Reminder logic
[ ] Use pytest
[ ] Minimum 80% coverage for core modules

---

# 3. FRONTEND SPECIFICATION (React.js)

## 3.1 Frontend Setup Tasks

[ ] Create React app
[ ] Install:
    - axios
    - react-router-dom
    - dayjs
    - tailwindcss (or CSS module)
[ ] Setup environment config for API base URL
[ ] Setup global error handler

---

## 3.2 Folder Structure

src/
 ├── components/
 ├── pages/
 ├── services/
 ├── hooks/
 ├── context/
 ├── utils/
 └── App.jsx

---

## 3.3 Pages

[ ] Login Page
[ ] Register Page
[ ] Dashboard Page
[ ] NotFound Page

---

## 3.4 Components

[ ] TaskCard
[ ] TaskList
[ ] TaskFormModal
[ ] DeleteConfirmationModal
[ ] FilterBar
[ ] Navbar
[ ] Loader
[ ] NotificationToast

---

## 3.5 State Management

Use Context API:

Contexts:
- AuthContext
- TaskContext

Must:
- Store JWT in memory + localStorage
- Auto logout on token expiry

---

## 3.6 Task UI Functional Requirements

### Create Task

- Open modal
- Validate required fields
- Submit to backend
- Optimistic UI update

---

### Edit Task

- Pre-fill modal
- Submit update request
- Refresh task list

---

### Delete Task

- Show confirmation modal
- Remove from UI after success

---

### Complete Task

- Checkbox toggle
- Update backend
- Update UI instantly

---

### Filters

Filter options:
- All
- Completed
- Pending
- Today
- High Priority

---

### Sorting

Sorting dropdown:
- Deadline ASC
- Priority DESC
- Created date DESC

---

## 3.7 UI Rules

- High priority → Red badge
- Medium → Yellow badge
- Low → Green badge
- Completed → Strike-through text
- Overdue → Red border highlight
- Responsive for mobile (<768px)

---

## 3.8 Frontend Testing

[ ] Test task creation
[ ] Test filter logic
[ ] Test protected routes
[ ] Test login flow

---

# 4. INTEGRATION RULES

- All API errors must show toast message
- All API calls must handle loading state
- 401 response → auto logout
- Timezone handling must use ISO format

---

# 5. PERFORMANCE REQUIREMENTS

- API response time < 500ms
- Pagination required if tasks > 50
- Use database index on:
    - user_id
    - deadline
    - priority

---

# 6. SECURITY REQUIREMENTS

- Password hashing mandatory
- No plaintext passwords
- CORS restricted to frontend domain
- Validate all inputs
- Rate limiting (optional for MVP)

---

# 7. DEPLOYMENT CHECKLIST

Backend:
[ ] Environment variables configured
[ ] Database migrations applied
[ ] Production logging enabled

Frontend:
[ ] Production build generated
[ ] API base URL updated
[ ] Build deployed

---

# 8. ACCEPTANCE CRITERIA

✔ User can register and login  
✔ User can create task with priority and deadline  
✔ User can edit task  
✔ User can delete task  
✔ User can mark task complete  
✔ Reminder triggers correctly  
✔ Tasks are filtered and sorted correctly  
✔ Application works on mobile and desktop  
✔ No critical errors in console or API  

---

END OF AGENT TECHNICAL SPECIFICATION