// Everything that comes from a file or from the browser's storage passes through here first.
// It is treated as untrusted text: only fields we know are copied, with the right type and a limit on their size.
import { lawphilUrl } from "./link.ts";
import { mendSettings, type Settings } from "./settings.ts";
import { type CardState, type Cite, type Digest, EXTRAS, type Folder, type Line, PART_ORDER, type PartKey, type Parts, type Reviewer, type StudyState } from "./types.ts";

export const MAX_FILE = 60_000_000;
const MAX_DIGESTS = 5000;

type Loose = Record<string, unknown>;
const isObject = (x: unknown): x is Loose => typeof x === "object" && x !== null && !Array.isArray(x);

/** Plain text only: no control characters, and none of the invisible ones that can reorder what is on the screen. */
export function text(x: unknown, max: number): string {
  if (typeof x !== "string") return "";
  return x.slice(0, max).replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "");
}
export const isId = (x: unknown): x is string => typeof x === "string" && /^[a-z0-9][a-z0-9-]{0,159}$/.test(x);
const isDate = (x: unknown): x is string => typeof x === "string" && x.length < 40 && !Number.isNaN(Date.parse(x));
const list = (x: unknown, max: number): unknown[] => (Array.isArray(x) ? x.slice(0, max) : []);
const number = (x: unknown, max: number) => typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= max;

function readLine(x: unknown, id: string): Line | null {
  if (!isObject(x)) return null;
  const words = text(x.text, 8000);
  // An empty line is only real when the reader cleared it while editing.
  if (!words.trim() && typeof x.original !== "string") return null;
  const line: Line = {
    id,
    text: words,
    sources: list(x.sources, 10).filter((n) => number(n, 100_000) && n !== 0) as number[],
    how: x.how === "cited" || x.how === "matched" ? x.how : "none",
  };
  if (typeof x.original === "string") line.original = text(x.original, 8000);
  if (typeof x.date === "string" && x.date) line.date = text(x.date, 80);
  if (x.checked === true) line.checked = true;
  if (typeof x.note === "string" && x.note.trim()) line.note = text(x.note, 4000);
  if (x.highlight === "yellow" || x.highlight === "coral" || x.highlight === "green") line.highlight = x.highlight;
  return line;
}

/** Returns a clean digest, or null when this is not one. Digests from older versions get the parts they lack. */
export function readDigest(x: unknown): Digest | null {
  if (!isObject(x) || !isId(x.id) || x.id === "example" || !isObject(x.meta) || !isObject(x.parts)) return null;
  const url = typeof x.url === "string" ? lawphilUrl(x.url) : null;
  if (!url) return null;
  const m = x.meta;
  const title = isObject(m.title) ? m.title : {};
  const meta = {
    number: text(m.number, 200),
    title: { first: text(title.first, 600), second: text(title.second, 600) },
    date: text(m.date, 80),
    court: text(m.court, 200),
    division: text(m.division, 100),
    writer: text(m.writer, 120),
  };
  if (!meta.number) return null;

  const parts = {} as Parts;
  for (const key of PART_ORDER) parts[key] = list(x.parts[key], 400).flatMap((l, i) => readLine(l, `${key}-${i}`) ?? []);
  if (!Object.values(parts).some((p) => p.length)) return null;

  const paras: Record<number, string> = {};
  if (isObject(x.paras)) for (const [n, p] of Object.entries(x.paras).slice(0, 5000)) if (/^\d{1,6}$/.test(n) && typeof p === "string") paras[Number(n)] = text(p, 100_000);

  const d: Digest = {
    id: x.id,
    url,
    direction: x.direction === "backward" ? "backward" : "forward",
    madeAt: isDate(x.madeAt) ? x.madeAt : new Date(0).toISOString(),
    meta,
    parts,
    paras,
  };
  if (x.length === "short" || x.length === "full") d.length = x.length;
  const full = list(x.full, 20_000);
  if (full.length && full.every((p) => typeof p === "string")) d.full = full.map((p) => text(p, 100_000));
  const opinions = list(x.opinions, 20).flatMap((o) => {
    const at = isObject(o) && typeof o.url === "string" ? lawphilUrl(o.url) : null;
    return isObject(o) && at && number(o.from, 100_000) && number(o.to, 100_000) ? [{ name: text(o.name, 200), url: at, from: o.from as number, to: o.to as number }] : [];
  });
  if (opinions.length) d.opinions = opinions;
  if (Array.isArray(x.cites))
    d.cites = list(x.cites, 1000).flatMap((c) => {
      if (!isObject(c) || (c.kind !== "case" && c.kind !== "law") || !text(c.name, 400)) return [];
      const cite: Cite = { kind: c.kind, name: text(c.name, 400), at: list(c.at, 500).filter((n) => number(n, 100_000)) as number[] };
      if (typeof c.number === "string") cite.number = text(c.number, 200);
      if (typeof c.date === "string") cite.date = text(c.date, 80);
      const link = typeof c.url === "string" ? lawphilUrl(c.url) : null;
      if (link) cite.url = link;
      return [cite];
    });
  if (isObject(x.missing)) {
    d.missing = {};
    for (const k of EXTRAS) if (x.missing[k] === "absent" || x.missing[k] === "failed") d.missing[k] = x.missing[k];
  }
  if (x.fromFile === true) d.fromFile = true;
  if (isId(x.folder)) d.folder = x.folder;
  if (typeof x.order === "number" && Number.isFinite(x.order)) d.order = x.order;
  const tags = [...new Set(list(x.tags, 30).map((t) => text(t, 40).trim()).filter(Boolean))];
  if (tags.length) d.tags = tags;
  if (x.favorite === true) d.favorite = true;
  return d;
}

