import { findCites } from "./cites.ts";
import { ask, GeminiError } from "./gemini.ts";
import { type Decision, decodePage, readDecision, readOpinions, suggest } from "./lawphil.ts";
import { readUpTo } from "./limit.ts";
import { lawphilUrl } from "./link.ts";
import type { Cite, Digest, DigestEvent, Direction, ExtraKey, Length, Line, Mark, Opinion, Parts, ProblemKind } from "./types.ts";

export class Problem extends Error {
  kind: ProblemKind;
  constructor(kind: ProblemKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

const MAX_BYTES = 5_000_000;

async function openPage(url: string, signal: AbortSignal): Promise<string> {
  let at = url;
  for (let hop = 0; hop < 4; hop++) {
    let res: Response;
    try {
      res = await fetch(at, {
        redirect: "manual",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; Lawlite)" },
        signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
      });
    } catch (e) {
      throw new Problem("down", `Lawphil: ${(e as Error).name}`);
    }
    if (res.status >= 300 && res.status < 400) {
      // Follow only to another Lawphil page, never to another site.
      const next = lawphilUrl(new URL(res.headers.get("location") ?? "", at).href);
      if (!next) throw new Problem("link", "Lawphil sent us to another site");
      at = next;
      continue;
    }
    if (res.status === 404 || res.status === 410) throw new Problem("link", `Lawphil answered ${res.status}`);
    if (!res.ok) throw new Problem("down", `Lawphil answered ${res.status}`);
    const bytes = await readUpTo(res, MAX_BYTES).catch((e) => {
      throw new Problem("down", `Lawphil: ${(e as Error).name}`);
    });
    if (!bytes) throw new Problem("link", "Page too large");
    return decodePage(bytes);
  }
  throw new Problem("link", "Too many redirects");
}

/** Which sections each task reads. Bottom to top starts from what the Court decided. */
const READS: Record<Direction, Record<"facts" | "issue" | "ruling", Mark[]>> = {
  forward: { facts: ["facts"], issue: ["issue", "facts"], ruling: ["ruling"] },
  backward: { facts: ["ruling", "issue", "facts"], issue: ["ruling", "issue"], ruling: ["ruling", "issue", "facts"] },
};

export function pick(marks: (Mark | null)[], wanted: Mark[]): number[] {
  return wanted.flatMap((w) => marks.flatMap((m, i) => (m === w || (w === "facts" && m === null) ? [i + 1] : [])));
}

const plural = (n: number) => `${n} ${n === 1 ? "line" : "lines"}`;

async function openDecision(url: string, signal: AbortSignal): Promise<Decision> {
  const d = readDecision(await openPage(url, signal), url);
  if (!d) throw new Problem("link", "Not a court decision");
  return d;
}

/** Opens a decision without the AI, for reading beside a digest that was made before the whole text was kept. */
export async function readWhole(url: string, signal: AbortSignal): Promise<{ full: string[]; cites: Cite[] }> {
  const d = await openDecision(url, signal);
  return { full: d.paras, cites: findCites(d.paras, d.notes, d.links, d.meta.number) };
}

const MAX_OPINIONS = 700_000; // characters

/** Opens the pages with the separate opinions, one after another, and numbers their paragraphs on from the decision's. */
async function openOpinions(d: Decision, signal: AbortSignal): Promise<{ opinions: Opinion[]; paras: string[] }> {
  const opinions: Opinion[] = [];
  const paras: string[] = [];
  for (const url of [...new Set(d.opinions.map((o) => o.url))].slice(0, 5)) {
    const here = d.opinions.filter((o) => o.url === url);
    const texts = readOpinions(await openPage(url, signal), here.map((o) => o.hash));
    texts.forEach((text, i) => {
      if (!text.length || [...paras, ...text].join("").length > MAX_OPINIONS) return;
      const from = d.paras.length + paras.length + 1;
      paras.push(...text);
      opinions.push({ name: here[i].name, url, from, to: from + text.length - 1 });
    });
  }
  return { opinions, paras };
}

export interface Order {
  url: string;
  direction: Direction;
  length?: Length;
  extras?: ExtraKey[];
  marks?: (Mark | null)[];
  /** The G.R. number the page must have, when the link was worked out from a citation. */
  expect?: string;
  key?: string;
}

export async function makeDigest(input: Order, send: (e: DigestEvent) => void, signal: AbortSignal): Promise<void> {
  try {
    send({ type: "step", step: "open", done: false });
    const d = await openDecision(input.url, signal).catch((e) => {
      throw input.expect && e instanceof Problem && e.kind === "link" ? new Problem("number", e.message) : e;
    });
    if (input.expect && !new RegExp(`\\b${input.expect}\\b`).test(d.meta.number)) throw new Problem("number", "The page has another number");
    send({ type: "meta", meta: d.meta });
    send({ type: "step", step: "open", done: true, note: `Found ${d.meta.number}` });

    let marks = d.marks;
    send({ type: "step", step: "sort", done: false });
    if (input.marks?.length === d.paras.length) {
      marks = input.marks.map((m) => m ?? "skip");
    } else if (!d.sorted) {
      send({ type: "sort", paras: d.paras, marks: suggest(d.paras, d.marks) });
      return;
    }
    send({ type: "step", step: "sort", done: true, note: input.marks ? "Sorted by you" : "All three sections found" });

    const parts: Parts = { issue: [], ruling: [], doctrine: [], reasons: [], petitioner: [], respondent: [], facts: [], history: [], opinions: [] };
    const options = { length: input.length, key: input.key };
    const keep = (got: Record<string, Line[]>, into: Record<string, keyof Parts>) => {
      const made: Partial<Parts> = {};
      for (const [from, to] of Object.entries(into)) parts[to] = made[to] = (got[from] ?? []).map((l, i): Line => ({ ...l, id: `${to}-${i}` }));
      send({ type: "part", parts: made });
      return Object.values(made).flat().length;
    };
    const run = async (task: "facts" | "issue" | "ruling", into: Record<string, keyof Parts>, must: string) => {
      send({ type: "step", step: task, done: false });
      const got = await ask(task, d.paras, pick(marks, READS[input.direction][task]), signal, options);
      if (!got[must]?.length) throw new Problem("half", `No ${must} came back`);
      send({ type: "step", step: task, done: true, note: plural(keep(got, into)) });
    };
    await run("facts", { facts: "facts", history: "history" }, "facts");
    await run("issue", { issues: "issue" }, "issues");
    await run("ruling", { outcome: "ruling", reasons: "reasons" }, "outcome");

    // From here on there is a whole digest. If a part the reader asked for on top of it fails, the digest says so and is still kept.
    const wants = (k: ExtraKey) => !!input.extras?.includes(k);
    const missing: Digest["missing"] = {};
    let full = d.paras;
    let opinions: Opinion[] = [];
    const extra = async (step: "doctrine" | "arguments" | "opinions", keys: ExtraKey[], work: () => Promise<Record<string, Line[]> | null>) => {
      if (!keys.some(wants)) return;
      send({ type: "step", step, done: false });
      try {
        const got = await work();
        const n = got ? keep(got, Object.fromEntries(keys.filter(wants).map((k) => [k, k]))) : 0;
        for (const k of keys) if (wants(k) && !parts[k].length) missing[k] = "absent";
        send({ type: "step", step, done: true, note: n ? plural(n) : step === "opinions" ? "Lawphil lists none with this decision" : "The decision does not state any" });
      } catch (e) {
        if (signal.aborted) throw e;
        console.error("[digest]", step, e instanceof Error ? e.message : e);
        for (const k of keys) if (wants(k)) missing[k] = "failed";
        send({ type: "step", step, done: true, note: "This part could not be written" });
      }
    };
    const everything = pick(marks, ["facts", "issue", "ruling"]).sort((a, b) => a - b);
    await extra("doctrine", ["doctrine"], () => ask("doctrine", d.paras, pick(marks, ["issue", "ruling"]), signal, options));
    await extra("arguments", ["petitioner", "respondent"], () => ask("arguments", d.paras, everything, signal, options));
    await extra("opinions", ["opinions"], async () => {
      if (!d.opinions.length) return null;
      const found = await openOpinions(d, signal);
      if (!found.paras.length) throw new Problem("half", "The opinions could not be read");
      opinions = found.opinions;
      full = [...d.paras, ...found.paras];
      const heads = Object.fromEntries(opinions.map((o) => [o.from, o.name.toUpperCase()]));
      const got = await ask("opinions", full, found.paras.map((_, i) => d.paras.length + i + 1), signal, { ...options, heads });
      // A line about an opinion must come from an opinion, not from the decision.
      got.opinions = got.opinions.map((l) => {
        const sources = l.sources.filter((n) => n > d.paras.length);
        return sources.length ? { ...l, sources } : { ...l, sources: [], how: "none" };
      });
      return got;
    });

    const paras: Record<number, string> = {};
    for (const n of new Set(Object.values(parts).flat().flatMap((l) => l.sources))) paras[n] = full[n - 1];
    const digest: Digest = {
      id: `${d.meta.number}-${input.direction}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 140),
      url: input.url,
      direction: input.direction,
      length: input.length ?? "full",
      madeAt: new Date().toISOString(),
      meta: d.meta,
      parts,
      paras,
      full,
      cites: findCites(d.paras, d.notes, d.links, d.meta.number),
    };
    if (opinions.length) digest.opinions = opinions;
    if (Object.keys(missing).length) digest.missing = missing;
    send({ type: "done", digest });
  } catch (e) {
    if (signal.aborted) return;
    console.error("[digest]", e instanceof Error ? e.message : e);
    send({ type: "problem", kind: e instanceof Problem || e instanceof GeminiError ? e.kind : "half" });
  }
}
