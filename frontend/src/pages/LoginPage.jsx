import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatFirebaseAuthError } from "../utils/speech";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login({ email, password });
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
            Welcome Back
          </span>
          <h1 style={{ fontSize: "2.35rem", lineHeight: 1.15, marginBottom: 14 }}>
            Continue Your Daily English Journey
          </h1>
          <p style={{ color: "rgba(226, 232, 240, 0.85)", maxWidth: 420 }}>
            Pick up right where you left off—practice speaking with AI, polish
            grammar, and keep your learning streak alive.
          </p>
        </div>

        <p style={{ fontSize: "0.84rem", color: "rgba(226, 232, 240, 0.65)" }}>
          Secured with Firebase Authentication & Cloud Firestore
        </p>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: "1.65rem" }}>Sign in to your account</h2>
            <p style={{ color: "var(--text-secondary)", marginTop: 6 }}>
              Enter your registered email and password below.
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="field-group">
              <label className="field-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <label className="field-label" htmlFor="login-password">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  style={{
                    fontSize: "0.84rem",
                    color: "var(--indigo-600)",
                    fontWeight: 600,
                  }}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="input-wrap">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className="input has-icon-right"
                  placeholder="Enter your password"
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

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", marginTop: 6 }}
              disabled={submitting}
            >
              <LogIn size={18} />
              {submitting ? "Signing in..." : "Login"}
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
            New to AI Spoken English?{" "}
            <Link
              to="/register"
              style={{ color: "var(--indigo-600)", fontWeight: 700 }}
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
