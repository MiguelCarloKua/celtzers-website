"use client";
// Makes several digests, one after another. It lives outside any page, so moving around the site does not stop it.
import { useSyncExternalStore } from "react";
import { caseName } from "./format.ts";
import { howLong, optionsNow, runDigest } from "./run.ts";
import { addDigest, getData, type QueueItem, saveQueue, useData } from "./store.ts";
import type { CaseMeta, ProblemKind } from "./types.ts";

export const MOST = 10;
const WHY: Record<ProblemKind, string> = {
  link: "There is no decision at this link.",
  number: "There is no decision at this link.",
  down: "Lawphil did not answer.",
  half: "The writing stopped partway.",
  busy: "The AI has reached its limit for the moment.",
  setup: "The site can’t reach its AI.",
  limit: "You have used up your digests for now.",
  key: "Google did not accept your Gemini key.",
};

let live: { running: boolean; stopping: boolean; why?: string; step?: string } = { running: false, stopping: false };
let stop: AbortController | undefined;
const listeners = new Set<() => void>();
const tell = (patch: Partial<typeof live>) => {
  live = { ...live, ...patch };
  listeners.forEach((l) => l());
};
const change = (id: string, patch: Partial<QueueItem>) => saveQueue(getData().queue.map((i) => (i.id === id ? { ...i, ...patch } : i)));

export function addToQueue(urls: string[]) {
  const here = new Set(getData().queue.map((i) => i.url));
  const fresh = [...new Set(urls)].filter((u) => !here.has(u));
  saveQueue([...getData().queue, ...fresh.map((url): QueueItem => ({ id: crypto.randomUUID?.() ?? `${Math.random()}`, url, state: "waiting" }))]);
}

export async function startQueue() {
  if (live.running) return tell({ stopping: false });
  tell({ running: true, stopping: false, why: undefined });
  for (;;) {
    const item = getData().queue.find((i) => i.state === "waiting");
    if (!item || live.stopping) break;
    stop = new AbortController();
    change(item.id, { state: "making", problem: undefined });
    let pause: string | undefined;
    let meta: CaseMeta | undefined;
    let saved: Promise<string> | undefined;
    await runDigest(
      { url: item.url, ...optionsNow() },
      (e) => {
        if (e.type === "meta") {
          meta = e.meta;
          change(item.id, { name: `${meta.number}, ${caseName(meta)}` });
        } else if (e.type === "step" && !e.done) tell({ step: e.step });
        else if (e.type === "sort") change(item.id, { state: "sort" });
        else if (e.type === "done") saved = addDigest(e.digest);
        else if (e.type === "problem") {
          // These would stop the next one too, so wait for the reader.
          if (e.kind === "limit") pause = `${WHY.limit} You can make more in ${howLong(e.wait ?? 600)}.`;
          else if (e.kind === "busy" || e.kind === "setup" || e.kind === "key") pause = WHY[e.kind];
          change(item.id, pause ? { state: "waiting", problem: undefined } : { state: "problem", problem: WHY[e.kind] });
        }
      },
      stop.signal
    );
    if (saved) change(item.id, { state: "done", digest: await saved });
    if (pause) {
      tell({ why: pause });
      break;
    }
  }
  tell({ running: false, stopping: false, step: undefined });
}
/** Finishes the one that is being made, then waits. */
export const pauseQueue = () => tell({ stopping: true });
export const retryItem = (id: string) => void change(id, { state: "waiting", problem: undefined });
export function removeItem(id: string) {
  const making = getData().queue.find((i) => i.id === id)?.state === "making";
  saveQueue(getData().queue.filter((i) => i.id !== id));
  if (making) stop?.abort();
}
/** The reader made it on its own page instead, for example to sort its sections. */
export function settleItem(url: string, digest: string) {
  const item = getData().queue.find((i) => i.url === url && (i.state === "sort" || i.state === "problem"));
  if (item) change(item.id, { state: "done", digest, problem: undefined });
}
export const clearDone = () => void saveQueue(getData().queue.filter((i) => i.state !== "done"));

const START = live;
export function useQueue() {
  const items = useData().queue;
  const now = useSyncExternalStore(
    (fn) => (listeners.add(fn), () => void listeners.delete(fn)),
    () => live,
    () => START
  );
  return { items, ...now };
}
