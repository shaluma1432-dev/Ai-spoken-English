"""SQLite-backed authentication and learning-progress store (used when Firebase .env is not configured)."""

from __future__ import annotations

import json
import os
import sqlite3
import time
import uuid
from datetime import date, timedelta
from typing import Any

from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash

DB_PATH = os.path.join(os.path.dirname(__file__), "spoken_english.db")
SECRET_FILE = os.path.join(os.path.dirname(__file__), ".local_auth_secret")


def _get_serializer() -> URLSafeTimedSerializer:
    secret = os.getenv("LOCAL_AUTH_SECRET", "").strip()
    if not secret:
        if os.path.exists(SECRET_FILE):
            with open(SECRET_FILE, "r", encoding="utf-8") as f:
                secret = f.read().strip()
        if not secret:
            secret = uuid.uuid4().hex + uuid.uuid4().hex
            with open(SECRET_FILE, "w", encoding="utf-8") as f:
                f.write(secret)
    return URLSafeTimedSerializer(secret, salt="fluentpulse-local-auth")


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_local_db() -> None:
    """Create local SQLite tables if they do not exist."""
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                level TEXT NOT NULL DEFAULT 'Intermediate',
                daily_goal_minutes INTEGER NOT NULL DEFAULT 15,
                daily_goal_words INTEGER NOT NULL DEFAULT 5,
                bio TEXT NOT NULL DEFAULT 'Improving spoken fluency and everyday confidence with AI.',
                streak INTEGER NOT NULL DEFAULT 1,
                xp INTEGER NOT NULL DEFAULT 0,
                last_active_date TEXT NOT NULL,
                stats_json TEXT NOT NULL,
                weekly_activity_json TEXT NOT NULL,
                created_at_ms INTEGER NOT NULL,
                updated_at_ms INTEGER NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS activities (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                type TEXT NOT NULL,
                title TEXT NOT NULL,
                xp_earned INTEGER NOT NULL DEFAULT 15,
                score INTEGER,
                minutes INTEGER NOT NULL DEFAULT 2,
                details_json TEXT NOT NULL DEFAULT '{}',
                created_at_ms INTEGER NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS vocabulary (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                word_slug TEXT NOT NULL,
                word TEXT NOT NULL,
                data_json TEXT NOT NULL,
                learned_at_ms INTEGER NOT NULL,
                UNIQUE (user_id, word_slug),
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
            """
        )
        conn.commit()


def _default_stats() -> dict[str, Any]:
    return {
        "chatTurns": 0,
        "speakingSessions": 0,
        "grammarChecks": 0,
        "wordsLearned": 0,
        "topicsCompleted": 0,
        "totalMinutes": 0,
        "avgSpeakingScore": 0,
        "avgGrammarScore": 0,
    }


def _row_to_profile(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "uid": row["id"],
        "fullName": row["full_name"],
        "email": row["email"],
        "level": row["level"],
        "dailyGoalMinutes": row["daily_goal_minutes"],
        "dailyGoalWords": row["daily_goal_words"],
        "bio": row["bio"],
        "streak": row["streak"],
        "xp": row["xp"],
        "lastActiveDate": row["last_active_date"],
        "stats": json.loads(row["stats_json"] or "{}"),
        "weeklyActivity": json.loads(row["weekly_activity_json"] or "{}"),
        "authProvider": "local-sqlite",
    }


def create_token(uid: str) -> str:
    return _get_serializer().dumps({"uid": uid})


def verify_local_token(token: str, max_age_seconds: int = 60 * 60 * 24 * 14) -> str | None:
    if not token:
        return None
    try:
        data = _get_serializer().loads(token, max_age=max_age_seconds)
        return data.get("uid")
    except (BadSignature, SignatureExpired):
        return None


def register_user(full_name: str, email: str, password: str) -> dict[str, Any]:
    init_local_db()
    clean_name = full_name.strip()
    clean_email = email.strip().lower()
    if not clean_name:
        raise ValueError("Full name is required.")
    if "@" not in clean_email or "." not in clean_email.split("@")[-1]:
        raise ValueError("Please enter a valid email address (e.g., name@gmail.com).")
    if len(password) < 6:
        raise ValueError("Password must be at least 6 characters long.")

    uid = f"local_{uuid.uuid4().hex[:16]}"
    today = date.today().isoformat()
    now_ms = int(time.time() * 1000)
    stats_json = json.dumps(_default_stats())
    weekly_json = json.dumps({today: {"xp": 0, "sessions": 0}})
    pw_hash = generate_password_hash(password)

    with _connect() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE email = ?", (clean_email,)
        ).fetchone()
        if existing:
            raise ValueError("An account with this email already exists. Try signing in instead.")

        conn.execute(
            """
            INSERT INTO users (
                id, full_name, email, password_hash, level, daily_goal_minutes,
                daily_goal_words, streak, xp, last_active_date,
                stats_json, weekly_activity_json, created_at_ms, updated_at_ms
            ) VALUES (?, ?, ?, ?, 'Intermediate', 15, 5, 1, 0, ?, ?, ?, ?, ?)
            """,
            (uid, clean_name, clean_email, pw_hash, today, stats_json, weekly_json, now_ms, now_ms),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()

    return {"token": create_token(uid), "profile": _row_to_profile(row)}


def login_user(email: str, password: str) -> dict[str, Any]:
    init_local_db()
    clean_email = email.strip().lower()
    with _connect() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?", (clean_email,)
        ).fetchone()
        if not row or not check_password_hash(row["password_hash"], password):
            raise ValueError("Invalid email or password. Please check your credentials and try again.")
    return {"token": create_token(row["id"]), "profile": _row_to_profile(row)}


def reset_password(email: str, new_password: str | None = None) -> dict[str, Any]:
    init_local_db()
    clean_email = email.strip().lower()
    with _connect() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?", (clean_email,)
        ).fetchone()
        if not row:
            raise ValueError("No registered account found with that email address.")
        if new_password is not None:
            if len(new_password) < 6:
                raise ValueError("New password must be at least 6 characters long.")
            pw_hash = generate_password_hash(new_password)
            now_ms = int(time.time() * 1000)
            conn.execute(
                "UPDATE users SET password_hash = ?, updated_at_ms = ? WHERE id = ?",
                (pw_hash, now_ms, row["id"]),
            )
            conn.commit()
            return {"updated": True, "message": "Password has been reset successfully. You can now log in."}
    return {"exists": True, "message": "Account verified. Enter a new password below to reset it."}


def get_profile(uid: str) -> dict[str, Any] | None:
    init_local_db()
    with _connect() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
        return _row_to_profile(row) if row else None


def update_profile(uid: str, updates: dict[str, Any]) -> dict[str, Any]:
    init_local_db()
    now_ms = int(time.time() * 1000)
    with _connect() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
        if not row:
            raise ValueError("User not found.")

        full_name = str(updates.get("fullName", row["full_name"])).strip() or row["full_name"]
        level = str(updates.get("level", row["level"])).strip() or row["level"]
        daily_min = int(updates.get("dailyGoalMinutes", row["daily_goal_minutes"]))
        daily_words = int(updates.get("dailyGoalWords", row["daily_goal_words"]))
        bio = str(updates.get("bio", row["bio"]))

        conn.execute(
            """
            UPDATE users
            SET full_name = ?, level = ?, daily_goal_minutes = ?, daily_goal_words = ?, bio = ?, updated_at_ms = ?
            WHERE id = ?
            """,
            (full_name, level, daily_min, daily_words, bio, now_ms, uid),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    return _row_to_profile(updated)


def log_activity(
    uid: str,
    *,
    activity_type: str,
    title: str,
    xp_earned: int = 15,
    score: int | None = None,
    minutes: int = 2,
    details: dict[str, Any] | None = None,
) -> dict[str, Any]:
    init_local_db()
    now_ms = int(time.time() * 1000)
    today = date.today().isoformat()
    yesterday = (date.today() - timedelta(days=1)).isoformat()

    with _connect() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
        if not row:
            raise ValueError("User not found.")

        act_id = f"act_{uuid.uuid4().hex[:16]}"
        conn.execute(
            """
            INSERT INTO activities (id, user_id, type, title, xp_earned, score, minutes, details_json, created_at_ms)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                act_id,
                uid,
                activity_type,
                title,
                int(xp_earned),
                score,
                int(minutes),
                json.dumps(details or {}),
                now_ms,
            ),
        )

        prev_date = row["last_active_date"] or today
        next_streak = row["streak"] or 1
        if prev_date != today:
            next_streak = (next_streak + 1) if prev_date == yesterday else 1

        stats = json.loads(row["stats_json"] or "{}")
        if activity_type == "chat":
            stats["chatTurns"] = stats.get("chatTurns", 0) + 1
        elif activity_type == "speaking":
            prev_c = stats.get("speakingSessions", 0)
            prev_avg = stats.get("avgSpeakingScore", 0)
            stats["speakingSessions"] = prev_c + 1
            if isinstance(score, (int, float)):
                stats["avgSpeakingScore"] = round((prev_avg * prev_c + score) / (prev_c + 1))
        elif activity_type == "grammar":
            prev_c = stats.get("grammarChecks", 0)
            prev_avg = stats.get("avgGrammarScore", 0)
            stats["grammarChecks"] = prev_c + 1
            if isinstance(score, (int, float)):
                stats["avgGrammarScore"] = round((prev_avg * prev_c + score) / (prev_c + 1))
        elif activity_type == "vocabulary":
            stats["wordsLearned"] = stats.get("wordsLearned", 0) + 1
        elif activity_type == "topic":
            stats["topicsCompleted"] = stats.get("topicsCompleted", 0) + 1

        stats["totalMinutes"] = stats.get("totalMinutes", 0) + int(minutes)

        weekly = json.loads(row["weekly_activity_json"] or "{}")
        today_entry = weekly.get(today, {"xp": 0, "sessions": 0})
        weekly[today] = {
            "xp": today_entry.get("xp", 0) + int(xp_earned),
            "sessions": today_entry.get("sessions", 0) + 1,
        }

        next_xp = (row["xp"] or 0) + int(xp_earned)
        conn.execute(
            """
            UPDATE users
            SET xp = ?, streak = ?, last_active_date = ?, stats_json = ?, weekly_activity_json = ?, updated_at_ms = ?
            WHERE id = ?
            """,
            (next_xp, next_streak, today, json.dumps(stats), json.dumps(weekly), now_ms, uid),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    return _row_to_profile(updated)


def get_activities(uid: str, max_items: int = 25) -> list[dict[str, Any]]:
    init_local_db()
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM activities WHERE user_id = ? ORDER BY created_at_ms DESC LIMIT ?",
            (uid, int(max_items)),
        ).fetchall()
    return [
        {
            "id": r["id"],
            "type": r["type"],
            "title": r["title"],
            "xpEarned": r["xp_earned"],
            "score": r["score"],
            "minutes": r["minutes"],
            "details": json.loads(r["details_json"] or "{}"),
            "createdAtMs": r["created_at_ms"],
        }
        for r in rows
    ]


