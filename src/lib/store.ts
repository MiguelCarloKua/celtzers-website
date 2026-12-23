"use client";
import { useSyncExternalStore } from "react";
import type { Digest } from "./types";

const KEY = "lawlite.digests.v1";
const EMPTY: Digest[] = [];
let raw: string | null = null;
let cache: Digest[] = EMPTY;
const listeners = new Set<() => void>();

function read(): Digest[] {
  let now: string | null = null;
  try {
    now = localStorage.getItem(KEY);
  } catch {
    return cache; // Storage is blocked. Keep what this visit made.
  }
  if (now === raw) return cache;
  raw = now;
  try {
    const list = JSON.parse(now ?? "[]");
    cache = Array.isArray(list) ? list.filter((d) => d?.id && d?.parts && d?.meta) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

/** Returns false when the browser would not keep it (full or blocked). */
function write(list: Digest[]): boolean {
  let kept = true;
  try {
    raw = JSON.stringify(list);
    localStorage.setItem(KEY, raw);
  } catch {
    kept = false;
    try {
      raw = localStorage.getItem(KEY);
    } catch {}
  }
  cache = list;
  listeners.forEach((l) => l());
  return kept;
}

export const saveDigest = (d: Digest) => write([d, ...read().filter((x) => x.id !== d.id)]);
export const updateDigest = (d: Digest) => write(read().map((x) => (x.id === d.id ? d : x)));
export const removeDigest = (id: string) => write(read().filter((x) => x.id !== id));
export function putBack(d: Digest, at: number) {
  const list = [...read()];
  list.splice(at, 0, d);
  return write(list);
}

function subscribe(fn: () => void) {
  const other = (e: StorageEvent) => {
    if (e.key === KEY) fn();
  };
  listeners.add(fn);
  window.addEventListener("storage", other);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", other);
  };
}

/** undefined until the browser has loaded what it saved. */
export function useDigests(): Digest[] | undefined {
  return useSyncExternalStore<Digest[] | undefined>(subscribe, read, () => undefined);
}
