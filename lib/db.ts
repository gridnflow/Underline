import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { LOCAL_MODE } from "./config";
import { getDb } from "./firebase";
import { Book, Draft, Quote, Theme } from "./types";

// ─────────────────────────────────────────────
// 로컬 모드 저장소 (localStorage — Electron userData에 영구 보관)
// ─────────────────────────────────────────────

function lsRead<T>(key: string): T[] {
  if (typeof localStorage === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]") as T[];
  } catch {
    return [];
  }
}

function lsWrite<T>(key: string, items: T[]) {
  localStorage.setItem(key, JSON.stringify(items));
}

function lsAdd<T extends { id: string }>(key: string, item: T): T {
  lsWrite(key, [item, ...lsRead<T>(key)]);
  return item;
}

function lsRemove(key: string, id: string) {
  lsWrite(
    key,
    lsRead<{ id: string }>(key).filter((x) => x.id !== id),
  );
}

const K = { books: "ul_books", quotes: "ul_quotes", drafts: "ul_drafts" };

// ─────────────────────────────────────────────
// Firestore (LOCAL_MODE가 아닐 때만 사용)
// ─────────────────────────────────────────────

function col(uid: string, name: string) {
  return collection(getDb(), "users", uid, name);
}

// ---- books ----

export async function listBooks(uid: string): Promise<Book[]> {
  if (LOCAL_MODE) return lsRead<Book>(K.books);
  const snap = await getDocs(query(col(uid, "books"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Book);
}

export async function addBook(
  uid: string,
  title: string,
  author?: string,
): Promise<Book> {
  const data = { title, author: author ?? "", createdAt: Date.now() };
  if (LOCAL_MODE) return lsAdd(K.books, { id: crypto.randomUUID(), ...data });
  const ref = await addDoc(col(uid, "books"), data);
  return { id: ref.id, ...data };
}

// ---- quotes ----

export async function listQuotes(uid: string): Promise<Quote[]> {
  if (LOCAL_MODE) return lsRead<Quote>(K.quotes);
  const snap = await getDocs(query(col(uid, "quotes"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Quote);
}

export async function addQuote(
  uid: string,
  data: Omit<Quote, "id" | "createdAt">,
): Promise<Quote> {
  const payload = { ...data, createdAt: Date.now() };
  if (LOCAL_MODE) return lsAdd(K.quotes, { id: crypto.randomUUID(), ...payload });
  const ref = await addDoc(col(uid, "quotes"), payload);
  return { id: ref.id, ...payload };
}

export async function deleteQuote(uid: string, id: string) {
  if (LOCAL_MODE) return lsRemove(K.quotes, id);
  await deleteDoc(doc(getDb(), "users", uid, "quotes", id));
}

// ---- drafts (생성된 카드 문구 보관) ----

export async function listDrafts(uid: string): Promise<Draft[]> {
  if (LOCAL_MODE) return lsRead<Draft>(K.drafts);
  const snap = await getDocs(query(col(uid, "drafts"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Draft);
}

export async function saveDraft(uid: string, themes: Theme[]): Promise<Draft> {
  const data = { themes, createdAt: Date.now() };
  if (LOCAL_MODE) return lsAdd(K.drafts, { id: crypto.randomUUID(), ...data });
  const ref = await addDoc(col(uid, "drafts"), data);
  return { id: ref.id, ...data };
}

export async function deleteDraft(uid: string, id: string) {
  if (LOCAL_MODE) return lsRemove(K.drafts, id);
  await deleteDoc(doc(getDb(), "users", uid, "drafts", id));
}
