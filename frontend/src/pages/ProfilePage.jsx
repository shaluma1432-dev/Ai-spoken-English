import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, LogOut, Save, UserCheck } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

export default function ProfilePage() {
  const {
    user,
    profile,
    isFirebaseConfigured,
    saveAccountProfile,
    resetPassword,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [level, setLevel] = useState("Intermediate");
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(15);
  const [dailyGoalWords, setDailyGoalWords] = useState(5);
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (profile || user) {
      setFullName(profile?.fullName || user?.displayName || "");
      setLevel(profile?.level || "Intermediate");
      setDailyGoalMinutes(profile?.dailyGoalMinutes || 15);
      setDailyGoalWords(profile?.dailyGoalWords || 5);
      setBio(profile?.bio || "");
    }
  }, [profile, user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      await saveAccountProfile({
        fullName: fullName.trim(),
        level,
        dailyGoalMinutes: Number(dailyGoalMinutes) || 15,
        dailyGoalWords: Number(dailyGoalWords) || 5,
        bio: bio.trim(),
      });
      setMessage("Profile updated and saved to Firestore.");
    } catch (err) {
      setError(err.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!user?.email) return;
    if (!isFirebaseConfigured) {
      navigate("/forgot-password");
      return;
    }
    setMessage("");
    setError("");
    try {
      await resetPassword(user.email);
      setMessage(`Password reset email sent to ${user.email}.`);
    } catch (err) {
      setError(err.message || "Could not send password reset email.");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile & Account</h1>
          <p className="page-subtitle">
            Manage your learning goals, personal details, and account security.
          </p>
        </div>

        <button className="btn btn-danger" onClick={handleLogout}>
          <LogOut size={17} /> Logout
        </button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <h2 style={{ fontSize: "1.2rem", marginBottom: 16 }}>
            Learning Profile
          </h2>

          <form onSubmit={handleSave}>
            <div className="field-group">
              <label className="field-label" htmlFor="prof-name">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="prof-email">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                className="input"
                value={user?.email || profile?.email || ""}
                disabled
                style={{ background: "#f1f5f9" }}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="prof-level">
                Current English Level
              </label>
              <select
                id="prof-level"
                className="select"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="prof-minutes">
                  Daily Goal (Minutes)
                </label>
                <input
                  id="prof-minutes"
                  type="number"
                  min={5}
                  max={180}
                  className="input"
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="prof-words">
                  Daily Goal (Words)
                </label>
                <input
                  id="prof-words"
                  type="number"
                  min={1}
                  max={50}
                  className="input"
                  value={dailyGoalWords}
                  onChange={(e) => setDailyGoalWords(e.target.value)}
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="prof-bio">
                Learning Focus / Bio
              </label>
              <textarea
                id="prof-bio"
                className="textarea"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g., Preparing for international tech interviews..."
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="card">
            <h2
              style={{
                fontSize: "1.15rem",
                marginBottom: 12,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <UserCheck size={18} color="var(--indigo-600)" /> Account Summary
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.92rem" }}>
              <div>
                <strong>User ID:</strong>{" "}
                <span style={{ color: "var(--text-muted)" }}>{user?.uid}</span>
              </div>
              <div>
                <strong>Total XP:</strong> {profile?.xp || 0} XP
              </div>
              <div>
                <strong>Current Streak:</strong> {profile?.streak || 1} day(s)
              </div>
              <div>
                <strong>Account Mode:</strong>{" "}
                {isFirebaseConfigured
                  ? "Firebase Email/Password + Firestore"
                  : "Local SQLite Account (Firebase Ready)"}
              </div>
            </div>
          </div>

          <div className="card">
            <h2
              style={{
                fontSize: "1.15rem",
                marginBottom: 10,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <KeyRound size={18} color="var(--purple-600)" /> Security & Session
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 16 }}>
              Want to update your password? Send yourself a Firebase password
              reset email, or sign out of your current session.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleSendPasswordReset}
              >
                Send Password Reset Email
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleLogout}
              >
                <LogOut size={16} /> Sign Out Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
