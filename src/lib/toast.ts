"use client";
import { useSyncExternalStore } from "react";

export interface Toast {
  text: string;
  undo?: () => void;
}
let now: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const set = (t: Toast | null) => {
  now = t;
  listeners.forEach((l) => l());
};

/** A short message at the bottom of the screen. With `undo` it stays until the next one, or until it is closed. */
export function say(text: string, undo?: () => void) {
  clearTimeout(timer);
  set({ text, undo });
  if (!undo) timer = setTimeout(() => set(null), 5000);
}
export const hush = () => (clearTimeout(timer), set(null));
export const useToast = () =>
  useSyncExternalStore(
    (fn) => (listeners.add(fn), () => void listeners.delete(fn)),
    () => now,
    () => null
  );
