"use client";

import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
} from "firebase/auth";
import {
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { getFirebaseAuth } from "./firebase";

// NEXT_PUBLIC_* 값은 빌드 시점에 인라인된다. 비어 있으면 Firebase를 아예 건드리지 않는다
// (빈 키로 초기화하면 auth/invalid-api-key 예외로 앱 전체가 죽는다).
export const firebaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
);

type AuthState = {
  user: User | null;
  loading: boolean;
  configured: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  configured: firebaseConfigured,
  signIn: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(firebaseConfigured);

  useEffect(() => {
    if (!firebaseConfigured) return;
    try {
      return onAuthStateChanged(getFirebaseAuth(), (u) => {
        setUser(u);
        setLoading(false);
      });
    } catch (err) {
      console.error("Firebase init failed:", err);
      setLoading(false);
    }
  }, []);

  const signIn = async () => {
    if (!firebaseConfigured) return;
    await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
  };

  const signOut = async () => {
    if (!firebaseConfigured) return;
    await fbSignOut(getFirebaseAuth());
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, configured: firebaseConfigured, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export async function getIdToken(): Promise<string | null> {
  if (!firebaseConfigured) return null;
  const user = getFirebaseAuth().currentUser;
  return user ? user.getIdToken() : null;
}
