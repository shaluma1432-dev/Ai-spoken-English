import React, { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Sparkles } from "lucide-react";
import { apiService } from "../services/apiService";
import { isFirebaseConfigured } from "../firebase";

export default function SetupNotice() {
  const [health, setHealth] = useState(null);
  const [backendError, setBackendError] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [justConnected, setJustConnected] = useState(false);

  const loadHealth = () => {
    apiService
      .getHealth()
      .then((res) => {
        setHealth(res);
        setBackendError(false);
      })
      .catch(() => {
        setBackendError(true);
      });
  };

  useEffect(() => {
    loadHealth();
  }, []);

  const handleSaveKey = async (e) => {
    e.preventDefault();
    if (!apiKeyInput.trim() || saving) return;
    setSaving(true);
    setSaveError("");
    try {
      await apiService.saveOpenAIKey(apiKeyInput.trim());
      setApiKeyInput("");
      setJustConnected(true);
      loadHealth();
    } catch (err) {
      setSaveError(err.message || "Could not save OpenAI API key.");
    } finally {
      setSaving(false);
    }
  };

  if (justConnected) {
    return (
      <div className="alert alert-success" role="status">
        <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>OpenAI Connected!</strong> Real AI chat, speaking evaluation,
          grammar correction, vocabulary, and daily topics are now active.
        </div>
      </div>
    );
  }

  if (backendError) {
    return (
      <div className="alert alert-warning" role="status">
        <KeyRound size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          Flask backend is starting or unreachable on port 5000. Run{" "}
          <code>start_backend.bat</code> to connect AI features.
        </div>
      </div>
    );
  }

  if (!health || health.openai_configured) {
    return null;
  }

  return (
    <div
      className="card"
      style={{
        marginBottom: 20,
        background: "var(--gradient-soft)",
        border: "1px solid var(--border-strong)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div style={{ maxWidth: 520 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontWeight: 700,
              color: "var(--indigo-600)",
              marginBottom: 4,
            }}
          >
            <Sparkles size={17} /> Activate OpenAI AI Coach
          </div>
          <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
            Paste your OpenAI API key below to enable real AI conversations,
            speaking feedback, grammar correction, and vocabulary generation
            instantly.
          </p>
        </div>

        <form
          onSubmit={handleSaveKey}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
            flex: "1 1 320px",
            maxWidth: 460,
          }}
        >
          <input
            type="password"
            className="input"
            style={{ flex: 1, minWidth: 200, padding: "10px 12px" }}
            placeholder="sk-..."
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            aria-label="OpenAI API key"
          />
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={saving || !apiKeyInput.trim()}
          >
            <KeyRound size={15} />
            {saving ? "Connecting..." : "Connect Key"}
          </button>
        </form>
      </div>

      {saveError && (
        <div
          className="alert alert-error"
          style={{ marginTop: 12, marginBottom: 0 }}
        >
          {saveError}
        </div>
      )}
    </div>
  );
}

export function ServiceStatusBadges() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    apiService
      .getHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: "offline" }));
  }, []);

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      <span className="badge badge-success">
        <CheckCircle2 size={14} />
        {isFirebaseConfigured
          ? "Firebase Auth + Firestore: Connected"
          : "Auth & Storage: Local SQLite Active"}
      </span>
      <span
        className={`badge ${
          health?.openai_configured ? "badge-success" : "badge-purple"
        }`}
      >
        <CheckCircle2 size={14} />
        OpenAI API: {health?.openai_configured ? "Ready" : "Enter Key Above"}
      </span>
    </div>
  );
}
