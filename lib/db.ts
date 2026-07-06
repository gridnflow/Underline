import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { getDb } from "./firebase";
import { Book, Draft, Quote, Theme } from "./types";

function col(uid: string, name: string) {
  return collection(getDb(), "users", uid, name);
}

// ---- books ----

export async function listBooks(uid: string): Promise<Book[]> {
  const snap = await getDocs(query(col(uid, "books"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Book);
}

export async function addBook(
  uid: string,
  title: string,
  author?: string,
): Promise<Book> {
  const data = { title, author: author ?? "", createdAt: Date.now() };
  const ref = await addDoc(col(uid, "books"), data);
  return { id: ref.id, ...data };
}

// ---- quotes ----

export async function listQuotes(uid: string): Promise<Quote[]> {
  const snap = await getDocs(query(col(uid, "quotes"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Quote);
}

export async function addQuote(
  uid: string,
  data: Omit<Quote, "id" | "createdAt">,
): Promise<Quote> {
  const payload = { ...data, createdAt: Date.now() };
  const ref = await addDoc(col(uid, "quotes"), payload);
  return { id: ref.id, ...payload };
}

export async function deleteQuote(uid: string, id: string) {
  await deleteDoc(doc(getDb(), "users", uid, "quotes", id));
}

// ---- drafts (생성된 카드 문구 보관) ----

export async function listDrafts(uid: string): Promise<Draft[]> {
  const snap = await getDocs(query(col(uid, "drafts"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Draft);
}

export async function saveDraft(uid: string, themes: Theme[]): Promise<Draft> {
  const data = { themes, createdAt: Date.now() };
  const ref = await addDoc(col(uid, "drafts"), data);
  return { id: ref.id, ...data };
}

export async function deleteDraft(uid: string, id: string) {
  await deleteDoc(doc(getDb(), "users", uid, "drafts", id));
}
