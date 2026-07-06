"use client";

import { useEffect, useRef, useState } from "react";
import LoginGate from "@/components/LoginGate";
import { getIdToken, useAuth } from "@/lib/auth";
import { addBook, addQuote, listBooks } from "@/lib/db";
import { Book } from "@/lib/types";

/** 사진을 긴 변 1600px JPEG로 줄여 base64로 반환 (업로드 크기·비용 절감) */
async function resizeToBase64(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
  return dataUrl.split(",")[1];
}

export default function CapturePage() {
  return (
    <LoginGate>
      <CaptureForm />
    </LoginGate>
  );
}

function CaptureForm() {
  const { user, signOut } = useAuth();
  const uid = user!.uid;

  const [text, setText] = useState("");
  const [page, setPage] = useState("");
  const [books, setBooks] = useState<Book[]>([]);
  const [bookId, setBookId] = useState("");
  const [showNewBook, setShowNewBook] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listBooks(uid).then((list) => {
      setBooks(list);
      // 최근 등록한 책을 기본 선택 (지금 읽는 책일 확률이 높음)
      setBookId((prev) => prev || list[0]?.id || "");
    });
  }, [uid]);

  const onPhoto = async (file: File) => {
    setExtracting(true);
    setMessage("");
    try {
      const image = await resizeToBase64(file);
      const token = await getIdToken();
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ image, mimeType: "image/jpeg" }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { text: extracted } = await res.json();
      setText((prev) => (prev ? `${prev}\n${extracted}` : extracted));
    } catch {
      setMessage("사진에서 텍스트를 추출하지 못했어요. 다시 시도해주세요.");
    } finally {
      setExtracting(false);
    }
  };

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
        <h1 className="text-lg font-bold">문장 수집</h1>
        <button onClick={signOut} className="text-xs text-zinc-400">
          로그아웃
        </button>
      </header>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPhoto(f);
          e.target.value = "";
        }}
      />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={extracting}
        className="rounded-2xl border-2 border-dashed border-zinc-300 py-6 text-sm font-medium text-zinc-500 active:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:active:bg-zinc-900"
      >
        {extracting ? "텍스트 추출 중…" : "📷 책 페이지 찍어서 추출하기"}
      </button>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="또는 문장을 직접 입력·붙여넣기"
        rows={6}
        className="w-full resize-y rounded-xl border border-zinc-200 bg-white p-3 text-sm leading-relaxed outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
      />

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
          className="flex-1 rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-900"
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
        <div className="flex gap-2">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="책 제목"
            className="flex-1 rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-900"
          />
          <input
            value={newAuthor}
            onChange={(e) => setNewAuthor(e.target.value)}
            placeholder="저자"
            className="w-28 rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-900"
          />
        </div>
      )}

      <button
        onClick={save}
        disabled={saving || !text.trim() || (showNewBook && !newTitle.trim())}
        className="rounded-xl bg-zinc-900 py-3.5 text-sm font-semibold text-white disabled:opacity-40 dark:bg-white dark:text-zinc-900"
      >
        {saving ? "저장 중…" : "저장하기"}
      </button>

      {message && (
        <p className="text-center text-sm text-zinc-500">{message}</p>
      )}
    </div>
  );
}
