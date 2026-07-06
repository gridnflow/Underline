"use client";

import { useEffect, useMemo, useState } from "react";
import LoginGate from "@/components/LoginGate";
import { useAuth } from "@/lib/auth";
import { deleteQuote, listQuotes } from "@/lib/db";
import { Quote } from "@/lib/types";

export default function LibraryPage() {
  return (
    <LoginGate>
      <Library />
    </LoginGate>
  );
}

function Library() {
  const { user } = useAuth();
  const uid = user!.uid;

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [bookFilter, setBookFilter] = useState("");

  useEffect(() => {
    let cancelled = false;
    listQuotes(uid).then((qs) => {
      if (cancelled) return;
      setQuotes(qs);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const bookTitles = useMemo(
    () => [...new Set(quotes.map((q) => q.bookTitle).filter(Boolean))] as string[],
    [quotes],
  );

  const filtered = quotes.filter(
    (q) =>
      (!bookFilter || q.bookTitle === bookFilter) &&
      (!search || q.text.includes(search) || q.bookTitle?.includes(search)),
  );

  const remove = async (id: string) => {
    if (!confirm("이 문장을 삭제할까요?")) return;
    await deleteQuote(uid, id);
    setQuotes((prev) => prev.filter((q) => q.id !== id));
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-cute text-2xl tracking-tight md:text-3xl">
          서재
        </h1>
        <div className="mt-2 h-1 w-12 rounded-full bg-accent" />
        <p className="mt-3 text-sm text-muted">
          지금까지 모은 문장 {quotes.length}개
        </p>
      </header>

      <div className="flex gap-2 md:max-w-xl">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="문장 검색"
          className="flex-1 rounded-xl border border-line bg-surface p-3 text-sm outline-none transition-colors focus:border-accent"
        />
        <select
          value={bookFilter}
          onChange={(e) => setBookFilter(e.target.value)}
          className="max-w-[40%] rounded-xl border border-line bg-surface p-3 text-sm outline-none"
        >
          <option value="">모든 책</option>
          {bookTitles.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="py-16 text-center text-sm text-faint">불러오는 중…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line py-16 text-center">
          <p className="text-2xl">📖</p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            아직 저장된 문장이 없어요.
            <br />
            수집 탭에서 첫 문장을 남겨보세요.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-4 md:grid md:grid-cols-2 md:items-start xl:grid-cols-3">
          {filtered.map((q) => (
            <li
              key={q.id}
              className="group relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <span className="quote-serif pointer-events-none absolute -top-1 right-3 text-6xl leading-none text-accent/15 select-none">
                &rdquo;
              </span>
              <p className="quote-serif text-[18px] leading-relaxed whitespace-pre-wrap">
                {q.text}
              </p>
              <div className="mt-4 border-t border-line pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">
                    {q.bookTitle ? (
                      <>
                        {q.author && `${q.author}, `}
                        <span className="quote-serif">《{q.bookTitle}》</span>
                        {q.page && ` · p.${q.page}`}
                      </>
                    ) : (
                      new Date(q.createdAt).toLocaleDateString("ko-KR")
                    )}
                  </span>
                  <button
                    onClick={() => remove(q.id)}
                    className="text-faint opacity-0 transition-opacity group-hover:opacity-100 hover:text-red-400"
                  >
                    삭제
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
