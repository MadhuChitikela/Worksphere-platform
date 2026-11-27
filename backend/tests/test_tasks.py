def test_list_tasks(client, admin_headers):
    response = client.get("/api/v1/tasks/", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1

def test_create_and_update_task_status(client, admin_headers):
    # 1. Create task
    create_resp = client.post(
        "/api/v1/tasks/",
        headers=admin_headers,
        json={
            "project_id": 1,
            "title": "Configure SSL certificates renewal",
            "description": "Let's Encrypt automated certbot setup with DNS challenge.",
            "status": "todo",
            "priority": "medium",
            "estimated_hours": 4.0
        }
    )
    assert create_resp.status_code == 201
    task_id = create_resp.json()["id"]

    # 2. Update task status (Kanban movement)
    status_resp = client.patch(
        f"/api/v1/tasks/{task_id}/status",
        headers=admin_headers,
        json={"status": "in_progress", "order_index": 2.5}
    )
    assert status_resp.status_code == 200
    assert status_resp.json()["status"] == "in_progress"

def test_task_commenting(client, employee_headers):
    response = client.post(
        "/api/v1/comments/task/1",
        headers=employee_headers,
        json={"content": "Verified the network rules in staging environment."}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["content"] == "Verified the network rules in staging environment."
    assert data["task_id"] == 1
