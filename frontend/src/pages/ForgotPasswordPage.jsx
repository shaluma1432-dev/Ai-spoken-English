import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, KeyRound, MailCheck, Send, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatFirebaseAuthError } from "../utils/speech";

export default function ForgotPasswordPage() {
  const { resetPassword, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [verifiedLocalEmail, setVerifiedLocalEmail] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPw, setShowNewPw] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sentMessage, setSentMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSentMessage("");

    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }

    if (!isFirebaseConfigured && verifiedLocalEmail) {
      if (newPassword.length < 6) {
        setError("New password must be at least 6 characters long.");
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setError("New passwords do not match.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await resetPassword(
        email,
        !isFirebaseConfigured && verifiedLocalEmail ? newPassword : null
      );

      if (isFirebaseConfigured) {
        setSentMessage(
          `Password reset email sent to ${email.trim()}. Please check your inbox and spam folder.`
        );
      } else if (res?.updated) {
        setSentMessage(res.message);
        setTimeout(() => navigate("/login"), 1600);
      } else if (res?.exists) {
        setVerifiedLocalEmail(true);
        setSentMessage(res.message);
      }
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
          <h1 style={{ fontSize: "2.2rem", lineHeight: 1.15, marginBottom: 14 }}>
            Recover Your Account Safely
          </h1>
          <p style={{ color: "rgba(226, 232, 240, 0.85)", maxWidth: 420 }}>
            Verify your registered email address to reset your password and
            regain access to your English learning studio.
          </p>
        </div>

        <p style={{ fontSize: "0.84rem", color: "rgba(226, 232, 240, 0.65)" }}>
          Your learning history remains safely preserved
        </p>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <Link
            to="/login"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--indigo-600)",
              fontWeight: 600,
              fontSize: "0.88rem",
              marginBottom: 18,
            }}
          >
            <ArrowLeft size={16} /> Back to Login
          </Link>

          <h2 style={{ fontSize: "1.65rem" }}>Forgot Password</h2>
          <p style={{ color: "var(--text-secondary)", marginTop: 6, marginBottom: 20 }}>
            {isFirebaseConfigured
              ? "We will send a password reset link to your registered email."
              : "Enter your registered email to verify your account and set a new password."}
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {sentMessage && (
            <div className="alert alert-success">
              <MailCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{sentMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="field-group">
              <label className="field-label" htmlFor="reset-email">
                Registered Email Address
              </label>
              <input
                id="reset-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={verifiedLocalEmail}
                required
              />
            </div>

            {!isFirebaseConfigured && verifiedLocalEmail && (
              <>
                <div className="field-group">
                  <label className="field-label" htmlFor="reset-new-pw">
                    New Password
                  </label>
                  <div className="input-wrap">
                    <input
                      id="reset-new-pw"
                      type={showNewPw ? "text" : "password"}
                      className="input has-icon-right"
                      placeholder="Minimum 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="input-icon-btn"
                      onClick={() => setShowNewPw((prev) => !prev)}
                      aria-label={showNewPw ? "Hide password" : "Show password"}
                    >
                      {showNewPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="reset-confirm-pw">
                    Confirm New Password
                  </label>
                  <input
                    id="reset-confirm-pw"
                    type="password"
                    className="input"
                    placeholder="Re-enter new password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%" }}
              disabled={submitting}
            >
              {verifiedLocalEmail ? <KeyRound size={17} /> : <Send size={17} />}
              {submitting
                ? "Processing..."
                : isFirebaseConfigured
                  ? "Send Reset Link"
                  : verifiedLocalEmail
                    ? "Update Password"
                    : "Verify Registered Email"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
