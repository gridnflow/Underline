"use client";

import { useEffect, useState } from "react";
import LoginGate from "@/components/LoginGate";
import { useAuth } from "@/lib/auth";
import { addBook, addQuote, listBooks } from "@/lib/db";
import { Book } from "@/lib/types";

export default function CapturePage() {
  return (
    <LoginGate>
      <CaptureForm />
    </LoginGate>
  );
}

function CaptureForm() {
  const { user, signOut, localMode } = useAuth();
  const uid = user!.uid;

  const [text, setText] = useState("");
  const [page, setPage] = useState("");
  const [books, setBooks] = useState<Book[]>([]);
  const [bookId, setBookId] = useState("");
  const [showNewBook, setShowNewBook] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    listBooks(uid).then((list) => {
      setBooks(list);
      // 최근 등록한 책을 기본 선택 (지금 읽는 책일 확률이 높음)
      setBookId((prev) => prev || list[0]?.id || "");
    });
  }, [uid]);

  const save = async () => {
    if (!text.trim()) return;
    setSaving(true);
    setMessage("");
    try {
      let book = books.find((b) => b.id === bookId);
      if (showNewBook && newTitle.trim()) {
        book = await addBook(uid, newTitle.trim(), newAuthor.trim());
        setBooks((prev) => [book!, ...prev]);
        setShowNewBook(false);
        setNewTitle("");
        setNewAuthor("");
        setBookId(book.id);
      }
      await addQuote(uid, {
        text: text.trim(),
        bookId: book?.id,
        bookTitle: book?.title,
        author: book?.author,
        page: page.trim(),
      });
      setText("");
      setPage("");
      setMessage("저장했어요 ✓");
    } catch {
      setMessage("저장에 실패했어요. 다시 시도해주세요.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-bold md:text-2xl">문장 수집</h1>
        {!localMode && (
          <button onClick={signOut} className="text-xs text-zinc-400">
            로그아웃
          </button>
        )}
      </header>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_320px] lg:items-start lg:gap-6">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="책에서 만난 문장을 입력하거나 붙여넣으세요"
          rows={8}
          autoFocus
          className="w-full resize-y rounded-xl border border-zinc-200 bg-white p-4 text-sm leading-relaxed outline-none focus:border-zinc-400 lg:min-h-[420px] dark:border-zinc-800 dark:bg-zinc-900"
        />

        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            <select
              value={showNewBook ? "__new__" : bookId}
              onChange={(e) => {
                if (e.target.value === "__new__") setShowNewBook(true);
                else {
                  setShowNewBook(false);
                  setBookId(e.target.value);
                }
              }}
              className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value="">책 선택 안 함</option>
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                  {b.author ? ` — ${b.author}` : ""}
                </option>
              ))}
              <option value="__new__">＋ 새 책 추가</option>
            </select>
            <input
              value={page}
              onChange={(e) => setPage(e.target.value)}
              placeholder="p."
              className="w-20 rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>

          {showNewBook && (
            <div className="flex flex-col gap-2">
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="책 제목"
                className="rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-900"
              />
              <input
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="저자"
                className="rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          )}

          <button
            onClick={save}
            disabled={
              saving || !text.trim() || (showNewBook && !newTitle.trim())
            }
            className="rounded-xl bg-zinc-900 py-3.5 text-sm font-semibold text-white disabled:opacity-40 dark:bg-white dark:text-zinc-900"
          >
            {saving ? "저장 중…" : "저장하기"}
          </button>

          {message && (
            <p className="text-center text-sm text-zinc-500">{message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
