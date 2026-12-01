"""Backend API tests for the Spoken English Learning Flask server."""

from __future__ import annotations

import os
import sys
from unittest.mock import patch

import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app  # noqa: E402
from config import Config  # noqa: E402


@pytest.fixture()
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ok"
    assert "openai_configured" in data
    assert "firebase_admin_configured" in data


def test_topics_list(client):
    resp = client.get("/api/topics/list")
    assert resp.status_code == 200
    data = resp.get_json()
    assert isinstance(data["topics"], list)
    assert len(data["topics"]) >= 6
    assert "title" in data["topics"][0]
    assert "starter_question" in data["topics"][0]


def test_openai_missing_returns_503_no_dummy_fallback(client, monkeypatch, tmp_path):
    monkeypatch.setattr(Config, "ENV_PATH", str(tmp_path / ".env.missing"))
    monkeypatch.setattr(Config, "OPENAI_API_KEY", "")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    resp = client.post(
        "/api/grammar/correct",
        json={"text": "She go to school yesterday.", "style": "Everyday"},
    )
    assert resp.status_code == 503
    data = resp.get_json()
    assert data["code"] == "OPENAI_NOT_CONFIGURED"


def test_chat_endpoint_validation(client):
    resp = client.post("/api/chat", json={"messages": []})
    assert resp.status_code == 400


def test_chat_endpoint_with_openai_service(client):
    mocked = {
        "reply": "That sounds exciting! What do you enjoy most about your mornings?",
        "coaching_tip": "Use 'wake up' instead of 'waking up' after 'I usually'.",
        "better_phrasing": "I usually wake up at 7 a.m.",
        "suggested_replies": ["I love having coffee first.", "I go for a short walk."],
    }
    with patch("app.chat_practice", return_value=mocked) as mock_fn:
        resp = client.post(
            "/api/chat",
            json={
                "messages": [{"role": "user", "content": "I usually waking up at 7."}],
                "level": "Intermediate",
                "persona": "Friendly Coach",
            },
        )
        assert resp.status_code == 200
        assert resp.get_json() == mocked
        mock_fn.assert_called_once()


def test_grammar_endpoint_with_openai_service(client):
    mocked = {
        "original_text": "He don't like coffee.",
        "corrected_text": "He doesn't like coffee.",
        "is_perfect": False,
        "grammar_score": 72,
        "summary": "Subject-verb agreement corrected for third-person singular.",
        "mistakes": [
            {
                "original": "don't",
                "correction": "doesn't",
                "category": "Subject-Verb Agreement",
                "explanation": "Use 'doesn't' with 'he', 'she', or 'it'.",
            }
        ],
        "alternatives": {
            "casual": "He's not really into coffee.",
            "professional": "He prefers not to drink coffee.",
            "native": "Coffee isn't really his thing.",
        },
    }
    with patch("app.correct_grammar", return_value=mocked):
        resp = client.post(
            "/api/grammar/correct",
            json={"text": "He don't like coffee.", "style": "Everyday"},
        )
        assert resp.status_code == 200
        assert resp.get_json()["corrected_text"] == "He doesn't like coffee."


def test_speaking_evaluate_endpoint(client):
    mocked = {
        "transcript": "Yesterday I go to market with my friend.",
        "fluency_score": 78,
        "grammar_score": 70,
        "vocabulary_score": 75,
        "clarity_score": 82,
        "overall_score": 76,
        "corrected_version": "Yesterday I went to the market with my friend.",
        "native_version": "I went to the market with a friend yesterday.",
        "strengths": ["Clear sentence structure"],
        "improvements": ["Use past tense 'went' for completed past actions."],
        "ai_follow_up": "Nice job! What did you buy at the market?",
    }
    with patch("app.evaluate_speaking", return_value=mocked):
        resp = client.post(
            "/api/speaking/evaluate",
            json={"transcript": "Yesterday I go to market with my friend."},
        )
        assert resp.status_code == 200
        assert resp.get_json()["overall_score"] == 76


def test_local_auth_register_login_reset_and_activity(client, tmp_path, monkeypatch):
    import local_store

    monkeypatch.setattr(local_store, "DB_PATH", str(tmp_path / "test_users.db"))
    monkeypatch.setattr(local_store, "SECRET_FILE", str(tmp_path / ".secret"))

    reg = client.post(
        "/api/local-auth/register",
        json={
            "fullName": "Shaluma Test",
            "email": "shaluma_test@gmail.com",
            "password": "password123",
        },
    )
    assert reg.status_code == 201
    token = reg.get_json()["token"]
    assert reg.get_json()["profile"]["fullName"] == "Shaluma Test"

    login = client.post(
        "/api/local-auth/login",
        json={"email": "shaluma_test@gmail.com", "password": "password123"},
    )
    assert login.status_code == 200

    act = client.post(
        "/api/local-db/activity",
        headers={"Authorization": f"Bearer {token}"},
        json={"type": "chat", "title": "Chat turn", "xpEarned": 15, "minutes": 2},
    )
    assert act.status_code == 200
    assert act.get_json()["profile"]["xp"] == 15
    assert act.get_json()["profile"]["stats"]["chatTurns"] == 1

    reset = client.post(
        "/api/local-auth/reset-password",
        json={"email": "shaluma_test@gmail.com", "newPassword": "newpassword123"},
    )
    assert reset.status_code == 200
    assert reset.get_json()["updated"] is True

