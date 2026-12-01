"""Real OpenAI API service for Spoken English learning features."""

from __future__ import annotations

import json
import os
from typing import Any

from openai import OpenAI

from config import Config


class OpenAINotConfiguredError(RuntimeError):
    """Raised when OPENAI_API_KEY is missing or placeholder."""


class OpenAIServiceError(RuntimeError):
    """Raised when an OpenAI API request fails or returns invalid data."""


def _get_client() -> OpenAI:
    api_key = Config.get_openai_api_key()
    if not api_key or api_key == "your_openai_api_key_here":
        raise OpenAINotConfiguredError(
            "OpenAI API key is not configured yet. Connect your OpenAI API key in the setup bar or backend/.env."
        )
    return OpenAI(api_key=api_key)


def _chat_json(
    system_prompt: str,
    messages: list[dict[str, str]],
    temperature: float = 0.7,
    max_tokens: int = 900,
) -> dict[str, Any]:
    client = _get_client()
    try:
        response = client.chat.completions.create(
            model=Config.OPENAI_MODEL,
            messages=[{"role": "system", "content": system_prompt}, *messages],
            temperature=temperature,
            max_tokens=max_tokens,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content or "{}"
        return json.loads(content)
    except OpenAINotConfiguredError:
        raise
    except Exception as exc:
        raise OpenAIServiceError(f"OpenAI request failed: {exc}") from exc


def chat_practice(
    messages: list[dict[str, str]],
    level: str = "Intermediate",
    persona: str = "Friendly English Coach",
    topic: str | None = None,
) -> dict[str, Any]:
    """Generate a conversational AI reply with gentle coaching and follow-up suggestions."""
    topic_clause = f"Focus conversation naturally around the topic: '{topic}'." if topic else ""
    system_prompt = (
        f"You are {persona}, an encouraging, expert Spoken English tutor. "
        f"The learner's target level is {level}. {topic_clause}\n"
        "Respond naturally like a real spoken conversation (concise, warm, 2-4 sentences, end with a question to keep them talking).\n"
        "Also examine ONLY the learner's latest message for any grammar or phrasing improvements.\n"
        "Return strict JSON with keys:\n"
        "- reply (string): your natural conversational response.\n"
        "- coaching_tip (string or null): a brief, friendly tip if the learner made a mistake, else null.\n"
        "- better_phrasing (string or null): a more natural way to say their last sentence if helpful, else null.\n"
        "- suggested_replies (array of 3 short strings): natural responses the learner could try next."
    )

    clean_messages = [
        {
            "role": "assistant" if m.get("role") == "assistant" else "user",
            "content": str(m.get("content", "")).strip(),
        }
        for m in messages[-14:]
        if str(m.get("content", "")).strip()
    ]
    if not clean_messages:
        raise ValueError("At least one non-empty message is required.")

    data = _chat_json(system_prompt, clean_messages, temperature=0.75, max_tokens=700)
    return {
        "reply": data.get("reply", ""),
        "coaching_tip": data.get("coaching_tip"),
        "better_phrasing": data.get("better_phrasing"),
        "suggested_replies": data.get("suggested_replies", [])[:3],
    }


def transcribe_audio(file_path: str) -> str:
    """Transcribe spoken English audio using OpenAI Whisper."""
    client = _get_client()
    try:
        with open(file_path, "rb") as audio_file:
            transcript = client.audio.transcriptions.create(
                model=Config.OPENAI_WHISPER_MODEL,
                file=audio_file,
                language="en",
            )
        text = getattr(transcript, "text", "") or ""
        return text.strip()
    except OpenAINotConfiguredError:
        raise
    except Exception as exc:
        raise OpenAIServiceError(f"Audio transcription failed: {exc}") from exc


def evaluate_speaking(
    transcript: str,
    prompt_text: str | None = None,
    level: str = "Intermediate",
) -> dict[str, Any]:
    """Evaluate a learner's spoken transcript for fluency, grammar, clarity, and natural phrasing."""
    if not transcript.strip():
        raise ValueError("Spoken transcript cannot be empty.")

    prompt_context = (
        f"Speaking prompt given to learner: '{prompt_text}'\n"
        if prompt_text
        else ""
    )
    system_prompt = (
        f"You are an expert Spoken English pronunciation, fluency, and communication coach for a {level} learner.\n"
        f"{prompt_context}"
        "Evaluate the learner's spoken transcript carefully and constructively.\n"
        "Return strict JSON with keys:\n"
        "- fluency_score (integer 0-100)\n"
        "- grammar_score (integer 0-100)\n"
        "- vocabulary_score (integer 0-100)\n"
        "- clarity_score (integer 0-100)\n"
        "- overall_score (integer 0-100)\n"
        "- corrected_version (string): grammatically accurate version preserving the speaker's meaning\n"
        "- native_version (string): natural, fluent way a native speaker would say this\n"
        "- strengths (array of 2-3 short strings)\n"
        "- improvements (array of 2-3 actionable speaking/grammar tips)\n"
        "- ai_follow_up (string): an encouraging spoken coach reply with one follow-up prompt"
    )
    data = _chat_json(
        system_prompt,
        [{"role": "user", "content": f"Learner said: {transcript}"}],
        temperature=0.5,
        max_tokens=800,
    )
    return {
        "transcript": transcript,
        "fluency_score": int(data.get("fluency_score", 75)),
        "grammar_score": int(data.get("grammar_score", 75)),
        "vocabulary_score": int(data.get("vocabulary_score", 75)),
        "clarity_score": int(data.get("clarity_score", 75)),
        "overall_score": int(data.get("overall_score", 75)),
        "corrected_version": data.get("corrected_version", transcript),
        "native_version": data.get("native_version", transcript),
        "strengths": data.get("strengths", []),
        "improvements": data.get("improvements", []),
        "ai_follow_up": data.get("ai_follow_up", ""),
    }


def synthesize_speech(text: str, voice: str = "alloy") -> bytes:
    """Convert English text to natural speech MP3 bytes using OpenAI TTS."""
    if not text.strip():
        raise ValueError("Text for speech synthesis cannot be empty.")
    allowed_voices = {"alloy", "echo", "fable", "onyx", "nova", "shimmer"}
    selected_voice = voice if voice in allowed_voices else "alloy"
    client = _get_client()
    try:
        speech = client.audio.speech.create(
            model=Config.OPENAI_TTS_MODEL,
            voice=selected_voice,
            input=text[:1500],
        )
        return speech.content
    except OpenAINotConfiguredError:
        raise
    except Exception as exc:
        raise OpenAIServiceError(f"Speech synthesis failed: {exc}") from exc


def correct_grammar(text: str, style: str = "Everyday") -> dict[str, Any]:
    """Analyze and correct English grammar with detailed explanations and style alternatives."""
    if not text.strip():
        raise ValueError("Text to check cannot be empty.")

    system_prompt = (
        f"You are an expert English grammar editor and tutor. Desired tone/style: {style}.\n"
        "Check the user's English text for grammar, tense, articles, prepositions, punctuation, and word choice.\n"
        "Return strict JSON with keys:\n"
        "- corrected_text (string): the fully corrected sentence/paragraph\n"
        "- is_perfect (boolean): true if there were no grammar/spelling issues\n"
        "- grammar_score (integer 0-100)\n"
        "- summary (string): 1-2 sentence overview of the corrections or praise if perfect\n"
        "- mistakes (array of objects, empty if perfect): each object has keys "
        "'original', 'correction', 'category', 'explanation'\n"
        "- alternatives (object with keys 'casual', 'professional', 'native'): natural rewrites in each style"
    )
    data = _chat_json(
        system_prompt,
        [{"role": "user", "content": text}],
        temperature=0.3,
        max_tokens=900,
    )
    return {
        "original_text": text,
        "corrected_text": data.get("corrected_text", text),
        "is_perfect": bool(data.get("is_perfect", False)),
        "grammar_score": int(data.get("grammar_score", 80)),
        "summary": data.get("summary", ""),
        "mistakes": data.get("mistakes", []),
        "alternatives": data.get("alternatives", {}),
    }


def generate_vocabulary(
    level: str = "Intermediate",
    category: str = "Daily Conversation",
    count: int = 6,
    exclude_words: list[str] | None = None,
) -> list[dict[str, Any]]:
    """Generate fresh, practical daily English vocabulary words using OpenAI."""
    clamped_count = max(1, min(int(count), 10))
    excluded = ", ".join(exclude_words[:30]) if exclude_words else "none"
    system_prompt = (
        f"You are an English vocabulary coach. Generate {clamped_count} practical, high-value English words "
        f"for a {level} learner in the category '{category}'. Avoid these already-seen words: {excluded}.\n"
        "Return strict JSON with key 'words' containing an array of objects, each with:\n"
        "- word (string)\n"
        "- phonetic (string, IPA e.g. /ˈfjuː.tʃər/)\n"
        "- part_of_speech (string: noun, verb, adjective, adverb, idiom, phrasal verb)\n"
        "- meaning (string: clear definition)\n"
        "- simple_explanation (string: everyday explanation)\n"
        "- example_sentence (string: natural spoken sentence)\n"
        "- speaking_prompt (string: a quick question prompting the learner to use this word)\n"
        "- synonyms (array of 2-3 strings)\n"
        "- difficulty (string: Beginner, Intermediate, or Advanced)"
    )
    data = _chat_json(
        system_prompt,
        [{"role": "user", "content": f"Generate {clamped_count} words for {category} ({level})."}],
        temperature=0.8,
        max_tokens=1400,
    )
    words = data.get("words", [])
    return words if isinstance(words, list) else []


def check_vocabulary_sentence(
    word: str, meaning: str, user_sentence: str
) -> dict[str, Any]:
    """Evaluate a learner's practice sentence using a target vocabulary word."""
    if not user_sentence.strip():
        raise ValueError("Practice sentence cannot be empty.")

    system_prompt = (
        "You are an encouraging English vocabulary coach. Evaluate how well the learner used the target word.\n"
        "Return strict JSON with keys:\n"
        "- is_correct_usage (boolean)\n"
        "- score (integer 0-100)\n"
        "- feedback (string): encouraging, clear feedback on usage and grammar\n"
        "- improved_sentence (string): a polished natural sentence"
    )
    data = _chat_json(
        system_prompt,
        [
            {
                "role": "user",
                "content": f"Target word: '{word}' (Meaning: {meaning})\nLearner's sentence: {user_sentence}",
            }
        ],
        temperature=0.4,
        max_tokens=450,
    )
    return {
        "is_correct_usage": bool(data.get("is_correct_usage", True)),
        "score": int(data.get("score", 80)),
        "feedback": data.get("feedback", ""),
        "improved_sentence": data.get("improved_sentence", user_sentence),
    }


def generate_custom_topic(interest: str, level: str = "Intermediate") -> dict[str, Any]:
    """Generate a personalized daily speaking topic with starter questions and key phrases."""
    if not interest.strip():
        raise ValueError("Topic interest cannot be empty.")

    system_prompt = (
        f"Create an engaging Spoken English daily conversation topic about '{interest}' for a {level} learner.\n"
        "Return strict JSON with keys:\n"
        "- title (string)\n"
        "- category (string)\n"
        "- level (string)\n"
        "- description (string, 1-2 sentences)\n"
        "- starter_question (string: opening question to start talking)\n"
        "- key_phrases (array of 4 useful spoken phrases/idioms)\n"
        "- discussion_questions (array of 3 follow-up questions)"
    )
    return _chat_json(
        system_prompt,
        [{"role": "user", "content": f"Create a conversation topic around: {interest}"}],
        temperature=0.75,
        max_tokens=700,
    )


def topic_practice_turn(
    topic_title: str,
    topic_description: str,
    history: list[dict[str, str]],
    user_message: str,
    level: str = "Intermediate",
) -> dict[str, Any]:
    """Run one turn of guided Daily Topics conversation with AI feedback."""
    if not user_message.strip():
        raise ValueError("Message cannot be empty.")

    system_prompt = (
        f"You are guiding a {level} English learner through the daily conversation topic '{topic_title}' ({topic_description}).\n"
        "Respond naturally to what the learner said, keep the topic moving with a thoughtful follow-up question, "
        "and provide brief constructive coaching.\n"
        "Return strict JSON with keys:\n"
        "- reply (string): conversational response + next question\n"
        "- quick_feedback (string): concise positive note + any small grammar/expression tip\n"
        "- suggested_phrases (array of 3 helpful English phrases for the learner's next reply)"
    )
    clean_history = [
        {
            "role": "assistant" if m.get("role") == "assistant" else "user",
            "content": str(m.get("content", "")).strip(),
        }
        for m in history[-10:]
        if str(m.get("content", "")).strip()
    ]
    clean_history.append({"role": "user", "content": user_message.strip()})
    data = _chat_json(system_prompt, clean_history, temperature=0.75, max_tokens=700)
    return {
        "reply": data.get("reply", ""),
        "quick_feedback": data.get("quick_feedback", ""),
        "suggested_phrases": data.get("suggested_phrases", [])[:3],
    }


def generate_progress_insights(stats: dict[str, Any]) -> dict[str, Any]:
    """Generate personalized AI study recommendations from the user's real progress metrics."""
    system_prompt = (
        "You are an AI Spoken English study advisor. Analyze the learner's activity stats and provide motivating, "
        "practical next steps.\n"
        "Return strict JSON with keys:\n"
        "- readiness_summary (string: 2 sentences summarizing current momentum)\n"
        "- strongest_skill (string)\n"
        "- focus_area (string)\n"
        "- action_plan (array of 3 concise, specific daily practice actions)"
    )
    data = _chat_json(
        system_prompt,
        [{"role": "user", "content": f"Learner progress metrics: {json.dumps(stats)}"}],
        temperature=0.6,
        max_tokens=550,
    )
    return {
        "readiness_summary": data.get("readiness_summary", ""),
        "strongest_skill": data.get("strongest_skill", "Conversation"),
        "focus_area": data.get("focus_area", "Speaking Fluency"),
        "action_plan": data.get("action_plan", []),
    }
