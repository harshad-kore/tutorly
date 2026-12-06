/**
 * Thin Firestore wrapper – falls back to local adapter only when Firebase .env is unconfigured.
 */
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc as fbUpdateDoc,
  deleteDoc as fbDeleteDoc,
  query,
  where,
  documentId,
  type WhereFilterOp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { localDb } from './local-backend';

/* ── single doc ── */
export async function getDocument<T>(col: string, id: string): Promise<T | null> {
  if (!isFirebaseConfigured || !db) return localDb.getDocument<T>(col, id);
  const snap = await getDoc(doc(db, col, id));
  return snap.exists() ? (snap.data() as T) : null;
}

export async function setDocument<T extends object>(
  col: string,
  id: string,
  data: T,
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    localDb.setDocument(col, id, data);
    return;
  }
  await setDoc(doc(db, col, id), data as Record<string, unknown>);
}

export async function updateDocument<T extends object>(
  col: string,
  id: string,
  partial: Partial<T>,
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    localDb.updateDocument<T>(col, id, partial);
    return;
  }
  await fbUpdateDoc(doc(db, col, id), partial as Record<string, unknown>);
}

export async function deleteDocument(col: string, id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    localDb.deleteDocument(col, id);
    return;
  }
  await fbDeleteDoc(doc(db, col, id));
}

/* ── full collection ── */
export async function getAllDocuments<T>(col: string): Promise<T[]> {
  if (!isFirebaseConfigured || !db) return localDb.getAllDocuments<T>(col);
  const snap = await getDocs(collection(db, col));
  return snap.docs.map((d) => d.data() as T);
}

/* ── filtered query ── */
export async function queryDocuments<T extends Record<string, any>>(
  col: string,
  field: string,
  op: WhereFilterOp,
  value: unknown,
): Promise<T[]> {
  if (!isFirebaseConfigured || !db) return localDb.queryDocuments<T>(col, field, op, value);
  if (op === 'in' && Array.isArray(value)) {
    const valid = value.filter((v) => v !== '' && v != null);
    if (valid.length === 0) return [];
    const results: T[] = [];
    for (let i = 0; i < valid.length; i += 30) {
      const q = query(collection(db, col), where(field, 'in', valid.slice(i, i + 30)));
      const snap = await getDocs(q);
      snap.docs.forEach((d) => results.push(d.data() as T));
    }
    return results;
  }
  const q = query(collection(db, col), where(field, op, value));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as T);
}

/* ── compound query (two equality filters) ── */
export async function queryDocuments2<T extends Record<string, any>>(
  col: string,
  f1: string,
  v1: unknown,
  f2: string,
  v2: unknown,
): Promise<T[]> {
  if (!isFirebaseConfigured || !db) return localDb.queryDocuments2<T>(col, f1, v1, f2, v2);
  const q = query(
    collection(db, col),
    where(f1, '==', v1),
    where(f2, '==', v2),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as T);
}

/* ── get docs by IDs (batched) ── */
export async function getDocumentsByIds<T>(col: string, ids: string[]): Promise<T[]> {
  const validIds = ids.map((id) => id.trim()).filter(Boolean);
  if (validIds.length === 0) return [];
  if (!isFirebaseConfigured || !db) return localDb.getDocumentsByIds<T>(col, validIds);
  const batches: string[][] = [];
  for (let i = 0; i < validIds.length; i += 30) {
    batches.push(validIds.slice(i, i + 30));
  }
  const results: T[] = [];
  for (const batch of batches) {
    const q = query(collection(db, col), where(documentId(), 'in', batch));
    const snap = await getDocs(q);
    snap.docs.forEach((d) => results.push(d.data() as T));
  }
  return results;
}

/* ── check if doc exists ── */
export async function docExists(col: string, id: string): Promise<boolean> {
  if (!isFirebaseConfigured || !db) return localDb.docExists(col, id);
  const snap = await getDoc(doc(db, col, id));
  return snap.exists();
}
