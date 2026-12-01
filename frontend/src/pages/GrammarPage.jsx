import React, { useState } from "react";
import { Check, Copy, Sparkles, SpellCheck, Volume2 } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { apiService } from "../services/apiService";
import { logLearningActivity } from "../services/firestoreService";
import { speakEnglishText } from "../utils/speech";

const SAMPLE_SENTENCES = [
  "Yesterday I go to the office and meet with my manager for discussing about project.",
  "She don't knows where did her colleague went this morning.",
  "I am very exciting to learning how to speak English more fluent.",
];

const STYLES = ["Everyday", "Professional / Business", "Casual", "Academic"];

export default function GrammarPage() {
  const { user, refreshProfile } = useAuth();
  const [text, setText] = useState("");
  const [style, setStyle] = useState("Everyday");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCheck = async (e) => {
    e.preventDefault();
    if (!text.trim() || loading) return;

    setLoading(true);
    setError("");
    setCopied(false);

    try {
      const res = await apiService.correctGrammar({ text: text.trim(), style });
      setResult(res);
      if (user) {
        logLearningActivity(user.uid, {
          type: "grammar",
          title: `Grammar Check (${style})`,
          xpEarned: 20,
          score: res.grammar_score,
          minutes: 2,
          details: { mistakesCount: res.mistakes?.length || 0 },
        })
          .then(() => refreshProfile())
          .catch(() => {});
      }
    } catch (err) {
      setError(err.message || "Grammar check failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.corrected_text) return;
    try {
      await navigator.clipboard.writeText(result.corrected_text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Grammar Correction</h1>
          <p className="page-subtitle">
            Detect and fix English grammar mistakes with clear rules and natural tone rewrites.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <form onSubmit={handleCheck}>
            <div className="field-group">
              <label className="field-label" htmlFor="grammar-style">
                Target Tone / Style
              </label>
              <select
                id="grammar-style"
                className="select"
                value={style}
                onChange={(e) => setStyle(e.target.value)}
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="grammar-input">
                Enter Your English Sentence or Paragraph
              </label>
              <textarea
                id="grammar-input"
                className="textarea"
                rows={6}
                placeholder="Type or paste your English text here to check grammar..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || !text.trim()}
              >
                <SpellCheck size={17} />
                {loading ? "Analyzing Grammar..." : "Check & Correct Grammar"}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setText("");
                  setResult(null);
                  setError("");
                }}
              >
                Clear
              </button>
            </div>
          </form>

          <div style={{ marginTop: 22 }}>
            <div
              style={{
                fontSize: "0.84rem",
                fontWeight: 700,
                color: "var(--text-muted)",
                marginBottom: 8,
              }}
            >
              TRY AN EXAMPLE SENTENCE
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {SAMPLE_SENTENCES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ justifyContent: "flex-start", textAlign: "left" }}
                  onClick={() => setText(sample)}
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: "1.2rem", marginBottom: 14 }}>
            AI Grammar Analysis
          </h2>

          {!result ? (
            <div
              style={{
                padding: "36px 20px",
                textAlign: "center",
                color: "var(--text-secondary)",
                background: "var(--bg-page)",
                borderRadius: 16,
              }}
            >
              Submit any English sentence on the left. OpenAI will highlight each
              grammar error, explain why it happened, and give you Casual,
              Professional, and Native alternatives.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: 16,
                  borderRadius: 16,
                  background: "var(--gradient-soft)",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      color: "var(--indigo-600)",
                    }}
                  >
                    GRAMMAR SCORE
                  </div>
                  <div style={{ fontSize: "1.9rem", fontWeight: 800 }}>
                    {result.grammar_score}/100
                  </div>
                </div>
                <span
                  className={`badge ${
                    result.is_perfect ? "badge-success" : "badge-purple"
                  }`}
                >
                  {result.is_perfect
                    ? "Grammar Perfect!"
                    : `${result.mistakes?.length || 0} Fix(es) Suggested`}
                </span>
              </div>

              <div
                style={{
                  padding: 16,
                  borderRadius: 14,
                  background: "#f8faff",
                  border: "1px solid var(--border-strong)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      color: "var(--indigo-600)",
                    }}
                  >
                    CORRECTED TEXT
                  </span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => speakEnglishText(result.corrected_text)}
                    >
                      <Volume2 size={14} /> Listen
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleCopy}
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: "1.02rem", fontWeight: 600 }}>
                  {result.corrected_text}
                </p>
                {result.summary && (
                  <p
                    style={{
                      marginTop: 8,
                      fontSize: "0.88rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {result.summary}
                  </p>
                )}
              </div>

              {result.mistakes?.length > 0 && (
                <div>
                  <strong style={{ fontSize: "0.92rem" }}>
                    Detailed Corrections
                  </strong>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      marginTop: 8,
                    }}
                  >
                    {result.mistakes.map((m, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          background: "var(--bg-page)",
                          border: "1px solid var(--border-light)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 8,
                            marginBottom: 4,
                          }}
                        >
                          <span className="badge">{m.category || "Grammar"}</span>
                        </div>
                        <div style={{ fontSize: "0.92rem" }}>
                          <span
                            style={{
                              textDecoration: "line-through",
                              color: "#dc2626",
                              marginRight: 8,
                            }}
                          >
                            {m.original}
                          </span>
                          →{" "}
                          <strong style={{ color: "#059669", marginLeft: 4 }}>
                            {m.correction}
                          </strong>
                        </div>
                        <p
                          style={{
                            fontSize: "0.84rem",
                            color: "var(--text-secondary)",
                            marginTop: 4,
                          }}
                        >
                          {m.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.alternatives && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      fontWeight: 700,
                      fontSize: "0.92rem",
                      marginBottom: 8,
                    }}
                  >
                    <Sparkles size={15} color="var(--purple-600)" /> Natural Style
                    Variations
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {["casual", "professional", "native"].map((key) =>
                      result.alternatives[key] ? (
                        <div
                          key={key}
                          style={{
                            padding: "10px 12px",
                            borderRadius: 12,
                            background: "var(--bg-page)",
                          }}
                        >
                          <span
                            style={{
                              textTransform: "uppercase",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              color: "var(--indigo-600)",
                            }}
                          >
                            {key}
                          </span>
                          <div style={{ fontSize: "0.9rem", marginTop: 2 }}>
                            {result.alternatives[key]}
                          </div>
                        </div>
                      ) : null
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
