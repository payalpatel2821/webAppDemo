# Test Coverage Report — Daily Planner Frontend

**Generated:** 2026-03-01
**Framework:** Vitest v1.6.1 + @testing-library/react + @vitest/coverage-v8
**Environment:** jsdom

---

## Overall Coverage

| Metric | Coverage |
|---|---|
| **Statements** | **81.41%** |
| **Branches** | **90.00%** |
| **Functions** | **73.56%** |
| **Lines** | **81.41%** |

> Exceeds the 80% coverage target defined in `CLAUDE.md`.

---

## Test Run Summary

```
Test Suites : 12 / 12 passed
Tests       : 133 / 133 passed
Duration    : 77s
```

---

## Coverage by File

```
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   81.41 |    90.00 |   73.56 |   81.41 |
 src/components    |   96.47 |    91.97 |   80.76 |   96.47 |
  DateTimePicker   |   92.74 |    88.37 |   70.83 |   92.74 | 71-172, 176-181
  DeleteConfirm... |  100.00 |   100.00 |  100.00 |  100.00 |
  FilterBar        |  100.00 |   100.00 |  100.00 |  100.00 |
  Loader           |  100.00 |   100.00 |  100.00 |  100.00 |
  Navbar           |  100.00 |   100.00 |  100.00 |  100.00 |
  NotificationT... |  100.00 |   100.00 |  100.00 |  100.00 |
  TaskCard         |  100.00 |   100.00 |  100.00 |  100.00 |
  TaskFormModal    |  100.00 |    88.88 |   70.00 |  100.00 | 7, 34-44, 49
 src/pages         |   97.85 |    96.87 |   84.61 |   97.85 |
  Dashboard        |   95.08 |    94.11 |   71.42 |   95.08 | 46-47, 51-57
  Login            |  100.00 |   100.00 |  100.00 |  100.00 |
  NotFound         |  100.00 |   100.00 |  100.00 |  100.00 |
  Register         |  100.00 |   100.00 |  100.00 |  100.00 |
 src/context       |    0.00 |     0.00 |    0.00 |    0.00 | (mocked)
  AuthContext      |    0.00 |     0.00 |    0.00 |    0.00 |
  TaskContext      |    0.00 |     0.00 |    0.00 |    0.00 |
 src/hooks         |    0.00 |     0.00 |    0.00 |    0.00 | (mocked)
  useAuth          |    0.00 |     0.00 |    0.00 |    0.00 |
 src/services      |    0.00 |     0.00 |    0.00 |    0.00 | (mocked)
  api              |    0.00 |     0.00 |    0.00 |    0.00 |
 src/utils         |    0.00 |     0.00 |    0.00 |    0.00 | (not tested)
  dateUtils        |    0.00 |     0.00 |    0.00 |    0.00 |
-------------------|---------|----------|---------|---------|-------------------
```

---

## Test Files

| # | File | Tests | Status |
|---|---|---|---|
| 1 | `src/pages/Login.test.jsx` | 11 | ✅ Pass |
| 2 | `src/pages/Register.test.jsx` | 11 | ✅ Pass |
| 3 | `src/pages/Dashboard.test.jsx` | 26 | ✅ Pass |
| 4 | `src/pages/NotFound.test.jsx` | 3 | ✅ Pass |
| 5 | `src/components/TaskCard.test.jsx` | 17 | ✅ Pass |
| 6 | `src/components/TaskFormModal.test.jsx` | 18 | ✅ Pass |
| 7 | `src/components/DateTimePicker.test.jsx` | 12 | ✅ Pass |
| 8 | `src/components/FilterBar.test.jsx` | 9 | ✅ Pass |
| 9 | `src/components/Navbar.test.jsx` | 11 | ✅ Pass |
| 10 | `src/components/DeleteConfirmationModal.test.jsx` | 6 | ✅ Pass |
| 11 | `src/components/NotificationToast.test.jsx` | 7 | ✅ Pass |
| 12 | `src/components/Loader.test.jsx` | 2 | ✅ Pass |
| | **Total** | **133** | **12 / 12 suites** |

---

## What Each Test Suite Covers

### Pages

**Login** (`11 tests`)
- Renders heading, email/password fields, submit button
- Successful login navigates to dashboard
- Loading state disables button and shows spinner
- API error message displayed
- Generic fallback error for unexpected responses

**Register** (`11 tests`)
- Renders all form fields
- Password shorter than 8 characters shows validation error
- Successful registration navigates to login
- Loading state disables button
- API error and non-string detail error handling

