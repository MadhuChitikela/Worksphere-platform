def test_employee_cannot_create_project(client, employee_headers):
    # Employee role should be forbidden from creating projects
    response = client.post(
        "/api/v1/projects/",
        headers=employee_headers,
        json={
            "name": "Unauthorized Project",
            "key": "UNAUTH-01",
            "description": "This should fail",
            "status": "planning",
            "priority": "low"
        }
    )
    assert response.status_code == 403
    assert "Operation not permitted" in response.json()["detail"]

def test_pm_can_create_project(client, pm_headers):
    response = client.post(
        "/api/v1/projects/",
        headers=pm_headers,
        json={
            "name": "PM Authorized Project",
            "key": "PMA-01",
            "description": "Authorized project creation by PM",
            "status": "planning",
            "priority": "medium"
        }
    )
    assert response.status_code == 201
    assert response.json()["key"] == "PMA-01"

def test_employee_cannot_access_admin_user_creation(client, employee_headers):
    response = client.post(
        "/api/v1/users/",
        headers=employee_headers,
        json={
            "email": "hacker@worksphere.io",
            "username": "hacker",
            "password": "Password123",
            "full_name": "Hacker",
            "role_id": 1
        }
    )
    assert response.status_code == 403
