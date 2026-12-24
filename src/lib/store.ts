"use client";
import { useSyncExternalStore } from "react";
import { type Backup, readDigest, readFolder, readReviewer, readStudy } from "./check.ts";
import { adopt, type Backend, migrate, OLD_KEY, openStorage, type Records } from "./storage.ts";
import { type Digest, type Folder, PART_ORDER, type Reviewer, type StudyState } from "./types.ts";

/** A case waiting to be made on the page for several cases. */
export interface QueueItem {
  id: string;
  url: string;
  state: "waiting" | "making" | "done" | "sort" | "problem";
  problem?: string;
  digest?: string;
  name?: string;
}

export interface Data {
  ready: boolean;
  digests: Digest[];
  folders: Folder[];
  reviewers: Reviewer[];
  study: Record<string, StudyState>;
  queue: QueueItem[];
  /** "slow" means the saved digests did not open in time. "visit" means nothing is kept once this page closes. "full" and "failed" mean the last change is not saved. */
  trouble?: "full" | "failed" | "visit" | "slow";
  /** Old digests that could not be read. They are left as they were. */
  unreadable: number;
}

const EMPTY: Data = { ready: false, digests: [], folders: [], reviewers: [], study: {}, queue: [], unreadable: 0 };
const records = new Map<string, unknown>();
/** Changes that are on the screen but not saved yet. */
const pending = new Map<string, unknown>();
const listeners = new Set<() => void>();
let data = EMPTY;
let backend: Promise<Backend> | undefined;
let opened: Backend | undefined;
let writing = false;
let tabs: BroadcastChannel | undefined;

const READERS: Record<string, (x: unknown) => unknown> = { d: readDigest, f: readFolder, r: readReviewer, s: readStudy, q: readQueue };
function readQueue(x: unknown): QueueItem[] {
  if (!Array.isArray(x)) return [];
  // The page was closed while one was being made. It has to start again.
  return x.filter((i) => typeof i?.id === "string" && typeof i?.url === "string").map((i) => (i.state === "making" ? { ...i, state: "waiting" } : i));
}
const read = (key: string, value: unknown) => READERS[key[0]]?.(value) ?? undefined;

function show(patch: Partial<Data> = {}) {
  const next: Data = { ...data, digests: [], folders: [], reviewers: [], study: {}, queue: [], ...patch };
  for (const [key, value] of records) {
    if (key[0] === "d") next.digests.push(value as Digest);
    else if (key[0] === "f") next.folders.push(value as Folder);
    else if (key[0] === "r") next.reviewers.push(value as Reviewer);
    else if (key[0] === "s") next.study[key.slice(2)] = value as StudyState;
    else if (key === "q") next.queue = value as QueueItem[];
  }
  next.digests.sort((a, b) => b.madeAt.localeCompare(a.madeAt));
  next.folders.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  next.reviewers.sort((a, b) => b.madeAt.localeCompare(a.madeAt));
  data = next;
  listeners.forEach((l) => l());
}

async function open(): Promise<Backend> {
  const to = await openStorage();
  opened = to;
  let unreadable = 0;
  let trouble: Data["trouble"] = to.slow ? "slow" : to.kind === "visit" ? "visit" : undefined;
  try {
    await adopt(localStorage, to);
  } catch {} // What is there stays there, and is tried again next time.
  const rows = await to.all().catch((): Records => ((trouble = "failed"), []));
  for (const [key, value] of rows) {
    const good = read(key, value);
    if (good) records.set(key, good);
  }
  try {
    const old = await migrate(localStorage, to, readDigest);
    old.found.forEach((d) => records.set(`d:${d.id}`, d));
    unreadable = old.unreadable;
    if (!old.moved && old.found.length && !trouble) trouble = "full";
  } catch {} // localStorage is blocked, so there is nothing old to move.
  for (const [key, value] of pending) if (value === undefined) records.delete(key);
  else records.set(key, value);
  if (typeof BroadcastChannel !== "undefined" && to.kind !== "visit") {
    tabs = new BroadcastChannel("lawlite");
    tabs.onmessage = (e: MessageEvent<unknown>) => {
      if (Array.isArray(e.data)) void refresh(e.data.filter((k) => typeof k === "string"));
    };
  }
  show({ ready: true, trouble, unreadable });
  return to;
}
const start = () => (backend ??= open());

/** Another tab saved these. */
async function refresh(keys: string[]) {
  const rows = await (await start()).get(keys).catch((): Records => []);
  for (const [key, value] of rows) {
    if (pending.has(key)) continue;
    // A queue runs in one tab only, so the other tab's "making" stays as it is.
    const good = value === undefined ? undefined : key === "q" ? value : read(key, value);
    if (good === undefined) records.delete(key);
    else records.set(key, good);
  }
  show();
}

async function flush() {
  if (writing) return;
  writing = true;
  const to = await start();
  while (pending.size) {
    const batch = [...pending];
    try {
      await to.put(batch);
    } catch (e) {
      const full = (e as Error)?.name === "QuotaExceededError" || (e as Error)?.name === "NS_ERROR_DOM_QUOTA_REACHED";
      show({ trouble: full ? "full" : "failed" });
      break;
    }
    for (const [key, value] of batch) if (pending.get(key) === value) pending.delete(key);
    tabs?.postMessage(batch.map(([key]) => key));
    if (data.trouble === "full" || data.trouble === "failed") show({ trouble: undefined });
  }
  writing = false;
}
export const saveAgain = () => void flush();

/** Shows and saves a set of changes. Returns a function that puts everything back. */
function commit(changes: Records): () => void {
  const before: Records = changes.map(([key]) => [key, records.get(key)]);
  for (const [key, value] of changes) {
    if (value === undefined) records.delete(key);
    else records.set(key, value);
    pending.set(key, value);
  }
  show();
  void flush();
  return () => void commit(before);
}

