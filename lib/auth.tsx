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
import { LOCAL_MODE } from "./config";
import { getFirebaseAuth } from "./firebase";

// NEXT_PUBLIC_* 값은 빌드 시점에 인라인된다. 비어 있으면 Firebase를 아예 건드리지 않는다
// (빈 키로 초기화하면 auth/invalid-api-key 예외로 앱 전체가 죽는다).
export const firebaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
);

// 로컬 모드: 로그인 없이 고정 사용자로 동작 (개인용)
const LOCAL_USER = { uid: "local" } as User;

type AuthState = {
  user: User | null;
  loading: boolean;
  configured: boolean;
  localMode: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  user: LOCAL_MODE ? LOCAL_USER : null,
  loading: false,
  configured: true,
  localMode: LOCAL_MODE,
  signIn: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(LOCAL_MODE ? LOCAL_USER : null);
  const [loading, setLoading] = useState(!LOCAL_MODE && firebaseConfigured);

  useEffect(() => {
    if (LOCAL_MODE || !firebaseConfigured) return;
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
    if (LOCAL_MODE || !firebaseConfigured) return;
    await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
  };

  const signOut = async () => {
    if (LOCAL_MODE || !firebaseConfigured) return;
    await fbSignOut(getFirebaseAuth());
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        configured: LOCAL_MODE || firebaseConfigured,
        localMode: LOCAL_MODE,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export async function getIdToken(): Promise<string | null> {
  if (LOCAL_MODE || !firebaseConfigured) return null;
  const user = getFirebaseAuth().currentUser;
  return user ? user.getIdToken() : null;
}
