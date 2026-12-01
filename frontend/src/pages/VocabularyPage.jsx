import React, { useEffect, useState } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  RefreshCw,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { apiService } from "../services/apiService";
import {
  getLearnedWords,
  removeLearnedWord,
  saveLearnedWord,
} from "../services/firestoreService";
import { speakEnglishText } from "../utils/speech";

const CATEGORIES = [
  "Daily Conversation",
  "Workplace & Career",
  "Travel & Dining",
  "Idioms & Phrasal Verbs",
  "Confident Speaking",
];

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

export default function VocabularyPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [level, setLevel] = useState(profile?.level || "Intermediate");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [words, setWords] = useState([]);
  const [learnedWords, setLearnedWords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Per-word sentence practice state
  const [practiceInputs, setPracticeInputs] = useState({});
  const [practiceResults, setPracticeResults] = useState({});
  const [checkingWord, setCheckingWord] = useState("");

  useEffect(() => {
    if (user) {
      getLearnedWords(user.uid)
        .then(setLearnedWords)
        .catch(() => {});
    }
  }, [user]);

  const fetchDailyWords = async () => {
    setLoading(true);
    setError("");
    try {
      const exclude = learnedWords.map((w) => w.word);
      const res = await apiService.getDailyVocabulary({
        level,
        category,
        count: 6,
        excludeWords: exclude,
      });
      setWords(res.words || []);
    } catch (err) {
      if (err.code === "OPENAI_NOT_CONFIGURED") {
        setError(
          "Connect your OpenAI API key in the card above, then click Generate Daily Words."
        );
      } else {
        setError(err.message || "Could not load vocabulary words.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyWords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLearned = (word) =>
    learnedWords.some(
      (lw) => lw.word?.toLowerCase() === word?.toLowerCase()
    );

  const toggleLearned = async (wordObj) => {
    if (!user) return;
    if (isLearned(wordObj.word)) {
      await removeLearnedWord(user.uid, wordObj.word);
      setLearnedWords((prev) =>
        prev.filter((w) => w.word.toLowerCase() !== wordObj.word.toLowerCase())
      );
    } else {
      await saveLearnedWord(user.uid, wordObj);
      setLearnedWords((prev) => [wordObj, ...prev]);
      refreshProfile().catch(() => {});
    }
  };

  const handlePracticeSentence = async (wordObj) => {
    const sentence = (practiceInputs[wordObj.word] || "").trim();
    if (!sentence || checkingWord) return;
    setCheckingWord(wordObj.word);
    setError("");
    try {
      const res = await apiService.checkVocabularySentence({
        word: wordObj.word,
        meaning: wordObj.meaning,
        sentence,
      });
      setPracticeResults((prev) => ({ ...prev, [wordObj.word]: res }));
    } catch (err) {
      setError(err.message || "Could not check your practice sentence.");
    } finally {
      setCheckingWord("");
    }
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Vocabulary Learning</h1>
          <p className="page-subtitle">
            Master practical daily English words with AI examples, audio, and sentence checks.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <select
            className="select"
            style={{ width: "auto" }}
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: "auto" }}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            className="btn btn-primary btn-sm"
            onClick={fetchDailyWords}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {loading ? "Generating Words..." : "Generate Daily Words"}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div
        className="card"
        style={{
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <strong>Saved Vocabulary Bank:</strong> {learnedWords.length}{" "}
          {learnedWords.length === 1 ? "word" : "words"} learned in Firestore
        </div>
        {learnedWords.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {learnedWords.slice(0, 8).map((w) => (
              <span key={w.word} className="badge badge-success">
                {w.word}
              </span>
            ))}
          </div>
        )}
      </div>

      {loading && words.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <div className="spinner" style={{ margin: "0 auto 14px" }} />
          <p style={{ color: "var(--text-secondary)" }}>
            Generating personalized daily vocabulary with OpenAI...
          </p>
        </div>
      ) : (
        <div className="grid-2">
          {words.map((w) => {
            const saved = isLearned(w.word);
            const practiceFeedback = practiceResults[w.word];
            return (
              <div key={w.word} className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <h3 style={{ fontSize: "1.35rem", color: "var(--indigo-600)" }}>
                        {w.word}
                      </h3>
                      <span className="badge badge-purple">{w.part_of_speech}</span>
                    </div>
                    {w.phonetic && (
                      <div style={{ fontSize: "0.86rem", color: "var(--text-muted)", marginTop: 2 }}>
                        {w.phonetic}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        speakEnglishText(`${w.word}. ${w.example_sentence}`)
                      }
                      title="Listen to pronunciation"
                    >
                      <Volume2 size={15} />
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        saved ? "btn-primary" : "btn-secondary"
                      }`}
                      onClick={() => toggleLearned(w)}
                    >
                      {saved ? (
                        <>
                          <BookmarkCheck size={15} /> Learned
                        </>
                      ) : (
                        <>
                          <BookmarkPlus size={15} /> Mark Learned
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p style={{ marginTop: 12, fontWeight: 600 }}>{w.meaning}</p>
                {w.simple_explanation && (
                  <p
                    style={{
                      marginTop: 4,
                      fontSize: "0.88rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {w.simple_explanation}
                  </p>
                )}

                <div
                  style={{
                    marginTop: 12,
                    padding: 12,
                    borderRadius: 12,
                    background: "var(--bg-page)",
                    fontSize: "0.9rem",
                  }}
                >
                  <strong>Example:</strong> “{w.example_sentence}”
                </div>

                {w.synonyms?.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 6,
                      marginTop: 10,
                    }}
                  >
                    {w.synonyms.map((syn) => (
                      <span key={syn} className="badge">
                        {syn}
                      </span>
                    ))}
                  </div>
                )}

                {/* Practice using the word */}
                <div
                  style={{
                    marginTop: 14,
                    paddingTop: 14,
                    borderTop: "1px solid var(--border-light)",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      marginBottom: 8,
                    }}
                  >
                    <Sparkles
                      size={13}
                      style={{ verticalAlign: "middle", marginRight: 5 }}
                    />
                    {w.speaking_prompt || `Write a sentence using "${w.word}":`}
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="text"
                      className="input"
                      style={{ padding: "9px 12px", fontSize: "0.88rem" }}
                      placeholder={`Try using "${w.word}" in a sentence...`}
                      value={practiceInputs[w.word] || ""}
                      onChange={(e) =>
                        setPracticeInputs((prev) => ({
                          ...prev,
                          [w.word]: e.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handlePracticeSentence(w)}
                      disabled={
                        checkingWord === w.word ||
                        !(practiceInputs[w.word] || "").trim()
                      }
                    >
                      <Send size={14} />
                      {checkingWord === w.word ? "..." : "Check"}
                    </button>
                  </div>

                  {practiceFeedback && (
                    <div className="coaching-tip-box" style={{ marginTop: 10 }}>
                      <div>
                        <strong>Score: {practiceFeedback.score}/100</strong> —{" "}
                        {practiceFeedback.feedback}
                      </div>
                      <div style={{ marginTop: 4 }}>
                        <strong>Polished:</strong> “
                        {practiceFeedback.improved_sentence}”
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
