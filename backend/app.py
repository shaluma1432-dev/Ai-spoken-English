"""Flask API server for the AI Spoken English Learning Web Application."""

from __future__ import annotations

import os
import tempfile
from typing import Any

from flask import Flask, Response, g, jsonify, request
from flask_cors import CORS
from werkzeug.utils import secure_filename

from config import Config
from firebase_service import (
    get_firebase_init_error,
    init_firebase_admin,
    is_firebase_admin_configured,
    require_firebase_auth,
    require_local_user,
)
from local_store import (
    get_activities as local_get_activities,
    get_profile as local_get_profile,
    get_words as local_get_words,
    init_local_db,
    log_activity as local_log_activity,
    login_user as local_login_user,
    register_user as local_register_user,
    remove_word as local_remove_word,
    reset_password as local_reset_password,
    save_word as local_save_word,
    update_profile as local_update_profile,
)
from openai_service import (
    OpenAINotConfiguredError,
    OpenAIServiceError,
    chat_practice,
    check_vocabulary_sentence,
    correct_grammar,
    evaluate_speaking,
    generate_custom_topic,
    generate_progress_insights,
    generate_vocabulary,
    synthesize_speech,
    topic_practice_turn,
    transcribe_audio,
)
from topics_catalog import DAILY_TOPICS


