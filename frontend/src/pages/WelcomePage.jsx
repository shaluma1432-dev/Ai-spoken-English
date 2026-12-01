import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Compass,
  MessageSquare,
  Mic,
  Sparkles,
  SpellCheck,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  {
    icon: MessageSquare,
    title: "AI Chat Practice",
    description:
      "Have natural, real-time English conversations with adaptive AI coaches and get gentle phrasing tips.",
  },
  {
    icon: Mic,
    title: "Speaking & Pronunciation Feedback",
    description:
      "Speak into your microphone to get Whisper transcription, fluency scores, and native-sounding rewrites.",
  },
  {
    icon: SpellCheck,
    title: "Instant Grammar Correction",
    description:
      "Spot tense, preposition, and sentence structure mistakes with clear explanations and tone alternatives.",
  },
  {
    icon: BookOpen,
    title: "Daily Vocabulary Builder",
    description:
      "Learn practical everyday words with IPA phonetics, audio playback, and AI sentence-practice grading.",
  },
  {
    icon: Compass,
    title: "Guided Daily Topics",
    description:
      "Practice interviews, travel, meetings, and custom topics tailored to your real-life English goals.",
  },
  {
    icon: TrendingUp,
    title: "Real Progress Tracking",
    description:
      "Sync streaks, XP, learned vocabulary, and skill scores to Firestore with AI-powered study plans.",
  },
];

export default function WelcomePage() {
  const { user } = useAuth();

  return (
    <div className="welcome-page">
      <section className="hero-section">
        <div className="hero-glow hero-glow-blue" />
        <div className="hero-glow hero-glow-purple" />

        <header className="welcome-nav" style={{ position: "relative", zIndex: 2 }}>
          <Link to="/" className="brand-mark" style={{ color: "#ffffff" }}>
            <span className="brand-icon">
              <Sparkles size={20} />
            </span>
            <span>AI Spoken English</span>
          </Link>

          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            {user ? (
              <Link to="/dashboard" className="btn btn-primary">
                Go to Dashboard <ArrowRight size={17} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn btn-ghost"
                  style={{ color: "#e2e8f0" }}
                >
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Get Started <ArrowRight size={17} />
                </Link>
              </>
            )}
          </div>
        </header>

        <div className="hero-inner">
          <div>
            <span
              className="badge"
              style={{
                background: "rgba(99, 102, 241, 0.25)",
                color: "#e0e7ff",
                border: "1px solid rgba(165, 180, 252, 0.35)",
              }}
            >
              <Sparkles size={14} /> Powered by OpenAI + Firebase
            </span>

            <h1 className="hero-title">
              Speak English with{" "}
              <span className="gradient-text">Real Confidence</span> Every Day
            </h1>

            <p className="hero-subtitle">
              Your interactive AI speaking partner, grammar editor, and daily
              vocabulary studio. Practice conversations aloud, get instant AI
              coaching, and track measurable fluency growth.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
              <Link
                to={user ? "/dashboard" : "/register"}
                className="btn btn-primary"
                style={{ padding: "14px 26px", fontSize: "1rem" }}
              >
                Get Started <ArrowRight size={18} />
              </Link>
              <Link
                to={user ? "/chat" : "/login"}
                className="btn btn-secondary"
                style={{
                  background: "rgba(255,255,255,0.1)",
                  color: "#ffffff",
                  borderColor: "rgba(255,255,255,0.24)",
                  padding: "14px 24px",
                }}
              >
                {user ? "Open AI Tutor" : "I Already Have an Account"}
              </Link>
            </div>
          </div>

          <div className="hero-preview-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                Live AI Speaking Coach
              </span>
              <span
                className="badge"
                style={{
                  background: "rgba(16, 185, 129, 0.2)",
                  color: "#6ee7b7",
                }}
              >
                Fluency 92%
              </span>
            </div>

            <div
              style={{
                background: "rgba(15, 23, 42, 0.45)",
                borderRadius: 14,
                padding: 14,
                marginBottom: 12,
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "#93c5fd",
                  fontWeight: 600,
                  marginBottom: 4,
                }}
              >
                YOU SPOKE
              </div>
              <p style={{ fontSize: "0.92rem", color: "#f8fafc" }}>
                “Yesterday I go to the client meeting and explain our new
                roadmap.”
              </p>
            </div>

            <div
              style={{
                background: "rgba(99, 102, 241, 0.22)",
                borderRadius: 14,
                padding: 14,
                border: "1px solid rgba(165, 180, 252, 0.28)",
              }}
            >
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "#d8b4fe",
                  fontWeight: 600,
                  marginBottom: 4,
                }}
              >
                AI NATURAL UPGRADE
              </div>
              <p style={{ fontSize: "0.92rem", color: "#ffffff" }}>
                “Yesterday I <strong>went</strong> to the client meeting and{" "}
                <strong>walked them through</strong> our new roadmap.”
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 10,
                marginTop: 16,
              }}
            >
              {[
                { label: "Grammar", val: "88%" },
                { label: "Clarity", val: "94%" },
                { label: "Vocab", val: "90%" },
              ].map((m) => (
                <div
                  key={m.label}
                  style={{
                    textAlign: "center",
                    padding: "10px 8px",
                    borderRadius: 12,
                    background: "rgba(255,255,255,0.06)",
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: "1.05rem" }}>
                    {m.val}
                  </div>
                  <div style={{ fontSize: "0.74rem", color: "#cbd5e1" }}>
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div style={{ textAlign: "center", maxWidth: 660, margin: "0 auto" }}>
          <span className="badge badge-purple">Complete Learning Studio</span>
          <h2 style={{ fontSize: "2rem", marginTop: 12 }}>
            Everything You Need to Master Spoken English
          </h2>
          <p style={{ color: "var(--text-secondary)", marginTop: 10 }}>
            Designed for daily practice—from real-time AI conversations to
            microphone pronunciation checks and personalized progress analytics.
          </p>
        </div>

        <div className="features-grid">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="card">
                <div className="feature-icon-box">
                  <Icon size={22} />
                </div>
                <h3 style={{ fontSize: "1.1rem", marginBottom: 8 }}>
                  {f.title}
                </h3>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                  {f.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
