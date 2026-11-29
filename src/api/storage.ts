/**
 * Thin persistence layer over localStorage.
 * Every function is sync now; swap for fetch()/axios later.
 */

const PREFIX = 'tutorly_';

function key(collection: string) {
  return `${PREFIX}${collection}`;
}

export function loadCollection<T>(collection: string): T[] {
  try {
    const raw = localStorage.getItem(key(collection));
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

export function saveCollection<T>(collection: string, data: T[]): void {
  localStorage.setItem(key(collection), JSON.stringify(data));
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function now(): string {
  return new Date().toISOString();
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
