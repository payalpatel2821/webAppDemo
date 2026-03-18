def test_register_success(client):
    payload = {"name": "Alice", "email": "alice@example.com", "password": "strongpass1"}
    response = client.post("/api/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Alice"
    assert data["email"] == "alice@example.com"
    assert "id" in data
    assert "created_at" in data
    assert "password" not in data
    assert "password_hash" not in data


def test_register_duplicate_email(client):
    payload = {"name": "Alice", "email": "alice@example.com", "password": "strongpass1"}
    client.post("/api/register", json=payload)
    response = client.post("/api/register", json=payload)
    assert response.status_code == 409
    assert response.json()["detail"] == "Email already registered"


def test_register_short_password(client):
    payload = {"name": "Bob", "email": "bob@example.com", "password": "short"}
    response = client.post("/api/register", json=payload)
    assert response.status_code == 422


def test_login_success(client, registered_user):
    payload = {"email": "test@example.com", "password": "securepassword123"}
    response = client.post("/api/login", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_wrong_password(client, registered_user):
    payload = {"email": "test@example.com", "password": "wrongpassword99"}
    response = client.post("/api/login", json=payload)
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_unknown_email(client):
    payload = {"email": "nobody@example.com", "password": "whatever1234"}
    response = client.post("/api/login", json=payload)
    assert response.status_code == 401


def test_profile_requires_auth(client):
    response = client.get("/api/profile")
    assert response.status_code == 401


def test_profile_returns_correct_user(client, registered_user, auth_token):
    response = client.get("/api/profile", headers={"Authorization": f"Bearer {auth_token}"})
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "test@example.com"
    assert data["name"] == "Test User"
    assert data["id"] == registered_user["id"]
    assert "password" not in data
    assert "password_hash" not in data
