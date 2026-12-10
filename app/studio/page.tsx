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

const selectCls =
  "flex-1 rounded-xl border border-line bg-background p-2.5 text-sm outline-none";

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
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-bold text-2xl tracking-tight md:text-3xl">
          스튜디오
        </h1>
        <div className="mt-2 h-1 w-16 rounded-full bg-gradient-to-r from-plum via-ocean to-mint" />
        <p className="mt-3 text-sm text-muted">
          모아둔 문장을 인스타그램 카드 문구로 엮어드립니다.
        </p>
      </header>

      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm md:max-w-2xl">
        <div className="flex gap-2">
          <select
            value={days}
            onChange={(e) => {
              const d = Number(e.target.value);
              setDays(d);
              setSince(d ? Date.now() - d * 86400_000 : 0);
            }}
            className={selectCls}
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
            className={selectCls}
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
              className={`rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                tone === t
                  ? "bg-accent font-bold text-background"
                  : "bg-foreground/5 text-muted hover:bg-foreground/10"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          onClick={generate}
          disabled={generating || selected.length === 0}
          className="rounded-xl bg-accent py-3.5 text-sm font-bold text-background shadow-sm transition-opacity hover:opacity-90 disabled:opacity-35"
        >
          {generating
            ? "문구 만드는 중… (30초 정도 걸려요)"
            : `문장 ${selected.length}개로 카드 문구 만들기`}
        </button>
        {selected.length === 0 && (
          <p className="text-center text-xs text-faint">
            선택한 조건에 해당하는 문장이 없어요.
          </p>
        )}
      </div>

      {error && <p className="text-center text-sm text-red-400">{error}</p>}

      {themes && themes.length > 0 && (
        <div className="flex flex-col gap-6">
          {themes.map((theme, ti) => (
            <section key={ti} className="flex flex-col gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-muted">
                <span className="h-px w-5 bg-accent" />
                {theme.title}
              </h2>
              <div className="flex flex-col gap-3 md:grid md:grid-cols-2 md:items-start md:gap-4">
                {theme.variants.map((v, vi) => {
                  const key = `${ti}-${vi}`;
                  return (
                    <article
                      key={key}
                      className="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-sm"
                    >
                      <p className="font-bold text-xl leading-snug">
                        {v.hook}
                      </p>
                      <p className="mt-4 text-[17px] leading-relaxed whitespace-pre-wrap text-foreground/85 italic">
                        &ldquo;{v.quote}&rdquo;
                      </p>
                      <p className="mt-2 text-xs text-muted">— {v.source}</p>
                      <div className="my-4 h-px w-10 bg-accent/70" />
                      <p className="text-sm leading-relaxed text-foreground/80">
                        {v.comment}
                      </p>
                      <p className="mt-3 text-xs leading-relaxed text-accent/80">
                        {v.hashtags.join(" ")}
                      </p>
                      <button
                        onClick={() => copy(v, key)}
                        className="mt-4 rounded-lg border border-line py-2 text-xs font-semibold text-muted transition-colors hover:border-accent hover:text-accent"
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
            className="rounded-xl border border-line py-3 text-sm font-semibold text-muted transition-colors hover:border-accent hover:text-accent md:max-w-2xl"
          >
            이 결과 보관하기
          </button>
        </div>
      )}

      {drafts.length > 0 && (
        <section className="mt-2 flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-muted">
            <span className="h-px w-5 bg-accent" />
            보관함
          </h2>
          {drafts.map((d) => (
            <details
              key={d.id}
              className="rounded-2xl border border-line bg-surface p-5 text-sm md:max-w-2xl"
            >
              <summary className="cursor-pointer text-muted">
                {new Date(d.createdAt).toLocaleDateString("ko-KR")} ·{" "}
                {d.themes.map((t) => t.title).join(", ")}
              </summary>
              <div className="mt-4 flex flex-col gap-4">
                {d.themes.flatMap((t, ti) =>
                  t.variants.map((v, vi) => (
                    <div
                      key={`${ti}-${vi}`}
                      className="border-t border-line pt-4"
                    >
                      <p className="font-bold">{v.hook}</p>
                      <p className="mt-1 text-muted italic">
                        &ldquo;{v.quote}&rdquo; — {v.source}
                      </p>
                      <button
                        onClick={() =>
                          navigator.clipboard.writeText(variantToClipboard(v))
                        }
                        className="mt-2 text-xs font-semibold text-accent/80"
                      >
                        복사
                      </button>
                    </div>
                  )),
                )}
                <button
                  onClick={() => removeDraft(d.id)}
                  className="text-left text-xs text-red-400/80"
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
