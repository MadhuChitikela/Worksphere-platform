def test_register_new_user(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "test.new@worksphere.io",
            "username": "test_new",
            "password": "Password@123",
            "full_name": "Test New User",
            "role": "employee",
            "department": "Engineering",
            "job_title": "Backend Intern"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "test.new@worksphere.io"
    assert data["username"] == "test_new"
    assert "hashed_password" not in data

def test_login_success(client):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@worksphere.io",
            "password": "Admin@123"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "admin@worksphere.io"
    assert data["user"]["role"] == "admin"

def test_login_invalid_password(client):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@worksphere.io",
            "password": "WrongPassword!"
        }
    )
    assert response.status_code == 401

def test_get_current_user_me(client, admin_headers):
    response = client.get("/api/v1/auth/me", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "admin@worksphere.io"
