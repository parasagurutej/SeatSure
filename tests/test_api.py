from fastapi.testclient import TestClient
from backend.main import app
import uuid

client = TestClient(app)


def test_home():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "running"


def test_get_events():
    response = client.get("/events")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_get_nonexistent_event():
    response = client.get("/events/999999")
    assert response.status_code == 404


def test_unauthorized_profile():
    response = client.get("/auth/me")
    assert response.status_code == 401

    import uuid


def test_register_and_login():
    email = f"pytest_{uuid.uuid4().hex}@example.com"
    password = "TestPass123!"

    # Test registration
    register_response = client.post(
        "/auth/register",
        json={
            "name": "Pytest User",
            "email": email,
            "password": password
        }
    )

    assert register_response.status_code == 201

    # Test login
    login_response = client.post(
        "/auth/login",
        data={
            "username": email,
            "password": password
        }
    )

    assert login_response.status_code == 200
    assert "access_token" in login_response.json()