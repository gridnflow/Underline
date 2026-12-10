"use client";

import { useEffect, useState } from "react";
import LoginGate from "@/components/LoginGate";
import { useAuth } from "@/lib/auth";
import { addBook, addQuote, listBooks } from "@/lib/db";
import { Book } from "@/lib/types";

const inputCls =
  "rounded-xl border border-line bg-background p-3 text-sm outline-none transition-colors focus:border-accent";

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
      setMessage("서재에 저장했어요 ✓");
    } catch {
      setMessage("저장에 실패했어요. 다시 시도해주세요.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight md:text-3xl">
            문장 수집
          </h1>
          <div className="mt-2 h-1 w-16 rounded-full bg-gradient-to-r from-plum via-ocean to-mint" />
          <p className="mt-3 text-sm text-muted">
            오늘 책에서 만난 문장을 옮겨 적어보세요.
          </p>
        </div>
        {!localMode && (
          <button onClick={signOut} className="text-xs text-faint">
            로그아웃
          </button>
        )}
      </header>

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[1fr_320px] lg:items-start lg:gap-8">
        <div className="rounded-2xl border border-line bg-surface p-1.5 shadow-sm">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="“밑줄 치고 싶던 그 문장…”"
            rows={10}
            autoFocus
            className="w-full resize-y rounded-xl bg-transparent p-5 text-[18px] leading-relaxed outline-none placeholder:text-faint lg:min-h-[400px]"
          />
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <p className="text-xs font-semibold tracking-widest text-faint uppercase">
            기록 정보
          </p>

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
              className={`min-w-0 flex-1 ${inputCls}`}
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
              className={`w-16 ${inputCls}`}
            />
          </div>

          {showNewBook && (
            <div className="flex flex-col gap-2">
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="책 제목"
                className={inputCls}
              />
              <input
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="저자"
                className={inputCls}
              />
            </div>
          )}

          <button
            onClick={save}
            disabled={
              saving || !text.trim() || (showNewBook && !newTitle.trim())
            }
            className="rounded-xl bg-accent py-3.5 text-sm font-bold text-background shadow-sm transition-opacity hover:opacity-90 disabled:opacity-35"
          >
            {saving ? "저장 중…" : "서재에 저장"}
          </button>

          {message && (
            <p className="text-center text-sm text-muted">{message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