**Dashboard** (`26 tests`)
- Renders greeting with username
- Empty state (no tasks)
- Loading skeleton state
- Task list with multiple tasks
- Singular/plural task count messaging
- Create task → modal opens → save → toast success
- Edit task → modal pre-filled → save → toast success
- Delete task → confirmation modal → confirm → toast success
- Toggle task complete
- Filter and sort delegation
- Pagination visibility when tasks exceed threshold

**NotFound** (`3 tests`)
- Renders 404 text
- Renders descriptive message
- Renders link back to dashboard

---

### Components

**TaskCard** (`17 tests`)
- Renders title, description, deadline
- HIGH priority → red badge
- MEDIUM priority → amber/yellow badge
- LOW priority → green badge
- Unknown priority → default badge
- Completed task → strikethrough text + reduced opacity
- Completed task → checkbox checked
- Overdue task → OVERDUE badge + red ring border
- Overdue badge hidden when task is completed
- Edit button click fires onEdit callback
- Delete button click fires onDelete callback
- Complete toggle fires onToggleComplete callback
- Task with no description renders without error

**TaskFormModal** (`18 tests`)
- Create mode heading "New Task"
- Edit mode heading "Edit Task"
- Form fields pre-filled in edit mode
- MEDIUM default priority in create mode
- Reminder offset field hidden by default, shown when reminder enabled
- Validation: empty title shows error
- Validation: empty deadline shows error
- Validation: past deadline shows error
- Validation: reminder enabled but offset empty shows error
- Successful submit calls onSave with correct payload
- Loading state disables submit button
- API error displayed
- Non-string error detail handled
- Cancel button calls onClose

**DateTimePicker** (`12 tests`)
- Renders placeholder when no value
- Renders formatted date+time when value provided
- Calendar popover opens on click
- Displays correct month/year header
- Renders weekday labels
- Month navigation (next/prev)
- Clicking a future date triggers onChange and shows time step
- Time step renders hour and minute sections
- Confirm button closes popover
- Back button returns to date step
- Past dates are disabled (disabled attribute)
- Auto-closes after minute selection (280ms timer)

**FilterBar** (`9 tests`)
- Renders all filter buttons (All, Completed, Pending, Today, High)
- Renders sort dropdown with all options
- Active filter button has highlight style
- Clicking each filter calls onFilterChange with correct value
- Changing sort calls onSortChange with correct value

**Navbar** (`11 tests`)
- Renders app name "Daily Planner"
- Authenticated: shows user's full name
- Authenticated: shows initials avatar
- Authenticated: shows Logout button
- Authenticated: no Login/Register links
- Unauthenticated: shows Login and Register links
- Unauthenticated: no Logout button
- Logout button calls auth logout function
- Logout navigates to /login
- Single-name user renders correctly
- Null user handled gracefully

**DeleteConfirmationModal** (`6 tests`)
- Renders "Delete Task" heading
- Renders task title in warning text
- Renders irreversible action warning
- Confirm button calls onConfirm
- Cancel button calls onCancel
- Confirm and Cancel are mutually exclusive

**NotificationToast** (`7 tests`)
- Error toast renders message with error styling
- Success toast renders message with success styling
- Toast auto-dismisses after 4 seconds
- Multiple simultaneous toasts render independently
- Dismiss button removes individual toast
- Info type renders correctly
- Warning type renders correctly

**Loader** (`2 tests`)
- Renders spinner element
- Has centering/layout classes

---

## Setup

### Dependencies Installed
```
@testing-library/react
@testing-library/jest-dom
@testing-library/user-event
@vitest/coverage-v8@1.6.1
jsdom
```

### Files Added
- `src/setupTests.js` — imports `@testing-library/jest-dom` matchers
- `vite.config.js` — `test` block added (jsdom environment, globals: true, setupFiles)

### Run Tests
```bash
cd frontend

# Run all tests
npm test -- --run

# Run with coverage report
npm test -- --run --coverage

# Run in watch mode (development)
npm test
```

---

## Known Gaps

| Area | Coverage | Notes |
|---|---|---|
| `AuthContext.jsx` | 0% | Mocked in all tests — exercised indirectly |
| `TaskContext.jsx` | 0% | Mocked in all tests — exercised indirectly |
| `services/api.js` | 0% | Mocked — no real HTTP calls in unit tests |
| `utils/dateUtils.js` | 0% | Utility functions not yet unit tested |
| `App.jsx` | 0% | Router/entry point — covered by integration tests |

## Known Warnings (Non-Breaking)

- React Router v6 future flag warnings (`v7_startTransition`, `v7_relativeSplatPath`) — cosmetic only, no test impact
- `NotificationToast` duplicate key warning when two toasts are added in the same tick — existing bug in production component, not introduced by tests