const digest = (id: string) => records.get(`d:${id}`) as Digest | undefined;
const touched = (d: Digest) => PART_ORDER.some((k) => d.parts[k].some((l) => l.checked || l.note || l.highlight || l.original !== undefined));
function freeId(id: string) {
  let free = id;
  for (let n = 2; records.has(`d:${free}`); n++) free = `${id}-${n}`;
  return free;
}

/** Saves a digest that was just made, or opened from a file. Never writes over one the reader has worked on. Returns its id. */
export async function addDigest(d: Digest): Promise<string> {
  await start();
  const old = digest(d.id);
  const mine = old && { folder: old.folder, order: old.order, tags: old.tags, favorite: old.favorite };
  const id = old && (touched(old) || d.fromFile) ? freeId(d.id) : d.id;
  commit([[`d:${id}`, JSON.parse(JSON.stringify({ ...d, ...mine, id }))]]);
  return id;
}
export function updateDigest(d: Digest) {
  if (digest(d.id)) commit([[`d:${d.id}`, d]]);
}
/** `patch` returns only what changes. */
export const changeDigests = (ids: string[], patch: (d: Digest) => Partial<Digest>) =>
  commit(ids.flatMap((id) => (digest(id) ? [[`d:${id}`, { ...digest(id)!, ...patch(digest(id)!) }]] : []) as Records));
export const removeDigests = (ids: string[]) => commit(ids.flatMap((id) => [[`d:${id}`, undefined], [`s:${id}`, undefined]] as Records));

const newId = (from: string) => `${from.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "x"}-${Math.random().toString(36).slice(2, 8)}`;
export function addFolders(names: string[]): string[] {
  const last = Math.max(0, ...data.folders.map((f) => f.order));
  const made = names.map((name, i): Folder => ({ id: newId(name), name, order: last + i + 1 }));
  commit(made.map((f) => [`f:${f.id}`, f]));
  return made.map((f) => f.id);
}
export const saveFolders = (folders: Folder[]) => commit(folders.map((f) => [`f:${f.id}`, f]));
/** The digests in it stay, without a subject. */
export const removeFolder = (id: string) =>
  commit([[`f:${id}`, undefined], ...data.digests.filter((d) => d.folder === id).map((d): [string, unknown] => [`d:${d.id}`, { ...d, folder: undefined, order: undefined }])]);

export function addReviewer(r: Omit<Reviewer, "id" | "madeAt">): string {
  const id = newId(r.name);
  commit([[`r:${id}`, { ...r, id, madeAt: new Date().toISOString() }]]);
  return id;
}
export const saveReviewer = (r: Reviewer) => commit([[`r:${r.id}`, r]]);
export const removeReviewer = (id: string) => commit([[`r:${id}`, undefined]]);
export const saveStudy = (id: string, s: StudyState) => commit([[`s:${id}`, s]]);
export const forgetStudy = () => commit(Object.keys(data.study).map((id) => [`s:${id}`, undefined]));
export const saveQueue = (q: QueueItem[]) => commit([["q", q.length ? q : undefined]]);
export const getData = () => data;

/** Everything except the settings, which are kept on their own. */
export function removeEverything(): () => void {
  let old: string | null = null;
  try {
    old = localStorage.getItem(OLD_KEY);
    localStorage.removeItem(OLD_KEY);
  } catch {}
  const undo = commit([...records.keys()].map((k) => [k, undefined]));
  const { unreadable } = data;
  show({ unreadable: 0 });
  return () => {
    try {
      if (old !== null) localStorage.setItem(OLD_KEY, old);
    } catch {}
    undo();
    show({ unreadable });
  };
}

/** Puts a backup back. "merge" keeps what is here when both have the same digest and it was worked on. */
export function restore(b: Backup, how: "merge" | "replace"): () => void {
  const changes = new Map<string, unknown>();
  if (how === "replace") for (const k of records.keys()) if (k !== "q") changes.set(k, undefined);
  const add = (key: string, value: unknown) => {
    if (how === "replace" || !records.has(key)) changes.set(key, value);
  };
  b.folders.forEach((f) => {
    // The same subject may have been made on both devices.
    const twin = how === "merge" && data.folders.find((x) => x.id !== f.id && x.name.toLowerCase() === f.name.toLowerCase());
    if (twin) b = { ...b, digests: b.digests.map((d) => (d.folder === f.id ? { ...d, folder: twin.id } : d)) };
    else add(`f:${f.id}`, f);
  });
  b.digests.forEach((d) => add(`d:${d.id}`, d));
  b.reviewers.forEach((r) => add(`r:${r.id}`, r));
  Object.entries(b.study).forEach(([id, s]) => add(`s:${id}`, s));
  return commit([...changes]);
}

/** The old digests that could not be read, as they were. */
export function unreadableText(): string {
  try {
    return localStorage.getItem(OLD_KEY) ?? "";
  } catch {
    return "";
  }
}
/** How many bytes the reader's things take as text, and where they are. */
export function sizeOfData() {
  let bytes = 0;
  for (const [k, v] of records) bytes += k.length + new TextEncoder().encode(JSON.stringify(v)).length;
  return { bytes, where: opened?.kind };
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  void start();
  return () => void listeners.delete(fn);
}
export const useData = () => useSyncExternalStore(subscribe, getData, () => EMPTY);
/** undefined until the browser has loaded what it saved. */
export function useDigests(): Digest[] | undefined {
  const d = useData();
  return d.ready ? d.digests : undefined;
}