def create_app() -> Flask:
    """Create and configure the Flask application."""
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = 25 * 1024 * 1024  # 25 MB max audio upload

    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        supports_credentials=True,
    )

    init_firebase_admin()
    init_local_db()

    @app.errorhandler(OpenAINotConfiguredError)
    def handle_openai_not_configured(err: OpenAINotConfiguredError):
        return (
            jsonify(
                {
                    "error": str(err),
                    "code": "OPENAI_NOT_CONFIGURED",
                }
            ),
            503,
        )

    @app.errorhandler(OpenAIServiceError)
    def handle_openai_service_error(err: OpenAIServiceError):
        return jsonify({"error": str(err), "code": "OPENAI_ERROR"}), 502

    @app.errorhandler(ValueError)
    def handle_value_error(err: ValueError):
        return jsonify({"error": str(err), "code": "VALIDATION_ERROR"}), 400

    @app.get("/")
    def index():
        return jsonify(
            {
                "service": "FluentPulse AI Spoken English Backend",
                "status": "running",
                "frontend_url": "http://localhost:5173",
                "health_url": "/api/health",
                "openai_configured": Config.is_openai_configured(),
            }
        )

    @app.get("/api/health")
    def health():
        return jsonify(
            {
                "status": "ok",
                "openai_configured": Config.is_openai_configured(),
                "openai_model": Config.OPENAI_MODEL,
                "firebase_admin_configured": is_firebase_admin_configured(),
                "firebase_admin_error": get_firebase_init_error(),
            }
        )

    @app.post("/api/config/openai-key")
    def api_save_openai_key():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        api_key = str(payload.get("apiKey", "")).strip()
        if not api_key.startswith("sk-") or len(api_key) < 20:
            return (
                jsonify(
                    {
                        "error": "Please enter a valid OpenAI API key (starting with 'sk-')."
                    }
                ),
                400,
            )
        Config.save_openai_api_key(api_key)
        return jsonify({"saved": True, "openai_configured": True})

    @app.post("/api/chat")
    @require_firebase_auth
    def api_chat():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        messages = payload.get("messages", [])
        level = payload.get("level", "Intermediate")
        persona = payload.get("persona", "Friendly English Coach")
        topic = payload.get("topic")
        if not isinstance(messages, list) or not messages:
            return jsonify({"error": "messages list is required."}), 400
        result = chat_practice(
            messages=messages, level=level, persona=persona, topic=topic
        )
        return jsonify(result)

    @app.post("/api/speaking/analyze-audio")
    @require_firebase_auth
    def api_speaking_analyze_audio():
        if "audio" not in request.files:
            return jsonify({"error": "Audio file is required under 'audio' field."}), 400

        audio_file = request.files["audio"]
        if not audio_file.filename:
            return jsonify({"error": "Empty audio filename."}), 400

        prompt_text = request.form.get("prompt_text", "").strip() or None
        level = request.form.get("level", "Intermediate").strip()

        safe_name = secure_filename(audio_file.filename) or "recording.webm"
        suffix = os.path.splitext(safe_name)[1] or ".webm"
        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
                tmp_path = tmp.name
                audio_file.save(tmp_path)

            transcript = transcribe_audio(tmp_path)
            if not transcript:
                return (
                    jsonify(
                        {
                            "error": "No clear speech was detected in the recording. Please speak clearly and try again."
                        }
                    ),
                    400,
                )

            evaluation = evaluate_speaking(
                transcript=transcript, prompt_text=prompt_text, level=level
            )
            return jsonify(evaluation)
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass

    @app.post("/api/speaking/evaluate")
    @require_firebase_auth
    def api_speaking_evaluate():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        transcript = str(payload.get("transcript", "")).strip()
        prompt_text = payload.get("prompt_text")
        level = payload.get("level", "Intermediate")
        result = evaluate_speaking(
            transcript=transcript, prompt_text=prompt_text, level=level
        )
        return jsonify(result)

    @app.post("/api/speaking/tts")
    @require_firebase_auth
    def api_speaking_tts():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        text = str(payload.get("text", "")).strip()
        voice = str(payload.get("voice", "alloy")).strip()
        audio_bytes = synthesize_speech(text=text, voice=voice)
        return Response(audio_bytes, mimetype="audio/mpeg")

    @app.post("/api/grammar/correct")
    @require_firebase_auth
    def api_grammar_correct():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        text = str(payload.get("text", "")).strip()
        style = str(payload.get("style", "Everyday")).strip()
        result = correct_grammar(text=text, style=style)
        return jsonify(result)

    @app.post("/api/vocabulary/daily")
    @require_firebase_auth
    def api_vocabulary_daily():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        level = str(payload.get("level", "Intermediate")).strip()
        category = str(payload.get("category", "Daily Conversation")).strip()
        count = int(payload.get("count", 6))
        exclude_words = payload.get("exclude_words", [])
        if not isinstance(exclude_words, list):
            exclude_words = []
        words = generate_vocabulary(
            level=level,
            category=category,
            count=count,
            exclude_words=[str(w) for w in exclude_words],
        )
        return jsonify({"words": words, "level": level, "category": category})

    @app.post("/api/vocabulary/check-sentence")
    @require_firebase_auth
    def api_vocabulary_check_sentence():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        word = str(payload.get("word", "")).strip()
        meaning = str(payload.get("meaning", "")).strip()
        user_sentence = str(payload.get("sentence", "")).strip()
        if not word:
            return jsonify({"error": "word is required."}), 400
        result = check_vocabulary_sentence(
            word=word, meaning=meaning, user_sentence=user_sentence
        )
        return jsonify(result)

    @app.get("/api/topics/list")
    def api_topics_list():
        return jsonify({"topics": DAILY_TOPICS})

    @app.post("/api/topics/custom")
    @require_firebase_auth
    def api_topics_custom():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        interest = str(payload.get("interest", "")).strip()
        level = str(payload.get("level", "Intermediate")).strip()
        topic = generate_custom_topic(interest=interest, level=level)
        return jsonify({"topic": topic})

    @app.post("/api/topics/practice")
    @require_firebase_auth
    def api_topics_practice():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        topic_title = str(payload.get("topic_title", "")).strip()
        topic_description = str(payload.get("topic_description", "")).strip()
        history = payload.get("history", [])
        user_message = str(payload.get("message", "")).strip()
        level = str(payload.get("level", "Intermediate")).strip()
        if not topic_title:
            return jsonify({"error": "topic_title is required."}), 400
        result = topic_practice_turn(
            topic_title=topic_title,
            topic_description=topic_description,
            history=history if isinstance(history, list) else [],
            user_message=user_message,
            level=level,
        )
        return jsonify(result)

    @app.post("/api/progress/insights")
    @require_firebase_auth
    def api_progress_insights():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        stats = payload.get("stats", {})
        if not isinstance(stats, dict):
            return jsonify({"error": "stats object is required."}), 400
        result = generate_progress_insights(stats=stats)
        return jsonify(result)

    # Local Auth & SQLite Storage endpoints (used when Firebase .env is not configured)
    @app.post("/api/local-auth/register")
    def api_local_register():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        result = local_register_user(
            full_name=str(payload.get("fullName", "")),
            email=str(payload.get("email", "")),
            password=str(payload.get("password", "")),
        )
        return jsonify(result), 201

    @app.post("/api/local-auth/login")
    def api_local_login():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        result = local_login_user(
            email=str(payload.get("email", "")),
            password=str(payload.get("password", "")),
        )
        return jsonify(result)

    @app.post("/api/local-auth/reset-password")
    def api_local_reset_password():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        email = str(payload.get("email", ""))
        new_password = payload.get("newPassword")
        result = local_reset_password(
            email=email,
            new_password=str(new_password) if new_password is not None else None,
        )
        return jsonify(result)

    @app.get("/api/local-db/profile")
    @require_local_user
    def api_local_get_profile():
        profile = local_get_profile(g.local_uid)
        if not profile:
            return jsonify({"error": "Profile not found."}), 404
        return jsonify({"profile": profile})

    @app.put("/api/local-db/profile")
    @require_local_user
    def api_local_update_profile():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        profile = local_update_profile(g.local_uid, payload)
        return jsonify({"profile": profile})

    @app.post("/api/local-db/activity")
    @require_local_user
    def api_local_log_activity():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        profile = local_log_activity(
            g.local_uid,
            activity_type=str(payload.get("type", "chat")),
            title=str(payload.get("title", "Practice Session")),
            xp_earned=int(payload.get("xpEarned", 15)),
            score=payload.get("score"),
            minutes=int(payload.get("minutes", 2)),
            details=payload.get("details") or {},
        )
        return jsonify({"profile": profile})

    @app.get("/api/local-db/activities")
    @require_local_user
    def api_local_get_activities():
        limit_val = int(request.args.get("limit", "25"))
        items = local_get_activities(g.local_uid, max_items=limit_val)
        return jsonify({"activities": items})

    @app.get("/api/local-db/vocabulary")
    @require_local_user
    def api_local_get_vocabulary():
        words = local_get_words(g.local_uid)
        return jsonify({"words": words})

    @app.post("/api/local-db/vocabulary")
    @require_local_user
    def api_local_save_vocabulary():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        local_save_word(g.local_uid, payload)
        return jsonify({"saved": True})

    @app.delete("/api/local-db/vocabulary")
    @require_local_user
    def api_local_remove_vocabulary():
        payload: dict[str, Any] = request.get_json(silent=True) or {}
        local_remove_word(g.local_uid, str(payload.get("word", "")))
        return jsonify({"removed": True})

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=Config.FLASK_PORT, debug=Config.FLASK_DEBUG)
