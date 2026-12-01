# FluentPulse AI — Spoken English Learning Web Application

A complete full-stack AI Spoken English Learning platform built with **React (Vite)**, **Python Flask**, **Firebase (Authentication + Cloud Firestore)**, and the **OpenAI API**.

## Features Included

1. **Welcome Page** (`/`) — Blue-purple gradient hero, feature showcase, and Get Started CTA.
2. **Login Page** (`/login`) — Email & password login with show/hide password toggle and Firebase Auth.
3. **Registration Page** (`/register`) — Full name, email, password & confirm password with show/hide toggles, creating both a Firebase Auth user and Firestore user document.
4. **Forgot Password** (`/forgot-password`) — Send password reset links via Firebase Auth.
5. **Dashboard** (`/dashboard`) — Personalized welcome banner, daily streak & XP, progress KPIs, module shortcuts, and live Firestore activity feed.
6. **AI Chat Practice** (`/chat`) — Real-time English conversation with selectable tutor personas & levels, gentle phrasing tips, audio playback, and suggested replies.
7. **Speaking Practice** (`/speaking`) — Live microphone recording (`MediaRecorder`) -> OpenAI Whisper transcription + GPT fluency/grammar/vocabulary/clarity evaluation and native phrasing comparison.
8. **Grammar Correction** (`/grammar`) — Detailed error breakdown, grammar score, and Casual / Professional / Native tone alternatives.
9. **Vocabulary Learning** (`/vocabulary`) — AI-generated daily words with IPA phonetics, audio playback, Firestore word saving, and AI sentence-practice grading.
10. **Daily Topics** (`/topics`) — Curated real-world speaking topics plus AI custom topic generation and turn-by-turn guided practice.
11. **My Progress** (`/progress`) — XP & streak metrics, 7-day activity chart, skill breakdown bars, session history, and an AI-generated study plan.
12. **Profile and Logout** (`/profile`) — Edit name, English level, daily goals, bio, send password reset email, and sign out.

## Setup Instructions

### 1. Backend (Flask + OpenAI)

1. Navigate to `spoken-english-app/backend`.
2. Copy `.env.example` to `.env` and set your real OpenAI API key:
   ```env
   OPENAI_API_KEY=sk-...
   OPENAI_MODEL=gpt-4o-mini
   ```
   *(Optional)* To enable server-side Firebase ID token verification, also set `FIREBASE_SERVICE_ACCOUNT_PATH` to your Firebase Admin JSON file.
3. Install dependencies (if not already installed in `venv`):
   ```bash
   venv\Scripts\python.exe -m pip install -r requirements.txt
   ```
4. Start the backend server:
   ```bash
   venv\Scripts\python.exe app.py
   ```
   Flask runs at `http://localhost:5000`.

### 2. Frontend (React + Firebase)

1. Navigate to `spoken-english-app/frontend`.
2. Copy `.env.example` to `.env` and fill in your Firebase Web App credentials from the Firebase Console (enable **Email/Password Authentication** and **Cloud Firestore** in your Firebase project):
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
3. Install packages & start the dev server:
   ```bash
   npm install
   npm run dev
   ```
   React runs at `http://localhost:5173`.
