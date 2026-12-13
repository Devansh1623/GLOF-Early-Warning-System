"""Demo sessions can read the app but never change it."""
import pytest


@pytest.fixture
def demo_headers(client):
    res = client.post("/api/auth/demo")
    assert res.status_code == 200
    assert res.get_json()["user"]["demo"] is True
    return {"Authorization": f"Bearer {res.get_json()['token']}"}


@pytest.mark.parametrize("path", ["/api/lakes/", "/api/events/", "/api/alerts/", "/api/alerts/preferences"])
def test_demo_can_read(client, demo_headers, path):
    assert client.get(path, headers=demo_headers).status_code == 200


@pytest.mark.parametrize("method,path", [
    ("put", "/api/alerts/preferences"),
    ("patch", "/api/auth/profile"),
    ("patch", "/api/alerts/resolve/abc"),
    ("post", "/api/alerts/resolve-all"),
    ("post", "/api/alerts/test"),
    ("post", "/api/alerts/push/subscribe"),
    ("post", "/api/lakes/"),
    ("post", "/api/events/"),
])
def test_demo_cannot_write(client, demo_headers, mock_db, method, path):
    res = getattr(client, method)(path, headers=demo_headers, json={"endpoint": "x", "phone": "+919876543210"})
    assert res.status_code == 403
    assert mock_db.push_subscriptions.count_documents({}) == 0


def test_regular_user_can_still_write(client, user_token):
    res = client.put("/api/alerts/preferences", json={"email_enabled": False},
                     headers={"Authorization": f"Bearer {user_token}"})
    assert res.status_code == 200
