import React, { useRef, useState } from "react";
import {
  CheckCircle,
  Mic,
  RefreshCw,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { apiService } from "../services/apiService";
import { logLearningActivity } from "../services/firestoreService";
import { speakEnglishText } from "../utils/speech";

const SPEAKING_PROMPTS = [
  "Introduce yourself and describe what you enjoy doing in your free time.",
  "Describe a memorable trip or place you would love to visit.",
  "Talk about a goal you want to achieve in the next six months.",
  "Explain what a typical busy workday or study day looks like for you.",
];

export default function SpeakingPracticePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [promptIndex, setPromptIndex] = useState(0);
  const [customPrompt, setCustomPrompt] = useState("");
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState("");

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const speechRecRef = useRef(null);

  const activePrompt = customPrompt.trim() || SPEAKING_PROMPTS[promptIndex];

  const startRecording = async () => {
    setError("");
    setFeedback(null);
    setLiveTranscript("");
    setRecordingSeconds(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(timerRef.current);
        if (speechRecRef.current) {
          try {
            speechRecRef.current.stop();
          } catch {
            // ignore
          }
        }

        const audioBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        await analyzeRecordedAudio(audioBlob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);

      // Optional live browser preview while recording
      const SpeechRec =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = "en-US";
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (event) => {
            let text = "";
            for (let i = 0; i < event.results.length; i++) {
              text += event.results[i][0].transcript + " ";
            }
            setLiveTranscript(text.trim());
          };
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // Live preview optional; Whisper handles real transcription
        }
      }
    } catch {
      setError(
        "Microphone access was blocked or unavailable. Allow mic permission in your browser, or type/paste what you practiced below for AI evaluation."
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const analyzeRecordedAudio = async (audioBlob) => {
    setAnalyzing(true);
    setError("");
    try {
      const result = await apiService.analyzeSpeakingAudio({
        audioBlob,
        promptText: activePrompt,
        level: profile?.level || "Intermediate",
      });
      setFeedback(result);
      setLiveTranscript(result.transcript || "");
      if (user) {
        logLearningActivity(user.uid, {
          type: "speaking",
          title: "Voice Speaking Practice",
          xpEarned: 30,
          score: result.overall_score,
          minutes: 4,
          details: { overall_score: result.overall_score },
        })
          .then(() => refreshProfile())
          .catch(() => {});
      }
    } catch (err) {
      setError(err.message || "Could not analyze speech recording.");
    } finally {
      setAnalyzing(false);
    }
  };

  const evaluateTypedTranscript = async (e) => {
    e.preventDefault();
    if (!liveTranscript.trim()) return;
    setAnalyzing(true);
    setError("");
    try {
      const result = await apiService.evaluateSpeakingTranscript({
        transcript: liveTranscript.trim(),
        promptText: activePrompt,
        level: profile?.level || "Intermediate",
      });
      setFeedback(result);
      if (user) {
        logLearningActivity(user.uid, {
          type: "speaking",
          title: "Speaking Transcript Evaluation",
          xpEarned: 25,
          score: result.overall_score,
          minutes: 3,
        })
          .then(() => refreshProfile())
          .catch(() => {});
      }
    } catch (err) {
      setError(err.message || "Speaking evaluation failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Speaking Practice</h1>
          <p className="page-subtitle">
            Speak into your microphone to get OpenAI Whisper transcription & fluency coaching.
          </p>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setCustomPrompt("");
            setPromptIndex((i) => (i + 1) % SPEAKING_PROMPTS.length);
          }}
        >
          <RefreshCw size={15} /> Next Prompt
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* Left: Recorder Card */}
        <div className="card">
          <span className="badge badge-purple">Speaking Prompt</span>
          <h2 style={{ fontSize: "1.2rem", marginTop: 12, marginBottom: 12 }}>
            {activePrompt}
          </h2>

          <div className="field-group">
            <label className="field-label" htmlFor="custom-prompt">
              Or write your own speaking topic (optional)
            </label>
            <input
              id="custom-prompt"
              className="input"
              placeholder="e.g., Describe my favorite movie..."
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
            />
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              padding: "26px 16px",
              borderRadius: 18,
              background: "var(--bg-page)",
              border: "1px dashed var(--border-strong)",
              marginTop: 10,
            }}
          >
            <button
              type="button"
              className={`mic-button ${recording ? "recording" : ""}`}
              onClick={recording ? stopRecording : startRecording}
              disabled={analyzing}
              aria-label={recording ? "Stop recording" : "Start speaking"}
            >
              {recording ? <Square size={28} /> : <Mic size={32} />}
            </button>

            <div style={{ marginTop: 14, fontWeight: 700, fontSize: "1rem" }}>
              {recording
                ? `Listening... ${recordingSeconds}s (Click to Stop & Analyze)`
                : analyzing
                  ? "Transcribing & scoring with OpenAI..."
                  : "Tap Microphone to Speak"}
            </div>
            <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginTop: 4 }}>
              Speak naturally for 5–30 seconds in English.
            </p>
          </div>

          <form onSubmit={evaluateTypedTranscript} style={{ marginTop: 18 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="spoken-transcript">
                Transcript Preview / Manual Speech Text
              </label>
              <textarea
                id="spoken-transcript"
                className="textarea"
                rows={3}
                placeholder="Your spoken words appear here (or type your spoken response to evaluate)..."
                value={liveTranscript}
                onChange={(e) => setLiveTranscript(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-secondary"
              style={{ width: "100%" }}
              disabled={analyzing || recording || !liveTranscript.trim()}
            >
              <Sparkles size={16} /> Evaluate Text with AI
            </button>
          </form>
        </div>

        {/* Right: AI Feedback Card */}
        <div className="card">
          <h2 style={{ fontSize: "1.2rem", marginBottom: 14 }}>
            AI Speaking Feedback
          </h2>

          {!feedback ? (
            <div
              style={{
                padding: "36px 20px",
                textAlign: "center",
                color: "var(--text-secondary)",
                background: "var(--bg-page)",
                borderRadius: 16,
              }}
            >
              Record your answer using the microphone on the left. OpenAI will
              transcribe your speech and break down your Fluency, Grammar,
              Vocabulary, and Clarity scores.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: 16,
                  borderRadius: 16,
                  background: "var(--gradient-soft)",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--indigo-600)" }}>
                    OVERALL SPEAKING SCORE
                  </div>
                  <div style={{ fontSize: "2rem", fontWeight: 800 }}>
                    {feedback.overall_score}/100
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => speakEnglishText(feedback.native_version)}
                >
                  <Volume2 size={15} /> Hear Native Version
                </button>
              </div>

              <div className="grid-2">
                {[
                  { label: "Fluency", val: feedback.fluency_score },
                  { label: "Grammar", val: feedback.grammar_score },
                  { label: "Vocabulary", val: feedback.vocabulary_score },
                  { label: "Clarity", val: feedback.clarity_score },
                ].map((metric) => (
                  <div key={metric.label}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.84rem",
                        fontWeight: 600,
                        marginBottom: 5,
                      }}
                    >
                      <span>{metric.label}</span>
                      <span>{metric.val}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${metric.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: "var(--bg-page)",
                }}
              >
                <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)" }}>
                  CORRECTED VERSION
                </div>
                <p style={{ marginTop: 4, fontWeight: 500 }}>
                  {feedback.corrected_version}
                </p>
              </div>

              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: "rgba(99, 102, 241, 0.08)",
                  border: "1px solid rgba(99, 102, 241, 0.2)",
                }}
              >
                <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--indigo-600)" }}>
                  NATIVE SPEAKER VERSION
                </div>
                <p style={{ marginTop: 4, fontWeight: 600 }}>
                  {feedback.native_version}
                </p>
              </div>

              {feedback.strengths?.length > 0 && (
                <div>
                  <strong style={{ fontSize: "0.88rem" }}>Strengths</strong>
                  <ul style={{ paddingLeft: 18, marginTop: 6, fontSize: "0.9rem" }}>
                    {feedback.strengths.map((s, idx) => (
                      <li key={idx} style={{ marginBottom: 4 }}>
                        <CheckCircle
                          size={14}
                          color="#10b981"
                          style={{ verticalAlign: "middle", marginRight: 6 }}
                        />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {feedback.improvements?.length > 0 && (
                <div>
                  <strong style={{ fontSize: "0.88rem" }}>Tips to Improve</strong>
                  <ul style={{ paddingLeft: 18, marginTop: 6, fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                    {feedback.improvements.map((tip, idx) => (
                      <li key={idx} style={{ marginBottom: 4 }}>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {feedback.ai_follow_up && (
                <div className="coaching-tip-box">
                  <strong>Coach Follow-Up:</strong> {feedback.ai_follow_up}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
