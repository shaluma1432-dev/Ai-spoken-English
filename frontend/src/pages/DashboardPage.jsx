import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Flame,
  MessageSquare,
  Mic,
  SpellCheck,
  TrendingUp,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { ServiceStatusBadges } from "../components/SetupNotice";
import { useAuth } from "../context/AuthContext";
import { getRecentActivities } from "../services/firestoreService";

const QUICK_MODULES = [
  {
    to: "/chat",
    title: "AI Chat Practice",
    desc: "Talk with an adaptive English partner and get gentle phrasing upgrades.",
    icon: MessageSquare,
    accent: "linear-gradient(135deg, #2563eb, #4f46e5)",
  },
  {
    to: "/speaking",
    title: "Speaking Practice",
    desc: "Record your voice via microphone for OpenAI Whisper + fluency scoring.",
    icon: Mic,
    accent: "linear-gradient(135deg, #4f46e5, #7c3aed)",
  },
  {
    to: "/grammar",
    title: "Grammar Correction",
    desc: "Fix mistakes instantly and compare casual, business, and native tones.",
    icon: SpellCheck,
    accent: "linear-gradient(135deg, #3b82f6, #6366f1)",
  },
  {
    to: "/vocabulary",
    title: "Vocabulary Learning",
    desc: "Learn daily high-impact words, listen to audio, and practice sentences.",
    icon: BookOpen,
    accent: "linear-gradient(135deg, #6366f1, #8b5cf6)",
  },
  {
    to: "/topics",
    title: "Daily Topics",
    desc: "Discuss curated real-world topics or generate your own AI topic.",
    icon: Compass,
    accent: "linear-gradient(135deg, #2563eb, #7c3aed)",
  },
  {
    to: "/progress",
    title: "My Progress",
    desc: "Inspect skill growth, 7-day consistency, and get an AI study plan.",
    icon: TrendingUp,
    accent: "linear-gradient(135deg, #4338ca, #6d28d9)",
  },
];

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [recentActivities, setRecentActivities] = useState([]);

  const name =
    profile?.fullName || user?.displayName || user?.email?.split("@")[0] || "Learner";
  const stats = profile?.stats || {};
  const dailyGoalMinutes = profile?.dailyGoalMinutes || 15;
  const todayKey = new Date().toISOString().slice(0, 10);
  const todaySessions = profile?.weeklyActivity?.[todayKey]?.sessions || 0;
  const dailyPercent = Math.min(100, Math.round((todaySessions / 3) * 100));

  useEffect(() => {
    if (!user) return;
    getRecentActivities(user.uid, 6)
      .then(setRecentActivities)
      .catch(() => {});
  }, [user]);

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {name}!</h1>
          <p className="page-subtitle">
            Ready to boost your spoken English confidence today?
          </p>
        </div>
        <ServiceStatusBadges />
      </div>

      {/* Hero Progress Banner */}
      <div
        className="card-gradient hero-banner-grid"
        style={{ marginBottom: 24 }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <span
              className="badge"
              style={{
                background: "rgba(255,255,255,0.18)",
                color: "#ffffff",
              }}
            >
              <Flame size={14} /> {profile?.streak || 1}-Day Streak
            </span>
            <span
              className="badge"
              style={{
                background: "rgba(255,255,255,0.18)",
                color: "#ffffff",
              }}
            >
              <Award size={14} /> {profile?.xp || 0} XP • {profile?.level || "Intermediate"}
            </span>
          </div>
          <h2 style={{ fontSize: "1.45rem", marginBottom: 8 }}>
            Your Daily Speaking Momentum
          </h2>
          <p style={{ color: "rgba(255,255,255,0.88)", fontSize: "0.94rem" }}>
            Daily target: {dailyGoalMinutes} minutes • Completed {todaySessions} practice{" "}
            {todaySessions === 1 ? "session" : "sessions"} today.
          </p>
          <div style={{ marginTop: 14 }}>
            <div
              className="progress-track"
              style={{ background: "rgba(255,255,255,0.22)", height: 11 }}
            >
              <div
                className="progress-fill"
                style={{
                  width: `${Math.max(dailyPercent, 8)}%`,
                  background: "linear-gradient(90deg, #93c5fd, #ffffff)",
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            alignItems: "flex-end",
          }}
        >
          <Link
            to="/speaking"
            className="btn"
            style={{
              background: "#ffffff",
              color: "#4338ca",
              width: "100%",
              maxWidth: 260,
            }}
          >
            <Mic size={18} /> Start Speaking Practice
          </Link>
          <Link
            to="/chat"
            className="btn"
            style={{
              background: "rgba(255,255,255,0.14)",
              color: "#ffffff",
              borderColor: "rgba(255,255,255,0.28)",
              width: "100%",
              maxWidth: 260,
            }}
          >
            <MessageSquare size={18} /> Chat with AI Tutor
          </Link>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid-4" style={{ marginBottom: 26 }}>
        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.84rem", fontWeight: 600 }}>
            AI Chat Turns
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, marginTop: 6, color: "var(--blue-600)" }}>
            {stats.chatTurns || 0}
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 4 }}>
            Real-time conversations
          </div>
        </div>

        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.84rem", fontWeight: 600 }}>
            Speaking Score
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, marginTop: 6, color: "var(--indigo-600)" }}>
            {stats.avgSpeakingScore ? `${stats.avgSpeakingScore}%` : "—"}
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 4 }}>
            {stats.speakingSessions || 0} voice sessions
          </div>
        </div>

        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.84rem", fontWeight: 600 }}>
            Grammar Accuracy
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, marginTop: 6, color: "var(--purple-600)" }}>
            {stats.avgGrammarScore ? `${stats.avgGrammarScore}%` : "—"}
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 4 }}>
            {stats.grammarChecks || 0} grammar checks
          </div>
        </div>

        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.84rem", fontWeight: 600 }}>
            Words Learned
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, marginTop: 6, color: "#059669" }}>
            {stats.wordsLearned || 0}
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 4 }}>
            Saved to your vocabulary
          </div>
        </div>
      </div>

      {/* Practice Modules */}
      <h2 style={{ fontSize: "1.25rem", marginBottom: 14 }}>Learning Modules</h2>
      <div className="grid-3" style={{ marginBottom: 28 }}>
        {QUICK_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.to}
              to={mod.to}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                transition: "transform 0.16s ease, box-shadow 0.16s ease",
              }}
            >
              <div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: mod.accent,
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 14,
                  }}
                >
                  <Icon size={20} />
                </div>
                <h3 style={{ fontSize: "1.06rem", marginBottom: 6 }}>{mod.title}</h3>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                  {mod.desc}
                </p>
              </div>
              <div
                style={{
                  marginTop: 14,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontWeight: 600,
                  fontSize: "0.88rem",
                  color: "var(--indigo-600)",
                }}
              >
                Open Module <ArrowRight size={15} />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
          <h2 style={{ fontSize: "1.15rem" }}>Recent Learning Activity</h2>
          <Link
            to="/progress"
            style={{ fontSize: "0.88rem", fontWeight: 600, color: "var(--indigo-600)" }}
          >
            View Full Progress
          </Link>
        </div>

        {recentActivities.length === 0 ? (
          <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            No activities logged yet. Complete a chat turn, speaking check, or
            vocabulary card to start building your Firestore timeline!
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {recentActivities.map((item) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 14px",
                  borderRadius: 12,
                  background: "var(--bg-page)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    {item.type?.toUpperCase()}
                    {typeof item.score === "number" ? ` • Score: ${item.score}%` : ""}
                  </div>
                </div>
                <span className="badge">+{item.xpEarned || 10} XP</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