def _slugify(word: str) -> str:
    return "".join(c.lower() if c.isalnum() else "-" for c in word.strip()).strip("-")


def save_word(uid: str, word_obj: dict[str, Any]) -> None:
    init_local_db()
    word = str(word_obj.get("word", "")).strip()
    slug = _slugify(word)
    if not slug:
        return
    now_ms = int(time.time() * 1000)
    with _connect() as conn:
        existing = conn.execute(
            "SELECT id FROM vocabulary WHERE user_id = ? AND word_slug = ?",
            (uid, slug),
        ).fetchone()
        conn.execute(
            """
            INSERT INTO vocabulary (id, user_id, word_slug, word, data_json, learned_at_ms)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, word_slug) DO UPDATE SET data_json = excluded.data_json, learned_at_ms = excluded.learned_at_ms
            """,
            (f"voc_{uuid.uuid4().hex[:14]}", uid, slug, word, json.dumps(word_obj), now_ms),
        )
        conn.commit()
    if not existing:
        log_activity(
            uid,
            activity_type="vocabulary",
            title=f"Learned word: {word}",
            xp_earned=15,
            minutes=2,
            details={"word": word},
        )


def remove_word(uid: str, word: str) -> None:
    init_local_db()
    slug = _slugify(word)
    if not slug:
        return
    with _connect() as conn:
        conn.execute(
            "DELETE FROM vocabulary WHERE user_id = ? AND word_slug = ?",
            (uid, slug),
        )
        conn.commit()


def get_words(uid: str) -> list[dict[str, Any]]:
    init_local_db()
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM vocabulary WHERE user_id = ? ORDER BY learned_at_ms DESC LIMIT 100",
            (uid,),
        ).fetchall()
    result = []
    for r in rows:
        data = json.loads(r["data_json"] or "{}")
        data["id"] = r["id"]
        result.append(data)
    return result
