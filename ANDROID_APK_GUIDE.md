# Building the Android `.apk` for AI Spoken English

The React web app is wrapped as a native Android project using **Capacitor** in `frontend/android/`, configured to connect to the Flask backend on the Android Emulator host (`http://10.0.2.2:5000/api`) with microphone (`RECORD_AUDIO`) and cleartext HTTP permissions enabled.

## Option A: Build `.apk` Automatically via GitHub Actions (No Local Android Studio / JDK Needed)

1. Push the `spoken-english-app` folder as a GitHub repository.
2. Open the **Actions** tab on GitHub and run **Build Android APK** (or push to `main` / `master`).
3. Download the generated **`ai-spoken-english-debug-apk`** artifact containing `app-debug.apk`.
4. Install `app-debug.apk` on your Android Emulator (drag & drop onto the emulator or run `adb install app-debug.apk`).

*(Optional)* If you use Firebase Auth & Firestore instead of local SQLite auth, add `VITE_FIREBASE_*` values as GitHub Actions Repository Secrets before running the workflow.

## Option B: Build Locally with Android Studio

1. Open `spoken-english-app/frontend/android` in Android Studio.
2. Let Gradle sync.
3. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. The APK is generated at:
   `frontend/android/app/build/outputs/apk/debug/app-debug.apk`

## Running Backend + Connecting from Android Emulator

1. Start the Flask backend on your PC (`start_backend.bat`). It listens on `0.0.0.0:5000`.
2. Launch your Android Emulator and open **AI Spoken English**.
3. The app automatically calls `http://10.0.2.2:5000/api`, which maps directly to port `5000` on your host PC.
