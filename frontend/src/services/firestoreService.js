import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase";
import { apiService } from "./apiService";

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function createDefaultProfileData({ fullName, email }) {
  const today = getTodayKey();
  return {
    fullName: fullName || "English Learner",
    email: email || "",
    level: "Intermediate",
    dailyGoalMinutes: 15,
    dailyGoalWords: 5,
    bio: "Improving spoken fluency and everyday confidence with AI.",
    streak: 1,
    xp: 0,
    lastActiveDate: today,
    stats: {
      chatTurns: 0,
      speakingSessions: 0,
      grammarChecks: 0,
      wordsLearned: 0,
      topicsCompleted: 0,
      totalMinutes: 0,
      avgSpeakingScore: 0,
      avgGrammarScore: 0,
    },
    weeklyActivity: {
      [today]: { xp: 0, sessions: 0 },
    },
  };
}

export async function createUserProfile(uid, { fullName, email }) {
  if (!isFirebaseConfigured || !db) {
    return createDefaultProfileData({ fullName, email });
  }
  const userRef = doc(db, "users", uid);
  const baseData = createDefaultProfileData({ fullName, email });
  await setDoc(userRef, {
    ...baseData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return baseData;
}

export async function getUserProfile(uid) {
  if (!isFirebaseConfigured || !db) {
    const res = await apiService.localGetProfile();
    return res.profile;
  }
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function ensureUserProfile(firebaseUser) {
  if (!isFirebaseConfigured || !db) {
    return getUserProfile(firebaseUser.uid);
  }
  const existing = await getUserProfile(firebaseUser.uid);
  if (existing) return existing;
  return createUserProfile(firebaseUser.uid, {
    fullName:
      firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Learner",
    email: firebaseUser.email || "",
  });
}

export async function updateUserProfile(uid, updates) {
  if (!isFirebaseConfigured || !db) {
    const res = await apiService.localUpdateProfile(updates);
    return res.profile;
  }
  const userRef = doc(db, "users", uid);
  await updateDoc(userRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  return getUserProfile(uid);
}

export async function logLearningActivity(
  uid,
  { type, title, xpEarned = 15, score = null, minutes = 2, details = {} }
) {
  if (!isFirebaseConfigured || !db) {
    const res = await apiService.localLogActivity({
      type,
      title,
      xpEarned,
      score,
      minutes,
      details,
    });
    return res.profile;
  }

  const userRef = doc(db, "users", uid);
  const activitiesRef = collection(db, "users", uid, "activities");

  await addDoc(activitiesRef, {
    type,
    title,
    xpEarned,
    score,
    minutes,
    details,
    createdAt: serverTimestamp(),
  });

  const snap = await getDoc(userRef);
  const current = snap.exists()
    ? snap.data()
    : createDefaultProfileData({ fullName: "Learner", email: "" });

  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  const prevDate = current.lastActiveDate || today;
  let nextStreak = current.streak || 1;
  if (prevDate !== today) {
    nextStreak = prevDate === yesterday ? nextStreak + 1 : 1;
  }

  const stats = { ...(current.stats || {}) };
  if (type === "chat") stats.chatTurns = (stats.chatTurns || 0) + 1;
  if (type === "speaking") {
    const prevCount = stats.speakingSessions || 0;
    const prevAvg = stats.avgSpeakingScore || 0;
    stats.speakingSessions = prevCount + 1;
    if (typeof score === "number") {
      stats.avgSpeakingScore = Math.round(
        (prevAvg * prevCount + score) / (prevCount + 1)
      );
    }
  }
  if (type === "grammar") {
    const prevCount = stats.grammarChecks || 0;
    const prevAvg = stats.avgGrammarScore || 0;
    stats.grammarChecks = prevCount + 1;
    if (typeof score === "number") {
      stats.avgGrammarScore = Math.round(
        (prevAvg * prevCount + score) / (prevCount + 1)
      );
    }
  }
  if (type === "vocabulary") stats.wordsLearned = (stats.wordsLearned || 0) + 1;
  if (type === "topic") stats.topicsCompleted = (stats.topicsCompleted || 0) + 1;
  stats.totalMinutes = (stats.totalMinutes || 0) + minutes;

  const weekly = { ...(current.weeklyActivity || {}) };
  const todayEntry = weekly[today] || { xp: 0, sessions: 0 };
  weekly[today] = {
    xp: (todayEntry.xp || 0) + xpEarned,
    sessions: (todayEntry.sessions || 0) + 1,
  };

  await setDoc(
    userRef,
    {
      xp: (current.xp || 0) + xpEarned,
      streak: nextStreak,
      lastActiveDate: today,
      stats,
      weeklyActivity: weekly,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return getUserProfile(uid);
}

export async function getRecentActivities(uid, maxItems = 25) {
  if (!isFirebaseConfigured || !db) {
    const res = await apiService.localGetActivities(maxItems);
    return res.activities || [];
  }
  const activitiesRef = collection(db, "users", uid, "activities");
  const q = query(activitiesRef, orderBy("createdAt", "desc"), limit(maxItems));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    createdAtMs: d.data().createdAt?.toMillis?.() || Date.now(),
  }));
}

function slugifyWord(word) {
  return String(word || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-");
}

export async function saveLearnedWord(uid, wordObj) {
  if (!isFirebaseConfigured || !db) {
    await apiService.localSaveVocabulary(wordObj);
    return;
  }
  const slug = slugifyWord(wordObj.word);
  if (!slug) return;
  const wordRef = doc(db, "users", uid, "vocabulary", slug);
  const existing = await getDoc(wordRef);
  await setDoc(wordRef, {
    ...wordObj,
    learnedAt: serverTimestamp(),
  });
  if (!existing.exists()) {
    await logLearningActivity(uid, {
      type: "vocabulary",
      title: `Learned word: ${wordObj.word}`,
      xpEarned: 15,
      minutes: 2,
      details: { word: wordObj.word },
    });
  }
}

export async function removeLearnedWord(uid, word) {
  if (!isFirebaseConfigured || !db) {
    await apiService.localRemoveVocabulary(word);
    return;
  }
  const slug = slugifyWord(word);
  if (!slug) return;
  await deleteDoc(doc(db, "users", uid, "vocabulary", slug));
}

export async function getLearnedWords(uid) {
  if (!isFirebaseConfigured || !db) {
    const res = await apiService.localGetVocabulary();
    return res.words || [];
  }
  const vocabRef = collection(db, "users", uid, "vocabulary");
  const q = query(vocabRef, orderBy("learnedAt", "desc"), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
