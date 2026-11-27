def test_list_projects(client, admin_headers):
    response = client.get("/api/v1/projects/", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    assert "progress_percentage" in data[0]

def test_create_project_admin(client, admin_headers):
    response = client.post(
        "/api/v1/projects/",
        headers=admin_headers,
        json={
            "name": "Automated Security Audit",
            "key": "ASA-99",
            "description": "SOC2 and ISO 27001 continuous compliance audit platform.",
            "status": "planning",
            "priority": "high",
            "budget": 60000.0
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Automated Security Audit"
    assert data["key"] == "ASA-99"

def test_get_project_details(client, admin_headers):
    response = client.get("/api/v1/projects/1", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == 1
    assert "members" in data
    assert "tasks" in data
    assert "activities" in data
