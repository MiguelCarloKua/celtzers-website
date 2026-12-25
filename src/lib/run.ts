"use client";
import { getKey, getSettings } from "./prefs.ts";
import type { DigestEvent, Direction, ExtraKey, Length, Mark } from "./types.ts";

export interface MakeOrder {
  url: string;
  direction: Direction;
  length: Length;
  extras: ExtraKey[];
  marks?: (Mark | null)[];
  expect?: string;
}

/** The reader's own key goes only to this site, and only over a safe connection. */
function keyHeader(): Record<string, string> {
  const key = getKey();
  return key && (location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname)) ? { "x-lawlite-gemini-key": key } : {};
}

/** Asks for one digest and passes on each event as it arrives. It always ends with "done", "problem" or "sort", unless it is stopped. */
export async function runDigest(order: MakeOrder, on: (e: DigestEvent) => void, signal: AbortSignal): Promise<void> {
  let ended = false;
  try {
    const res = await fetch("/api/digest", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...keyHeader() },
      body: JSON.stringify(order),
      signal,
    });
    if (!res.body) throw new Error("no answer");
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let rest = "";
    for (;;) {
      const { value, done } = await reader.read();
      rest += value ?? "";
      if (done && rest) rest += "\n";
      const lines = rest.split("\n");
      rest = lines.pop()!;
      for (const l of lines) {
        if (!l.trim() || signal.aborted) continue;
        const e = JSON.parse(l) as DigestEvent;
        if (e.type === "done" || e.type === "problem" || e.type === "sort") ended = true;
        on(e);
      }
      if (done) break;
    }
    if (!ended) throw new Error("cut off");
  } catch {
    if (!signal.aborted && !ended) on({ type: "problem", kind: "half" });
  }
}

export interface Left {
  left: number;
  each: number;
  minutes: number;
  wait: number;
  ready: boolean;
}
export async function askLeft(): Promise<Left | null> {
  try {
    const res = await fetch("/api/limit", { headers: getKey() ? { "x-lawlite-own": "1" } : {}, cache: "no-store" });
    return res.ok ? ((await res.json()) as Left) : null;
  } catch {
    return null;
  }
}

export const howLong = (seconds: number) => (seconds < 90 ? "about a minute" : `about ${Math.ceil(seconds / 60)} minutes`);
export const optionsNow = () => {
  const { direction, length, extras } = getSettings();
  return { direction, length, extras };
};
