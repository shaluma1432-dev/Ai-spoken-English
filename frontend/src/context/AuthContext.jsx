import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth, isFirebaseConfigured } from "../firebase";
import { apiService, LOCAL_TOKEN_KEY } from "../services/apiService";
import {
  createUserProfile,
  ensureUserProfile,
  getUserProfile,
  updateUserProfile,
} from "../services/firestoreService";

const AuthContext = createContext(null);

function profileToUser(prof) {
  if (!prof) return null;
  return {
    uid: prof.uid || prof.id,
    email: prof.email,
    displayName: prof.fullName,
    isLocalAuth: true,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        setUser(firebaseUser);
        if (firebaseUser) {
          try {
            const prof = await ensureUserProfile(firebaseUser);
            setProfile(prof);
          } catch (err) {
            console.error("Failed to load Firestore profile:", err);
            setProfile({
              fullName: firebaseUser.displayName || "Learner",
              email: firebaseUser.email || "",
              level: "Intermediate",
              streak: 1,
              xp: 0,
              stats: {},
            });
          }
        } else {
          setProfile(null);
        }
        setLoading(false);
      });
      return () => unsubscribe();
    }

    // Local SQLite Auth session restoration when Firebase .env is not configured
    const existingToken = localStorage.getItem(LOCAL_TOKEN_KEY);
    if (!existingToken) {
      setLoading(false);
      return;
    }

    apiService
      .localGetProfile()
      .then((res) => {
        setProfile(res.profile);
        setUser(profileToUser(res.profile));
      })
      .catch(() => {
        localStorage.removeItem(LOCAL_TOKEN_KEY);
        setUser(null);
        setProfile(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const refreshProfile = async () => {
    if (!user) return null;
    const latest = await getUserProfile(user.uid);
    if (latest) {
      setProfile(latest);
      if (!isFirebaseConfigured) {
        setUser(profileToUser(latest));
      }
    }
    return latest;
  };

  const register = async ({ fullName, email, password }) => {
    if (isFirebaseConfigured && auth) {
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      await updateProfile(credential.user, { displayName: fullName.trim() });
      const createdProfile = await createUserProfile(credential.user.uid, {
        fullName: fullName.trim(),
        email: email.trim(),
      });
      setProfile(createdProfile);
      return credential.user;
    }

    const res = await apiService.localRegister({ fullName, email, password });
    localStorage.setItem(LOCAL_TOKEN_KEY, res.token);
    setProfile(res.profile);
    const localUser = profileToUser(res.profile);
    setUser(localUser);
    return localUser;
  };

  const login = async ({ email, password }) => {
    if (isFirebaseConfigured && auth) {
      const credential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      const prof = await ensureUserProfile(credential.user);
      setProfile(prof);
      return credential.user;
    }

    const res = await apiService.localLogin({ email, password });
    localStorage.setItem(LOCAL_TOKEN_KEY, res.token);
    setProfile(res.profile);
    const localUser = profileToUser(res.profile);
    setUser(localUser);
    return localUser;
  };

  const resetPassword = async (email, newPassword = null) => {
    if (isFirebaseConfigured && auth) {
      await sendPasswordResetEmail(auth, email.trim());
      return { emailSent: true };
    }
    return apiService.localResetPassword({ email, newPassword });
  };

  const saveAccountProfile = async (updates) => {
    if (!user) throw new Error("Not authenticated.");
    if (isFirebaseConfigured && auth?.currentUser && updates.fullName) {
      await updateProfile(auth.currentUser, {
        displayName: updates.fullName.trim(),
      });
    }
    const updated = await updateUserProfile(user.uid, updates);
    setProfile(updated);
    if (!isFirebaseConfigured) {
      setUser(profileToUser(updated));
    }
    return updated;
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    localStorage.removeItem(LOCAL_TOKEN_KEY);
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        setProfile,
        loading,
        isFirebaseConfigured,
        register,
        login,
        resetPassword,
        saveAccountProfile,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
