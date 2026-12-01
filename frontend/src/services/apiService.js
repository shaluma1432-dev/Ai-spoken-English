import { auth } from "../firebase";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
export const LOCAL_TOKEN_KEY = "fluentpulse_local_token";

async function getAuthHeaders(isJson = true) {
  const headers = {};
  if (isJson) {
    headers["Content-Type"] = "application/json";
  }
  if (auth?.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
        return headers;
      }
    } catch {
      // Fallback below
    }
  }
  const localToken = localStorage.getItem(LOCAL_TOKEN_KEY);
  if (localToken) {
    headers["Authorization"] = `Bearer ${localToken}`;
  }
  return headers;
}

async function requestJson(path, options = {}) {
  const headers = await getAuthHeaders(options.isJson !== false);
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let errBody = {};
    try {
      errBody = await response.json();
    } catch {
      errBody = { error: `Request failed with status ${response.status}` };
    }
    const err = new Error(errBody.error || "API request failed");
    err.code = errBody.code;
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export const apiService = {
  getHealth: () => requestJson("/health", { method: "GET" }),

  saveOpenAIKey: (apiKey) =>
    requestJson("/config/openai-key", {
      method: "POST",
      body: JSON.stringify({ apiKey }),
    }),

  // Local auth & SQLite persistence fallback when Firebase .env is not set
  localRegister: ({ fullName, email, password }) =>
    requestJson("/local-auth/register", {
      method: "POST",
      body: JSON.stringify({ fullName, email, password }),
    }),

  localLogin: ({ email, password }) =>
    requestJson("/local-auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  localResetPassword: ({ email, newPassword = null }) =>
    requestJson("/local-auth/reset-password", {
      method: "POST",
      body: JSON.stringify(
        newPassword !== null ? { email, newPassword } : { email }
      ),
    }),

  localGetProfile: () => requestJson("/local-db/profile", { method: "GET" }),

  localUpdateProfile: (updates) =>
    requestJson("/local-db/profile", {
      method: "PUT",
      body: JSON.stringify(updates),
    }),

  localLogActivity: (payload) =>
    requestJson("/local-db/activity", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  localGetActivities: (limit = 25) =>
    requestJson(`/local-db/activities?limit=${limit}`, { method: "GET" }),

  localGetVocabulary: () =>
    requestJson("/local-db/vocabulary", { method: "GET" }),

  localSaveVocabulary: (wordObj) =>
    requestJson("/local-db/vocabulary", {
      method: "POST",
      body: JSON.stringify(wordObj),
    }),

  localRemoveVocabulary: (word) =>
    requestJson("/local-db/vocabulary", {
      method: "DELETE",
      body: JSON.stringify({ word }),
    }),

  // OpenAI AI endpoints
  sendChatTurn: ({ messages, level, persona, topic }) =>
    requestJson("/chat", {
      method: "POST",
      body: JSON.stringify({ messages, level, persona, topic }),
    }),

  analyzeSpeakingAudio: async ({ audioBlob, promptText, level }) => {
    const formData = new FormData();
    formData.append("audio", audioBlob, "speaking-practice.webm");
    if (promptText) formData.append("prompt_text", promptText);
    if (level) formData.append("level", level);

    const headers = await getAuthHeaders(false);
    const response = await fetch(`${API_BASE}/speaking/analyze-audio`, {
      method: "POST",
      headers,
      body: formData,
    });

    if (!response.ok) {
      let errBody = {};
      try {
        errBody = await response.json();
      } catch {
        errBody = { error: `Audio analysis failed (${response.status})` };
      }
      const err = new Error(errBody.error || "Audio analysis failed");
      err.code = errBody.code;
      err.status = response.status;
      throw err;
    }

    return response.json();
  },

  evaluateSpeakingTranscript: ({ transcript, promptText, level }) =>
    requestJson("/speaking/evaluate", {
      method: "POST",
      body: JSON.stringify({ transcript, prompt_text: promptText, level }),
    }),

  synthesizeSpeech: async ({ text, voice = "alloy" }) => {
    const headers = await getAuthHeaders(true);
    const response = await fetch(`${API_BASE}/speaking/tts`, {
      method: "POST",
      headers,
      body: JSON.stringify({ text, voice }),
    });
    if (!response.ok) {
      let errBody = {};
      try {
        errBody = await response.json();
      } catch {
        errBody = { error: "TTS failed" };
      }
      throw new Error(errBody.error || "TTS failed");
    }
    return response.blob();
  },

  correctGrammar: ({ text, style }) =>
    requestJson("/grammar/correct", {
      method: "POST",
      body: JSON.stringify({ text, style }),
    }),

  getDailyVocabulary: ({ level, category, count = 6, excludeWords = [] }) =>
    requestJson("/vocabulary/daily", {
      method: "POST",
      body: JSON.stringify({
        level,
        category,
        count,
        exclude_words: excludeWords,
      }),
    }),

  checkVocabularySentence: ({ word, meaning, sentence }) =>
    requestJson("/vocabulary/check-sentence", {
      method: "POST",
      body: JSON.stringify({ word, meaning, sentence }),
    }),

  getTopicsList: () => requestJson("/topics/list", { method: "GET" }),

  createCustomTopic: ({ interest, level }) =>
    requestJson("/topics/custom", {
      method: "POST",
      body: JSON.stringify({ interest, level }),
    }),

  practiceTopicTurn: ({
    topicTitle,
    topicDescription,
    history,
    message,
    level,
  }) =>
    requestJson("/topics/practice", {
      method: "POST",
      body: JSON.stringify({
        topic_title: topicTitle,
        topic_description: topicDescription,
        history,
        message,
        level,
      }),
    }),

  getProgressInsights: (stats) =>
    requestJson("/progress/insights", {
      method: "POST",
      body: JSON.stringify({ stats }),
    }),
};