export function readFolder(x: unknown): Folder | null {
  if (!isObject(x) || !isId(x.id) || !text(x.name, 80).trim()) return null;
  return { id: x.id, name: text(x.name, 80).trim(), order: typeof x.order === "number" && Number.isFinite(x.order) ? x.order : 0 };
}

export function readReviewer(x: unknown): Reviewer | null {
  if (!isObject(x) || !isId(x.id)) return null;
  const parts = list(x.parts, 20).filter((p): p is PartKey => PART_ORDER.includes(p as PartKey));
  return {
    id: x.id,
    name: text(x.name, 120).trim() || "Reviewer",
    madeAt: isDate(x.madeAt) ? x.madeAt : new Date(0).toISOString(),
    digests: [...new Set(list(x.digests, 500).filter(isId))],
    parts: [...new Set(parts)],
  };
}

export function readStudy(x: unknown): StudyState | null {
  if (!isObject(x)) return null;
  const out: StudyState = {};
  for (const [key, c] of Object.entries(x).slice(0, 500)) {
    if (!/^[a-z]{1,20}$/.test(key) || !isObject(c)) continue;
    if (!number(c.box, 20) || typeof c.due !== "string" || !/^\d{4}-\d\d-\d\d$/.test(c.due)) continue;
    out[key] = { box: c.box as number, due: c.due, seen: number(c.seen, 1e6) ? (c.seen as number) : 0, missed: number(c.missed, 1e6) ? (c.missed as number) : 0 } satisfies CardState;
  }
  return out;
}

export interface Backup {
  digests: Digest[];
  folders: Folder[];
  reviewers: Reviewer[];
  study: Record<string, StudyState>;
  settings?: Settings;
  /** How many things in the file could not be read. */
  dropped: number;
}

/** Reads a digest file or a backup. Throws a message that can be shown to the reader. */
export function readFile(raw: string): { kind: "digest"; digest: Digest } | { kind: "backup"; backup: Backup } {
  let x: unknown;
  try {
    x = JSON.parse(raw);
  } catch {
    throw new Error("This file is not a Lawlite file, or part of it is missing. Choose a file that ends with .lawlite.json.");
  }
  if (!isObject(x) || (x.lawlite !== "digest" && x.lawlite !== "backup")) throw new Error("This file was not made by Lawlite. Choose a file that ends with .lawlite.json.");
  if (x.version !== 1) throw new Error("This file was made by a newer version of Lawlite. Reload this page, then try again.");
  if (x.lawlite === "digest") {
    const digest = readDigest(x.digest);
    if (!digest) throw new Error("The digest in this file is damaged. Ask for the file again.");
    return { kind: "digest", digest };
  }
  let dropped = 0;
  const keep = <T>(from: unknown, read: (x: unknown) => T | null, max: number): T[] => {
    const rows = Array.isArray(from) ? from : [];
    const good = rows.slice(0, max).flatMap((r) => read(r) ?? []) as T[];
    dropped += rows.length - good.length;
    return good;
  };
  const digests = keep(x.digests, readDigest, MAX_DIGESTS);
  const study: Backup["study"] = {};
  if (isObject(x.study)) for (const [id, s] of Object.entries(x.study).slice(0, MAX_DIGESTS)) {
    const good = isId(id) ? readStudy(s) : null;
    if (good) study[id] = good;
  }
  return {
    kind: "backup",
    backup: {
      digests,
      folders: keep(x.folders, readFolder, 200),
      reviewers: keep(x.reviewers, readReviewer, 500),
      study,
      settings: isObject(x.settings) ? mendSettings(x.settings) : undefined,
      dropped,
    },
  };
}

/** What a friend gets: the digest, without how the reader filed it. Notes and highlights only when asked. */
export function digestFile(d: Digest, withNotes: boolean): string {
  const copy: Digest = { ...d, parts: { ...d.parts } };
  delete copy.folder;
  delete copy.order;
  delete copy.tags;
  delete copy.favorite;
  delete copy.fromFile;
  for (const k of PART_ORDER)
    copy.parts[k] = d.parts[k].map((l) => {
      const line = { ...l };
      delete line.checked; // Whoever opens it should check it again.
      if (!withNotes) {
        delete line.note;
        delete line.highlight;
      }
      return line;
    });
  return JSON.stringify({ lawlite: "digest", version: 1, digest: copy });
}
