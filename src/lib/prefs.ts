"use client";
// Settings are small and are needed before the page is drawn, so they stay in localStorage. public/look.js reads the same key.
import { useSyncExternalStore } from "react";
import { DEFAULTS, mendSettings, type Settings } from "./settings.ts";

const KEY = "lawlite.settings.v1";
const listeners = new Set<() => void>();
let raw: string | null | undefined;
let now: Settings = DEFAULTS;
let kept = true;

export function getSettings(): Settings {
  let text: string | null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    return now;
  }
  if (!kept || text === raw) return now;
  raw = text;
  try {
    now = mendSettings(JSON.parse(text ?? "{}"));
  } catch {
    now = DEFAULTS;
  }
  return now;
}

/** Returns false when the browser would not keep it. It still counts for this visit. */
export function setSettings(patch: Partial<Settings>): boolean {
  now = { ...getSettings(), ...patch };
  try {
    raw = JSON.stringify(now);
    localStorage.setItem(KEY, raw);
    kept = true;
  } catch {
    kept = false;
  }
  applyLook(now);
  listeners.forEach((l) => l());
  return kept;
}

export function applyLook(s: Settings) {
  const root = document.documentElement;
  root.dataset.theme = s.theme === "device" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : s.theme;
  root.dataset.size = s.size;
  root.dataset.font = s.font;
  root.dataset.motion = s.motion;
}

function subscribe(fn: () => void) {
  const other = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    applyLook(getSettings());
    fn();
  };
  listeners.add(fn);
  window.addEventListener("storage", other);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", other);
  };
}
export const useSettings = () => useSyncExternalStore(subscribe, getSettings, () => DEFAULTS);

export const lessMotion = () => getSettings().motion === "less" || matchMedia("(prefers-reduced-motion: reduce)").matches;

// The reader's own Gemini key. It is kept apart from the settings, so it never ends up in a backup.
const KEY_KEY = "lawlite.key.v1";
export const goodKey = (k: string) => /^[\w-]{20,120}$/.test(k);
let keyNow: string | null = null;
export function getKey(): string | null {
  try {
    keyNow = localStorage.getItem(KEY_KEY);
  } catch {}
  return keyNow;
}
export function setKey(k: string | null) {
  keyNow = k;
  try {
    if (k) localStorage.setItem(KEY_KEY, k);
    else localStorage.removeItem(KEY_KEY);
  } catch {}
  listeners.forEach((l) => l());
}
export const useKey = () => useSyncExternalStore(subscribe, getKey, () => null);
