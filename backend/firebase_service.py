"""Optional Firebase Admin SDK initialization and token verification."""

from __future__ import annotations

import base64
import json
import os
from functools import wraps
from typing import Any, Callable

from flask import g, jsonify, request

from config import Config
from local_store import verify_local_token

_firebase_app = None
_firebase_init_error: str | None = None


def init_firebase_admin() -> bool:
    """Initialize Firebase Admin SDK if a service account file is configured."""
    global _firebase_app, _firebase_init_error

    if _firebase_app is not None:
        return True

    cred_path = Config.FIREBASE_SERVICE_ACCOUNT_PATH
    if not cred_path:
        return False

    if not os.path.exists(cred_path):
        _firebase_init_error = f"Service account file not found: {cred_path}"
        return False

    try:
        import firebase_admin
        from firebase_admin import credentials

        cred = credentials.Certificate(cred_path)
        options = {}
        if Config.FIREBASE_PROJECT_ID:
            options["projectId"] = Config.FIREBASE_PROJECT_ID
        _firebase_app = firebase_admin.initialize_app(cred, options or None)
        _firebase_init_error = None
        return True
    except Exception as exc:  # pragma: no cover - defensive runtime guard
        _firebase_init_error = str(exc)
        return False


def is_firebase_admin_configured() -> bool:
    """Return True if Firebase Admin SDK is active."""
    return _firebase_app is not None


def get_firebase_init_error() -> str | None:
    """Return initialization error message if Firebase Admin failed to load."""
    return _firebase_init_error


def _decode_jwt_uid_unverified(token: str) -> str | None:
    """Extract user_id/sub from a JWT payload when Admin SDK is not configured."""
    try:
        parts = token.split(".")
        if len(parts) < 2:
            return None
        payload = parts[1]
        padding = "=" * (-len(payload) % 4)
        decoded = base64.urlsafe_b64decode(payload + padding).decode("utf-8")
        data = json.loads(decoded)
        return data.get("user_id") or data.get("sub")
    except Exception:
        return None


def require_firebase_auth(fn: Callable[..., Any]) -> Callable[..., Any]:
    """Verify Firebase ID token when Admin SDK is configured, or require client bearer token."""

    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        auth_header = request.headers.get("Authorization", "")
        token = ""
        if auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()

        if is_firebase_admin_configured():
            if not token:
                return jsonify({"error": "Authentication token is required."}), 401
            local_uid = verify_local_token(token)
            if local_uid:
                g.uid = local_uid
                g.firebase_user = {"uid": local_uid}
                return fn(*args, **kwargs)
            try:
                from firebase_admin import auth as admin_auth

                decoded = admin_auth.verify_id_token(token)
                g.firebase_user = decoded
                g.uid = decoded.get("uid")
            except Exception as exc:
                return jsonify({"error": f"Invalid or expired auth token: {exc}"}), 401
        else:
            local_uid = verify_local_token(token) if token else None
            g.uid = local_uid or (_decode_jwt_uid_unverified(token) if token else None)
            g.firebase_user = {"uid": g.uid} if g.uid else None

        return fn(*args, **kwargs)

    return wrapper


def require_local_user(fn: Callable[..., Any]) -> Callable[..., Any]:
    """Require a valid local-auth signed token for SQLite user/progress endpoints."""

    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        auth_header = request.headers.get("Authorization", "")
        token = auth_header[7:].strip() if auth_header.startswith("Bearer ") else ""
        uid = verify_local_token(token)
        if not uid:
            return jsonify({"error": "Valid session token is required."}), 401
        g.local_uid = uid
        return fn(*args, **kwargs)

    return wrapper
