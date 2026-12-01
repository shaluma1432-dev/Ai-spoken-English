import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Sparkles, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatFirebaseAuthError } from "../utils/speech";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({ fullName, email, password });
      navigate("/dashboard");
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <Link to="/" className="brand-mark" style={{ color: "#ffffff" }}>
          <span className="brand-icon">
            <Sparkles size={20} />
          </span>
          <span>AI Spoken English</span>
        </Link>

        <div>
          <span
            className="badge"
            style={{
              background: "rgba(255,255,255,0.14)",
              color: "#e0e7ff",
              marginBottom: 18,
            }}
          >
            Start Free Today
          </span>
          <h1 style={{ fontSize: "2.35rem", lineHeight: 1.15, marginBottom: 14 }}>
            Build Real Fluency with Your AI English Coach
          </h1>
          <p style={{ color: "rgba(226, 232, 240, 0.85)", maxWidth: 420 }}>
            Create your personal account to save learned words, speaking
            scores, grammar insights, and daily topic conversations.
          </p>
        </div>

        <p style={{ fontSize: "0.84rem", color: "rgba(226, 232, 240, 0.65)" }}>
          All learning stats sync directly to your Firestore profile
        </p>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <div style={{ marginBottom: 22 }}>
            <h2 style={{ fontSize: "1.65rem" }}>Create your account</h2>
            <p style={{ color: "var(--text-secondary)", marginTop: 6 }}>
              Start practicing spoken English in under a minute.
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="field-group">
              <label className="field-label" htmlFor="reg-name">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                className="input"
                placeholder="e.g., Priya Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="reg-email">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="reg-password">
                Password
              </label>
              <div className="input-wrap">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  className="input has-icon-right"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="reg-confirm">
                Confirm Password
              </label>
              <div className="input-wrap">
                <input
                  id="reg-confirm"
                  type={showConfirm ? "text" : "password"}
                  className="input has-icon-right"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={
                    showConfirm
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", marginTop: 6 }}
              disabled={submitting}
            >
              <UserPlus size={18} />
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p
            style={{
              textAlign: "center",
              marginTop: 22,
              fontSize: "0.92rem",
              color: "var(--text-secondary)",
            }}
          >
            Already have an account?{" "}
            <Link
              to="/login"
              style={{ color: "var(--indigo-600)", fontWeight: 700 }}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
