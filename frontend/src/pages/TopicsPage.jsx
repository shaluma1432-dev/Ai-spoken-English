import React, { useEffect, useState } from "react";
import { Compass, Plus, Send, Sparkles, Volume2 } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { apiService } from "../services/apiService";
import { logLearningActivity } from "../services/firestoreService";
import { speakEnglishText } from "../utils/speech";

export default function TopicsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [customInterest, setCustomInterest] = useState("");
  const [creatingTopic, setCreatingTopic] = useState(false);

  const [history, setHistory] = useState([]);
  const [replyInput, setReplyInput] = useState("");
  const [suggestedPhrases, setSuggestedPhrases] = useState([]);
  const [quickFeedback, setQuickFeedback] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiService
      .getTopicsList()
      .then((res) => {
        const list = res.topics || [];
        setTopics(list);
        if (list.length > 0) selectTopic(list[0]);
      })
      .catch((err) => setError(err.message || "Failed to load daily topics."));
  }, []);

  const selectTopic = (topic) => {
    setSelectedTopic(topic);
    setHistory([
      {
        role: "assistant",
        content: topic.starter_question,
      },
    ]);
    setSuggestedPhrases(topic.key_phrases || []);
    setQuickFeedback("");
    setError("");
  };

  const handleCreateCustomTopic = async (e) => {
    e.preventDefault();
    if (!customInterest.trim() || creatingTopic) return;
    setCreatingTopic(true);
    setError("");
    try {
      const res = await apiService.createCustomTopic({
        interest: customInterest.trim(),
        level: profile?.level || "Intermediate",
      });
      const newTopic = {
        id: `custom-${Date.now()}`,
        ...res.topic,
      };
      setTopics((prev) => [newTopic, ...prev]);
      selectTopic(newTopic);
      setCustomInterest("");
    } catch (err) {
      setError(err.message || "Could not generate custom topic.");
    } finally {
      setCreatingTopic(false);
    }
  };

  const handleSendTurn = async (textOverride) => {
    const msg = (textOverride ?? replyInput).trim();
    if (!msg || !selectedTopic || sending) return;

    setSending(true);
    setError("");
    const nextHistory = [...history, { role: "user", content: msg }];
    setHistory(nextHistory);
    setReplyInput("");

    try {
      const res = await apiService.practiceTopicTurn({
        topicTitle: selectedTopic.title,
        topicDescription: selectedTopic.description,
        history,
        message: msg,
        level: profile?.level || "Intermediate",
      });
      setHistory((prev) => [...prev, { role: "assistant", content: res.reply }]);
      setQuickFeedback(res.quick_feedback || "");
      if (res.suggested_phrases?.length) {
        setSuggestedPhrases(res.suggested_phrases);
      }

      if (user) {
        logLearningActivity(user.uid, {
          type: "topic",
          title: `Daily Topic: ${selectedTopic.title}`,
          xpEarned: 20,
          minutes: 3,
        })
          .then(() => refreshProfile())
          .catch(() => {});
      }
    } catch (err) {
      setError(err.message || "Topic conversation request failed.");
    } finally {
      setSending(false);
    }
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Daily Topics</h1>
          <p className="page-subtitle">
            Practice real-world English discussions with guided phrases and AI follow-ups.
          </p>
        </div>

        <form
          onSubmit={handleCreateCustomTopic}
          style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
        >
          <input
            type="text"
            className="input"
            style={{ width: 250, padding: "9px 12px" }}
            placeholder="Generate AI topic (e.g., Cooking)..."
            value={customInterest}
            onChange={(e) => setCustomInterest(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={creatingTopic || !customInterest.trim()}
          >
            <Plus size={15} />
            {creatingTopic ? "Creating..." : "Create Topic"}
          </button>
        </form>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="topics-layout">
        {/* Topic List */}
        <div className="card" style={{ padding: 14 }}>
          <div
            style={{
              fontWeight: 700,
              fontSize: "0.9rem",
              marginBottom: 10,
              display: "flex",
              alignItems: "center",
              gap: 7,
            }}
          >
            <Compass size={16} color="var(--indigo-600)" /> Today&apos;s Topics
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {topics.map((t) => {
              const active = selectedTopic?.id === t.id || selectedTopic?.title === t.title;
              return (
                <button
                  key={t.id || t.title}
                  type="button"
                  onClick={() => selectTopic(t)}
                  style={{
                    textAlign: "left",
                    padding: 12,
                    borderRadius: 12,
                    border: active
                      ? "1.5px solid var(--indigo-600)"
                      : "1px solid var(--border-light)",
                    background: active ? "var(--bg-subtle)" : "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: "0.92rem", color: "var(--text-primary)" }}>
                    {t.title}
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                    <span className="badge">{t.category}</span>
                    <span className="badge badge-purple">{t.level}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Topic Practice Area */}
        <div className="card">
          {selectedTopic ? (
            <>
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                  <span className="badge">{selectedTopic.category}</span>
                  <span className="badge badge-purple">{selectedTopic.level}</span>
                </div>
                <h2 style={{ fontSize: "1.35rem" }}>{selectedTopic.title}</h2>
                <p style={{ color: "var(--text-secondary)", marginTop: 4 }}>
                  {selectedTopic.description}
                </p>
              </div>

              {selectedTopic.key_phrases?.length > 0 && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: "var(--bg-page)",
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      color: "var(--indigo-600)",
                      marginBottom: 6,
                    }}
                  >
                    USEFUL PHRASES TO TRY
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {selectedTopic.key_phrases.map((p) => (
                      <button
                        key={p}
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setReplyInput((prev) =>
                            prev ? `${prev} ${p}` : `I'd like to use "${p}": `
                          )
                        }
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  maxHeight: 340,
                  overflowY: "auto",
                  padding: 14,
                  background: "#f8faff",
                  borderRadius: 14,
                  border: "1px solid var(--border-light)",
                }}
              >
                {history.map((m, idx) => (
                  <div key={idx} className={`bubble-row ${m.role}`}>
                    <div className={`bubble ${m.role}`}>
                      <div>{m.content}</div>
                      {m.role === "assistant" && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ marginTop: 6, padding: "3px 8px", fontSize: "0.76rem" }}
                          onClick={() => speakEnglishText(m.content)}
                        >
                          <Volume2 size={13} /> Listen
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="bubble-row assistant">
                    <div className="bubble assistant" style={{ color: "var(--text-muted)" }}>
                      Preparing AI reply...
                    </div>
                  </div>
                )}
              </div>

              {quickFeedback && (
                <div className="coaching-tip-box" style={{ marginTop: 12 }}>
                  <Sparkles
                    size={13}
                    style={{ verticalAlign: "middle", marginRight: 6 }}
                  />
                  <strong>Quick Coaching:</strong> {quickFeedback}
                </div>
              )}

              {suggestedPhrases.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                  {suggestedPhrases.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ border: "1px solid var(--border-light)" }}
                      onClick={() => setReplyInput(phrase)}
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendTurn();
                }}
                style={{ display: "flex", gap: 10, marginTop: 14 }}
              >
                <input
                  type="text"
                  className="input"
                  placeholder="Share your thoughts on this topic in English..."
                  value={replyInput}
                  onChange={(e) => setReplyInput(e.target.value)}
                  disabled={sending}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={sending || !replyInput.trim()}
                >
                  <Send size={16} /> Reply
                </button>
              </form>
            </>
          ) : (
            <p>Select a topic on the left to start practicing.</p>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
