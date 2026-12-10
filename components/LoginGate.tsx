"use client";

import { ReactNode, useState } from "react";
import { useAuth } from "@/lib/auth";

export default function LoginGate({ children }: { children: ReactNode }) {
  const { user, loading, configured, signIn } = useAuth();
  const [authError, setAuthError] = useState("");

  const handleSignIn = async () => {
    setAuthError("");
    try {
      await signIn();
    } catch (err) {
      const code =
        err instanceof Error && "code" in err
          ? String((err as { code: string }).code)
          : String(err);
      setAuthError(code);
    }
  };

  if (!configured) {
    return (
      <div className="flex flex-col items-center gap-5 py-20 text-center">
        <p className="text-3xl">🔧</p>
        <h1 className="text-xl font-bold">셋업이 필요해요</h1>
        <div className="max-w-sm rounded-2xl border border-line bg-surface p-5 text-left text-sm leading-relaxed text-muted">
          <p className="font-semibold text-foreground">
            .env.local에 키를 채우고 다시 빌드해주세요:
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>
              Firebase 콘솔에서 프로젝트 생성 → 웹 앱 등록 →{" "}
              <code className="text-xs">NEXT_PUBLIC_FIREBASE_*</code> 값 복사
            </li>
            <li>
              OpenAI API 키 발급 →{" "}
              <code className="text-xs">OPENAI_API_KEY</code>
            </li>
            <li>
              <code className="text-xs">npm run electron:build</code> 후 앱 교체
            </li>
          </ol>
          <p className="mt-3 text-xs text-faint">
            자세한 순서는 README.md에 있습니다.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <p className="py-24 text-center text-sm text-faint">불러오는 중…</p>;
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center gap-6 py-24 text-center">
        <div>
          <p className="text-3xl">📖</p>
          <h1 className="font-bold mt-3 text-2xl">Underline</h1>
          <p className="mt-2 text-sm text-muted">
            책에서 만난 문장을 모으고,
            <br />
            인스타그램 카드 문구로 만들어보세요.
          </p>
        </div>
        <button
          onClick={handleSignIn}
          className="rounded-full bg-accent px-7 py-3 text-sm font-bold text-background"
        >
          구글로 시작하기
        </button>
        {authError && (
          <p className="max-w-xs text-xs leading-relaxed text-red-500">
            로그인 실패: <code>{authError}</code>
            {authError.includes("unauthorized-domain") && (
              <>
                <br />
                Firebase 콘솔 → Authentication → 설정 → 승인된 도메인에
                현재 도메인을 추가해주세요.
              </>
            )}
            {authError.includes("operation-not-allowed") && (
              <>
                <br />
                Firebase 콘솔 → Authentication → 로그인 방법에서 Google을
                활성화해주세요.
              </>
            )}
          </p>
        )}
      </div>
    );
  }

  return <>{children}</>;
}
