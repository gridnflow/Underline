"use client";

import { useEffect, useMemo, useState } from "react";
import LoginGate from "@/components/LoginGate";
import { getIdToken, useAuth } from "@/lib/auth";
import { deleteDraft, listDrafts, listQuotes, saveDraft } from "@/lib/db";
import { CardVariant, Draft, Quote, Theme } from "@/lib/types";

const TONES = ["담백하게", "따뜻하게", "에세이톤", "위트있게"];
const RANGES = [
  { label: "전체 기간", days: 0 },
  { label: "최근 7일", days: 7 },
  { label: "최근 30일", days: 30 },
];

function variantToClipboard(v: CardVariant): string {
  return [
    v.hook,
    "",
    `"${v.quote}"`,
    `— ${v.source}`,
    "",
    v.comment,
    "",
    v.hashtags.join(" "),
  ].join("\n");
}

export default function StudioPage() {
  return (
    <LoginGate>
      <Studio />
    </LoginGate>
  );
}

function Studio() {
  const { user } = useAuth();
  const uid = user!.uid;

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [days, setDays] = useState(0);
  const [since, setSince] = useState(0);
  const [bookFilter, setBookFilter] = useState("");
  const [tone, setTone] = useState(TONES[0]);
  const [generating, setGenerating] = useState(false);
  const [themes, setThemes] = useState<Theme[] | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    Promise.all([listQuotes(uid), listDrafts(uid)]).then(([qs, ds]) => {
      setQuotes(qs);
      setDrafts(ds);
    });
  }, [uid]);

  const bookTitles = useMemo(
    () => [...new Set(quotes.map((q) => q.bookTitle).filter(Boolean))] as string[],
    [quotes],
  );

  const selected = useMemo(
    () =>
      quotes.filter(
        (q) =>
          q.createdAt >= since && (!bookFilter || q.bookTitle === bookFilter),
      ),
    [quotes, since, bookFilter],
  );

  const generate = async () => {
    setGenerating(true);
    setError("");
    setThemes(null);
    try {
      const token = await getIdToken();
      const res = await fetch("/api/compose", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tone,
          quotes: selected.slice(0, 30).map((q) => ({
            text: q.text,
            bookTitle: q.bookTitle,
            author: q.author,
          })),
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setThemes(data.themes ?? []);
    } catch {
      setError("문구 생성에 실패했어요. 잠시 후 다시 시도해주세요.");
    } finally {
      setGenerating(false);
    }
  };

  const copy = async (v: CardVariant, key: string) => {
    await navigator.clipboard.writeText(variantToClipboard(v));
    setCopied(key);
    setTimeout(() => setCopied(""), 1500);
  };

  const keepDraft = async () => {
    if (!themes?.length) return;
    await saveDraft(uid, themes);
    setDrafts(await listDrafts(uid));
  };

  const removeDraft = async (id: string) => {
    await deleteDraft(uid, id);
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-bold md:text-2xl">스튜디오</h1>

      <div className="flex flex-col gap-2 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex gap-2">
          <select
            value={days}
            onChange={(e) => {
              const d = Number(e.target.value);
              setDays(d);
              setSince(d ? Date.now() - d * 86400_000 : 0);
            }}
            className="flex-1 rounded-xl border border-zinc-200 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          >
            {RANGES.map((r) => (
              <option key={r.days} value={r.days}>
                {r.label}
              </option>
            ))}
          </select>
          <select
            value={bookFilter}
            onChange={(e) => setBookFilter(e.target.value)}
            className="flex-1 rounded-xl border border-zinc-200 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          >
            <option value="">모든 책</option>
            {bookTitles.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TONES.map((t) => (
            <button
              key={t}
              onClick={() => setTone(t)}
              className={`rounded-full px-3 py-1.5 text-xs ${
                tone === t
                  ? "bg-zinc-900 font-semibold text-white dark:bg-white dark:text-zinc-900"
                  : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          onClick={generate}
          disabled={generating || selected.length === 0}
          className="mt-1 rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white disabled:opacity-40 dark:bg-white dark:text-zinc-900"
        >
          {generating
            ? "문구 만드는 중… (30초 정도 걸려요)"
            : `문장 ${selected.length}개로 카드 문구 만들기`}
        </button>
        {selected.length === 0 && (
          <p className="text-center text-xs text-zinc-400">
            선택한 조건에 해당하는 문장이 없어요.
          </p>
        )}
      </div>

      {error && <p className="text-center text-sm text-red-500">{error}</p>}

      {themes && themes.length > 0 && (
        <div className="flex flex-col gap-4">
          {themes.map((theme, ti) => (
            <section key={ti} className="flex flex-col gap-2">
              <h2 className="text-sm font-bold text-zinc-500">
                # {theme.title}
              </h2>
              <div className="flex flex-col gap-2 md:grid md:grid-cols-2 md:items-start md:gap-3">
                {theme.variants.map((v, vi) => {
                const key = `${ti}-${vi}`;
                return (
                  <article
                    key={key}
                    className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <p className="text-sm font-semibold">{v.hook}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                      &ldquo;{v.quote}&rdquo;
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">— {v.source}</p>
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
                      {v.comment}
                    </p>
                    <p className="mt-2 text-xs text-zinc-400">
                      {v.hashtags.join(" ")}
                    </p>
                    <button
                      onClick={() => copy(v, key)}
                      className="mt-3 w-full rounded-lg bg-zinc-100 py-2 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {copied === key ? "복사됐어요 ✓" : "전체 복사"}
                    </button>
                  </article>
                );
                })}
              </div>
            </section>
          ))}
          <button
            onClick={keepDraft}
            className="rounded-xl border border-zinc-300 py-3 text-sm font-semibold text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
          >
            이 결과 보관하기
          </button>
        </div>
      )}

      {drafts.length > 0 && (
        <section className="mt-2 flex flex-col gap-2">
          <h2 className="text-sm font-bold text-zinc-500">보관함</h2>
          {drafts.map((d) => (
            <details
              key={d.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <summary className="cursor-pointer text-zinc-600 dark:text-zinc-300">
                {new Date(d.createdAt).toLocaleDateString("ko-KR")} ·{" "}
                {d.themes.map((t) => t.title).join(", ")}
              </summary>
              <div className="mt-3 flex flex-col gap-3">
                {d.themes.flatMap((t, ti) =>
                  t.variants.map((v, vi) => (
                    <div
                      key={`${ti}-${vi}`}
                      className="border-t border-zinc-100 pt-3 dark:border-zinc-800"
                    >
                      <p className="font-semibold">{v.hook}</p>
                      <p className="mt-1 text-zinc-500">
                        &ldquo;{v.quote}&rdquo; — {v.source}
                      </p>
                      <button
                        onClick={() =>
                          navigator.clipboard.writeText(variantToClipboard(v))
                        }
                        className="mt-2 text-xs font-semibold text-zinc-400"
                      >
                        복사
                      </button>
                    </div>
                  )),
                )}
                <button
                  onClick={() => removeDraft(d.id)}
                  className="text-left text-xs text-red-400"
                >
                  보관함에서 삭제
                </button>
              </div>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
