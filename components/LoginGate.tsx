"use client";

import { ReactNode } from "react";
import { useAuth } from "@/lib/auth";

export default function LoginGate({ children }: { children: ReactNode }) {
  const { user, loading, signIn } = useAuth();

  if (loading) {
    return <p className="py-24 text-center text-sm text-zinc-400">불러오는 중…</p>;
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center gap-6 py-24 text-center">
        <div>
          <p className="text-3xl">📖</p>
          <h1 className="mt-3 text-xl font-bold">Underline</h1>
          <p className="mt-2 text-sm text-zinc-500">
            책에서 만난 문장을 모으고,
            <br />
            인스타그램 카드 문구로 만들어보세요.
          </p>
        </div>
        <button
          onClick={signIn}
          className="rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white dark:bg-white dark:text-zinc-900"
        >
          구글로 시작하기
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
