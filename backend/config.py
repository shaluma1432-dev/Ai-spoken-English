"""Application configuration loaded from environment variables."""

import os
from dotenv import load_dotenv

ENV_PATH = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(dotenv_path=ENV_PATH)


class Config:
    """Central configuration for the Spoken English Flask backend."""

    ENV_PATH = ENV_PATH
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
    OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
    OPENAI_WHISPER_MODEL = (
        os.getenv("OPENAI_WHISPER_MODEL", "whisper-1").strip() or "whisper-1"
    )
    OPENAI_TTS_MODEL = os.getenv("OPENAI_TTS_MODEL", "tts-1").strip() or "tts-1"

    FLASK_PORT = int(os.getenv("FLASK_PORT", "5000"))
    FLASK_DEBUG = os.getenv("FLASK_DEBUG", "true").lower() in ("1", "true", "yes")
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost,https://localhost,capacitor://localhost,http://10.0.2.2:5173",
        ).split(",")
        if origin.strip()
    ]

    FIREBASE_SERVICE_ACCOUNT_PATH = os.getenv(
        "FIREBASE_SERVICE_ACCOUNT_PATH", ""
    ).strip()
    FIREBASE_PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "").strip()

    @classmethod
    def get_openai_api_key(cls) -> str:
        """Read latest OpenAI key from environment or .env file."""
        load_dotenv(dotenv_path=cls.ENV_PATH, override=True)
        return os.getenv("OPENAI_API_KEY", cls.OPENAI_API_KEY).strip()

    @classmethod
    def is_openai_configured(cls) -> bool:
        """Return True when a real OpenAI API key appears configured."""
        key = cls.get_openai_api_key()
        return bool(key and key != "your_openai_api_key_here")

    @classmethod
    def save_openai_api_key(cls, api_key: str) -> None:
        """Persist OpenAI API key to backend/.env and update active process env."""
        clean_key = api_key.strip()
        if not clean_key or clean_key == "your_openai_api_key_here":
            raise ValueError("Please provide a valid OpenAI API key.")

        lines: list[str] = []
        replaced = False
        if os.path.exists(cls.ENV_PATH):
            with open(cls.ENV_PATH, "r", encoding="utf-8") as f:
                for line in f:
                    if line.strip().startswith("OPENAI_API_KEY="):
                        lines.append(f"OPENAI_API_KEY={clean_key}\n")
                        replaced = True
                    else:
                        lines.append(line)
        if not replaced:
            lines.insert(0, f"OPENAI_API_KEY={clean_key}\n")

        with open(cls.ENV_PATH, "w", encoding="utf-8") as f:
            f.writelines(lines)

        os.environ["OPENAI_API_KEY"] = clean_key
        cls.OPENAI_API_KEY = clean_key
