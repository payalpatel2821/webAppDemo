import uuid
from datetime import datetime, timedelta, timezone


def future(days=1):
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def past():
    return (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()


def make_task(client, auth_headers, **overrides):
    payload = {
        "title": "My Task",
        "priority": "MEDIUM",
        "deadline": future(),
        "reminder_enabled": False,
        **overrides,
    }
    return client.post("/api/tasks", json=payload, headers=auth_headers)


def _two_users(client):
    """Helper: register two users and return their auth headers."""
    client.post("/api/register", json={"name": "U1", "email": "u1@x.com", "password": "password1!"})
    client.post("/api/register", json={"name": "U2", "email": "u2@x.com", "password": "password2!"})
    token1 = client.post("/api/login", json={"email": "u1@x.com", "password": "password1!"}).json()["access_token"]
    token2 = client.post("/api/login", json={"email": "u2@x.com", "password": "password2!"}).json()["access_token"]
    h1 = {"Authorization": f"Bearer {token1}"}
    h2 = {"Authorization": f"Bearer {token2}"}
    return h1, h2


# ── Existing tests (updated for bug fixes) ──────────────────────────────


def test_create_task_success(client, auth_headers):
    response = make_task(client, auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "My Task"
    assert data["priority"] == "MEDIUM"
    assert data["is_completed"] is False
    assert data["reminder_sent"] is False
    assert "is_deleted" in data  # BUG-004: is_deleted must be in response


def test_create_task_missing_title(client, auth_headers):
    payload = {"priority": "LOW", "deadline": future(), "reminder_enabled": False}
    response = client.post("/api/tasks", json=payload, headers=auth_headers)
    assert response.status_code == 422


def test_create_task_past_deadline(client, auth_headers):
    """BUG-001: past deadline on create should return 400 (not 422)."""
    response = make_task(client, auth_headers, deadline=past())
    assert response.status_code == 400
    assert response.json()["detail"] == "Deadline must be a future datetime"


def test_create_task_reminder_without_offset(client, auth_headers):
    response = make_task(client, auth_headers, reminder_enabled=True, reminder_offset_minutes=None)
    assert response.status_code == 422


def test_get_tasks_filter_completed(client, auth_headers):
    make_task(client, auth_headers, title="Task A")
    r = make_task(client, auth_headers, title="Task B")
    task_id = r.json()["id"]
    client.patch(f"/api/tasks/{task_id}/complete", headers=auth_headers)

    response = client.get("/api/tasks?filter=completed", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert all(t["is_completed"] for t in data["items"])
    assert data["total"] == 1


def test_get_tasks_filter_today(client, auth_headers):
    today_deadline = datetime.now(timezone.utc).replace(hour=23, minute=0, second=0).isoformat()
    make_task(client, auth_headers, title="Today Task", deadline=today_deadline)
    make_task(client, auth_headers, title="Future Task", deadline=future(3))

    response = client.get("/api/tasks?filter=today", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["title"] == "Today Task"


def test_get_tasks_sort_by_deadline(client, auth_headers):
    make_task(client, auth_headers, title="Far", deadline=future(10))
    make_task(client, auth_headers, title="Near", deadline=future(1))

    response = client.get("/api/tasks?sort=deadline", headers=auth_headers)
    assert response.status_code == 200
    items = response.json()["items"]
    assert items[0]["title"] == "Near"


def test_get_task_by_id(client, auth_headers):
    r = make_task(client, auth_headers)
    task_id = r.json()["id"]
    response = client.get(f"/api/tasks/{task_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["id"] == task_id


def test_get_task_not_found(client, auth_headers):
    response = client.get(f"/api/tasks/{uuid.uuid4()}", headers=auth_headers)
    assert response.status_code == 404


def test_update_task(client, auth_headers):
    r = make_task(client, auth_headers)
    task_id = r.json()["id"]
    response = client.put(
        f"/api/tasks/{task_id}",
        json={"title": "Updated Title", "priority": "HIGH"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Updated Title"
    assert data["priority"] == "HIGH"


def test_delete_task_soft_deletes(client, auth_headers):
    """BUG-002: DELETE returns 200 with body {"detail": "Task deleted"}."""
    r = make_task(client, auth_headers)
    task_id = r.json()["id"]
    response = client.delete(f"/api/tasks/{task_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json() == {"detail": "Task deleted"}

    # Task should no longer be accessible
    get_response = client.get(f"/api/tasks/{task_id}", headers=auth_headers)
    assert get_response.status_code == 404

    # Task should not appear in list
    list_response = client.get("/api/tasks", headers=auth_headers)
    task_ids = [t["id"] for t in list_response.json()["items"]]
    assert task_id not in task_ids


def test_mark_complete_toggle(client, auth_headers):
    r = make_task(client, auth_headers)
    task_id = r.json()["id"]

    r1 = client.patch(f"/api/tasks/{task_id}/complete", headers=auth_headers)
    assert r1.json()["is_completed"] is True

    r2 = client.patch(f"/api/tasks/{task_id}/complete", headers=auth_headers)
    assert r2.json()["is_completed"] is False


def test_tasks_isolated_per_user(client):
    """BUG-003: Cross-user direct access returns 403 (not 404)."""
    h1, h2 = _two_users(client)

    # User 1 creates a task
    r = client.post("/api/tasks", json={"title": "U1 Task", "priority": "LOW", "deadline": future(), "reminder_enabled": False}, headers=h1)
    task_id = r.json()["id"]

    # User 2 should not see it in list
    list_r = client.get("/api/tasks", headers=h2)
    ids = [t["id"] for t in list_r.json()["items"]]
    assert task_id not in ids

    # User 2 should get 403 when accessing directly
    get_r = client.get(f"/api/tasks/{task_id}", headers=h2)
    assert get_r.status_code == 403


# ── New tests for bug fixes ──────────────────────────────────────────────


def test_cross_user_get_returns_403(client):
    """T1: GET /api/tasks/{id} for another user's task returns 403."""
    h1, h2 = _two_users(client)
    r = make_task(client, h1, title="Private Task")
    task_id = r.json()["id"]
    response = client.get(f"/api/tasks/{task_id}", headers=h2)
    assert response.status_code == 403
    assert response.json()["detail"] == "Forbidden"


def test_cross_user_update_returns_403(client):
    """T2: PUT /api/tasks/{id} for another user's task returns 403."""
    h1, h2 = _two_users(client)
    r = make_task(client, h1, title="Private Task")
    task_id = r.json()["id"]
    response = client.put(f"/api/tasks/{task_id}", json={"title": "Hacked"}, headers=h2)
    assert response.status_code == 403
    assert response.json()["detail"] == "Forbidden"


def test_cross_user_delete_returns_403(client):
    """T3: DELETE /api/tasks/{id} for another user's task returns 403."""
    h1, h2 = _two_users(client)
    r = make_task(client, h1, title="Private Task")
    task_id = r.json()["id"]
    response = client.delete(f"/api/tasks/{task_id}", headers=h2)
    assert response.status_code == 403
    assert response.json()["detail"] == "Forbidden"


def test_cross_user_complete_returns_403(client):
    """T4: PATCH /api/tasks/{id}/complete for another user's task returns 403."""
    h1, h2 = _two_users(client)
    r = make_task(client, h1, title="Private Task")
    task_id = r.json()["id"]
    response = client.patch(f"/api/tasks/{task_id}/complete", headers=h2)
    assert response.status_code == 403
    assert response.json()["detail"] == "Forbidden"


def test_delete_returns_200_with_body(client, auth_headers):
    """T5: DELETE returns 200 with {"detail": "Task deleted"} body."""
    r = make_task(client, auth_headers)
    task_id = r.json()["id"]
    response = client.delete(f"/api/tasks/{task_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json() == {"detail": "Task deleted"}


def test_update_task_past_deadline_returns_400(client, auth_headers):
    """T6: Update task with past deadline returns 400."""
    r = make_task(client, auth_headers)
    task_id = r.json()["id"]
    response = client.put(
        f"/api/tasks/{task_id}",
        json={"deadline": past()},
        headers=auth_headers,
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Deadline must be a future datetime"


def test_update_deadline_recalculates_reminder_time(client, auth_headers):
    """T7: Update task deadline recalculates reminder_time."""
    r = make_task(
        client, auth_headers,
        reminder_enabled=True,
        reminder_offset_minutes=30,
        deadline=future(2),
    )
    task_id = r.json()["id"]
    original_reminder_time = r.json()["reminder_time"]

    new_deadline = future(5)
    response = client.put(
        f"/api/tasks/{task_id}",
        json={"deadline": new_deadline},
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert data["reminder_time"] != original_reminder_time
    assert data["reminder_time"] is not None


def test_reenable_reminder_recalculates(client, auth_headers):
    """T8: Re-enabling reminder recalculates reminder_time and resets reminder_sent."""
    r = make_task(
        client, auth_headers,
        reminder_enabled=True,
        reminder_offset_minutes=30,
        deadline=future(2),
    )
    task_id = r.json()["id"]

    # Disable reminder
    r2 = client.put(
        f"/api/tasks/{task_id}",
        json={"reminder_enabled": False},
        headers=auth_headers,
    )
    assert r2.status_code == 200
    assert r2.json()["reminder_time"] is None

    # Re-enable reminder
    r3 = client.put(
        f"/api/tasks/{task_id}",
        json={"reminder_enabled": True, "reminder_offset_minutes": 60},
        headers=auth_headers,
    )
    assert r3.status_code == 200
    data = r3.json()
    assert data["reminder_time"] is not None
    assert data["reminder_sent"] is False


def test_default_pagination_limit_is_50(client, auth_headers):
    """T9: Default pagination limit is 50."""
    make_task(client, auth_headers)
    response = client.get("/api/tasks", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["limit"] == 50


def test_expired_token_returns_401(client, registered_user):
    """T21: Expired/invalid JWT token returns 401."""
    response = client.get(
        "/api/tasks",
        headers={"Authorization": "Bearer invalid.token.here"},
    )
    assert response.status_code == 401


def test_malformed_auth_header_returns_error(client, registered_user):
    """T22: Malformed Authorization header returns error."""
    response = client.get(
        "/api/tasks",
        headers={"Authorization": "NotBearer sometoken"},
    )
    # FastAPI OAuth2PasswordBearer rejects non-Bearer tokens
    assert response.status_code in (401, 403)


def test_task_response_contains_is_deleted(client, auth_headers):
    """BUG-004 verification: TaskResponse includes is_deleted field."""
    r = make_task(client, auth_headers)
    data = r.json()
    assert "is_deleted" in data
    assert data["is_deleted"] is False
