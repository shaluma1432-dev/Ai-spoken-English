import React, { useEffect, useMemo, useState } from "react";
import { Award, Flame, Sparkles, TrendingUp } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { apiService } from "../services/apiService";
import {
  getLearnedWords,
  getRecentActivities,
} from "../services/firestoreService";

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    days.push({ key, label });
  }
  return days;
}

export default function ProgressPage() {
  const { user, profile } = useAuth();
  const [activities, setActivities] = useState([]);
  const [learnedWords, setLearnedWords] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    getRecentActivities(user.uid, 30)
      .then(setActivities)
      .catch(() => {});
    getLearnedWords(user.uid)
      .then(setLearnedWords)
      .catch(() => {});
  }, [user]);

  const stats = profile?.stats || {};
  const last7Days = useMemo(() => {
    const weekly = profile?.weeklyActivity || {};
    return getLast7Days().map((d) => ({
      ...d,
      xp: weekly[d.key]?.xp || 0,
      sessions: weekly[d.key]?.sessions || 0,
    }));
  }, [profile]);

  const maxDailyXp = Math.max(30, ...last7Days.map((d) => d.xp));

  const generateAiStudyPlan = async () => {
    setLoadingInsights(true);
    setError("");
    try {
      const res = await apiService.getProgressInsights({
        level: profile?.level || "Intermediate",
        streak: profile?.streak || 1,
        xp: profile?.xp || 0,
        ...stats,
        savedVocabularyCount: learnedWords.length,
      });
      setInsights(res);
    } catch (err) {
      setError(err.message || "Could not generate AI study plan.");
    } finally {
      setLoadingInsights(false);
    }
  };

  const skillBars = [
    {
      label: "Speaking Fluency",
      value: stats.avgSpeakingScore || Math.min(100, (stats.speakingSessions || 0) * 15),
    },
    {
      label: "Grammar Accuracy",
      value: stats.avgGrammarScore || Math.min(100, (stats.grammarChecks || 0) * 15),
    },
    {
      label: "Conversation Practice",
      value: Math.min(100, ((stats.chatTurns || 0) + (stats.topicsCompleted || 0)) * 10),
    },
    {
      label: "Vocabulary Mastery",
      value: Math.min(100, (stats.wordsLearned || learnedWords.length) * 8),
    },
  ];

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Progress</h1>
          <p className="page-subtitle">
            Track your spoken English milestones, skill growth, and daily consistency.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={generateAiStudyPlan}
          disabled={loadingInsights}
        >
          <Sparkles size={17} />
          {loadingInsights ? "Analyzing Progress..." : "Get AI Study Plan"}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Top Summary */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="card">
          <div style={{ fontSize: "0.84rem", color: "var(--text-muted)", fontWeight: 600 }}>
            Total XP Earned
          </div>
          <div style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--indigo-600)", marginTop: 6 }}>
            {profile?.xp || 0}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: "0.84rem", color: "var(--text-muted)", fontWeight: 600 }}>
            Active Streak
          </div>
          <div style={{ fontSize: "1.85rem", fontWeight: 800, color: "#f59e0b", marginTop: 6, display: "flex", alignItems: "center", gap: 6 }}>
            <Flame size={24} /> {profile?.streak || 1}d
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: "0.84rem", color: "var(--text-muted)", fontWeight: 600 }}>
            Practice Time
          </div>
          <div style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--blue-600)", marginTop: 6 }}>
            {stats.totalMinutes || 0} min
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: "0.84rem", color: "var(--text-muted)", fontWeight: 600 }}>
            Topics & Words
          </div>
          <div style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--purple-600)", marginTop: 6 }}>
            {(stats.topicsCompleted || 0) + (stats.wordsLearned || 0)}
          </div>
        </div>
      </div>

      {/* AI Study Plan Card */}
      {insights && (
        <div className="card-gradient" style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <Sparkles size={18} />
            <strong style={{ fontSize: "1.05rem" }}>
              Personalized AI Study Recommendation
            </strong>
          </div>
          <p style={{ color: "rgba(255,255,255,0.92)", marginBottom: 14 }}>
            {insights.readiness_summary}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            <span className="badge" style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}>
              Strongest Skill: {insights.strongest_skill}
            </span>
            <span className="badge" style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}>
              Next Focus: {insights.focus_area}
            </span>
          </div>
          <ul style={{ paddingLeft: 18, margin: 0 }}>
            {insights.action_plan?.map((step, i) => (
              <li key={i} style={{ marginBottom: 5 }}>
                {step}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* 7-Day Activity Chart */}
        <div className="card">
          <h2 style={{ fontSize: "1.15rem", marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <TrendingUp size={18} color="var(--indigo-600)" /> Last 7 Days XP Activity
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: 10,
              alignItems: "end",
              height: 180,
              paddingTop: 12,
            }}
          >
            {last7Days.map((day) => {
              const barHeight = Math.max(10, Math.round((day.xp / maxDailyXp) * 125));
              return (
                <div
                  key={day.key}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: "0.74rem", fontWeight: 600, color: "var(--text-muted)" }}>
                    {day.xp}
                  </span>
                  <div
                    style={{
                      width: "100%",
                      maxWidth: 34,
                      height: barHeight,
                      borderRadius: 10,
                      background:
                        day.xp > 0
                          ? "var(--gradient-primary)"
                          : "#e2e8f0",
                      transition: "height 0.3s ease",
                    }}
                    title={`${day.key}: ${day.xp} XP (${day.sessions} sessions)`}
                  />
                  <span style={{ fontSize: "0.78rem", fontWeight: 600 }}>
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Skill Breakdown */}
        <div className="card">
          <h2 style={{ fontSize: "1.15rem", marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Award size={18} color="var(--purple-600)" /> Skill Breakdown
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {skillBars.map((bar) => (
              <div key={bar.label}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    marginBottom: 6,
                  }}
                >
                  <span>{bar.label}</span>
                  <span style={{ color: "var(--indigo-600)" }}>{bar.value}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${bar.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="card">
        <h2 style={{ fontSize: "1.15rem", marginBottom: 14 }}>
          Session History ({activities.length})
        </h2>
        {activities.length === 0 ? (
          <p style={{ color: "var(--text-secondary)" }}>
            Your Firestore activity timeline will populate automatically as you
            practice Chat, Speaking, Grammar, Vocabulary, and Daily Topics.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {activities.map((a) => (
              <div
                key={a.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "11px 14px",
                  borderRadius: 12,
                  background: "var(--bg-page)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{a.title}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    {a.type?.toUpperCase()} •{" "}
                    {new Date(a.createdAtMs).toLocaleString()}
                    {typeof a.score === "number" ? ` • Score: ${a.score}%` : ""}
                  </div>
                </div>
                <span className="badge badge-purple">+{a.xpEarned || 10} XP</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
