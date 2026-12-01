import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Send, Sparkles, Volume2 } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { apiService } from "../services/apiService";
import { logLearningActivity } from "../services/firestoreService";
import { speakEnglishText } from "../utils/speech";

const PERSONAS = [
  "Friendly English Coach",
  "Job Interviewer",
  "Travel & Airport Guide",
  "Business Communication Mentor",
];

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

const INITIAL_SUGGESTIONS = [
  "Hi! I want to practice everyday English conversation.",
  "Can we roleplay a job interview question?",
  "Tell me about your day and ask me a question!",
];

export default function ChatPracticePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [level, setLevel] = useState(profile?.level || "Intermediate");
  const [persona, setPersona] = useState(PERSONAS[0]);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm your AI Spoken English partner. What would you like to talk about today? Feel free to write naturally—I'll reply and share gentle phrasing tips whenever helpful.",
      coaching_tip: null,
      better_phrasing: null,
    },
  ]);
  const [suggestedReplies, setSuggestedReplies] = useState(INITIAL_SUGGESTIONS);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    setError("");
    const userMsg = { role: "user", content: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const apiPayload = nextMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await apiService.sendChatTurn({
        messages: apiPayload,
        level,
        persona,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.reply,
          coaching_tip: res.coaching_tip,
          better_phrasing: res.better_phrasing,
        },
      ]);
      if (Array.isArray(res.suggested_replies) && res.suggested_replies.length) {
        setSuggestedReplies(res.suggested_replies);
      }

      if (user) {
        logLearningActivity(user.uid, {
          type: "chat",
          title: `AI Chat Practice (${persona})`,
          xpEarned: 15,
          minutes: 2,
        })
          .then(() => refreshProfile())
          .catch(() => {});
      }
    } catch (err) {
      setError(err.message || "Failed to connect to AI tutor.");
    } finally {
      setLoading(false);
    }
  };

  const resetChat = () => {
    setError("");
    setMessages([
      {
        role: "assistant",
        content: `Fresh session started as your ${persona} (${level}). Say hello or pick a prompt below!`,
        coaching_tip: null,
        better_phrasing: null,
      },
    ]);
    setSuggestedReplies(INITIAL_SUGGESTIONS);
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Chat Practice</h1>
          <p className="page-subtitle">
            Real-time English conversation powered by OpenAI with instant phrasing tips.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <select
            className="select"
            style={{ width: "auto" }}
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label="English level"
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                Level: {l}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: "auto" }}
            value={persona}
            onChange={(e) => setPersona(e.target.value)}
            aria-label="AI persona"
          >
            {PERSONAS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <button className="btn btn-secondary btn-sm" onClick={resetChat}>
            <RotateCcw size={15} /> New Chat
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card chat-window">
        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`bubble-row ${msg.role}`}>
              <div className={`bubble ${msg.role}`}>
                <div>{msg.content}</div>
                {msg.role === "assistant" && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ marginTop: 8, padding: "4px 8px", fontSize: "0.78rem" }}
                    onClick={() => speakEnglishText(msg.content)}
                  >
                    <Volume2 size={14} /> Listen
                  </button>
                )}
              </div>

              {msg.role === "assistant" &&
                (msg.coaching_tip || msg.better_phrasing) && (
                  <div className="coaching-tip-box">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontWeight: 700,
                        marginBottom: 4,
                      }}
                    >
                      <Sparkles size={14} /> Coach Tip
                    </div>
                    {msg.coaching_tip && <div>{msg.coaching_tip}</div>}
                    {msg.better_phrasing && (
                      <div style={{ marginTop: 4 }}>
                        <strong>More natural:</strong> “{msg.better_phrasing}”
                      </div>
                    )}
                  </div>
                )}
            </div>
          ))}

          {loading && (
            <div className="bubble-row assistant">
              <div className="bubble assistant" style={{ color: "var(--text-muted)" }}>
                AI tutor is thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {suggestedReplies.length > 0 && (
          <div
            style={{
              padding: "10px 18px",
              borderTop: "1px solid var(--border-light)",
              background: "#ffffff",
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            {suggestedReplies.map((s) => (
              <button
                key={s}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => sendMessage(s)}
                disabled={loading}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          className="chat-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <input
            type="text"
            className="input"
            placeholder="Type your English message here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !input.trim()}
          >
            <Send size={17} /> Send
          </button>
        </form>
      </div>
    </AppLayout>
  );
}
