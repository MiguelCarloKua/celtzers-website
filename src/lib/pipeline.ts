import { ask, GeminiError } from "./gemini.ts";
import { decodePage, readDecision, suggest } from "./lawphil.ts";
import { readUpTo } from "./limit.ts";
import { lawphilUrl } from "./link.ts";
import type { Digest, DigestEvent, Direction, Line, Mark, Parts, ProblemKind } from "./types.ts";

class Problem extends Error {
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

export async function makeDigest(
  input: { url: string; direction: Direction; marks?: (Mark | null)[] },
  send: (e: DigestEvent) => void,
  signal: AbortSignal
): Promise<void> {
  try {
    send({ type: "step", step: "open", done: false });
    const d = readDecision(await openPage(input.url, signal), input.url);
    if (!d) throw new Problem("link", "Not a court decision");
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

    const parts: Parts = { issue: [], ruling: [], reasons: [], facts: [], history: [] };
    const run = async (task: "facts" | "issue" | "ruling", into: Record<string, keyof Parts>, must: string) => {
      send({ type: "step", step: task, done: false });
      const got = await ask(task, d.paras, pick(marks, READS[input.direction][task]), signal);
      if (!got[must]?.length) throw new Problem("half", `No ${must} came back`);
      const made: Partial<Parts> = {};
      let n = 0;
      for (const [from, to] of Object.entries(into)) {
        parts[to] = made[to] = (got[from] ?? []).map((l, i): Line => ({ ...l, id: `${to}-${i}` }));
        n += made[to]!.length;
      }
      send({ type: "part", parts: made });
      send({ type: "step", step: task, done: true, note: plural(n) });
    };
    await run("facts", { facts: "facts", history: "history" }, "facts");
    await run("issue", { issues: "issue" }, "issues");
    await run("ruling", { outcome: "ruling", reasons: "reasons" }, "outcome");

    const paras: Record<number, string> = {};
    for (const n of new Set(Object.values(parts).flat().flatMap((l) => l.sources))) paras[n] = d.paras[n - 1];
    const digest: Digest = {
      id: `${d.meta.number}-${input.direction}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      url: input.url,
      direction: input.direction,
      madeAt: new Date().toISOString(),
      meta: d.meta,
      parts,
      paras,
    };
    send({ type: "done", digest });
  } catch (e) {
    if (signal.aborted) return;
    console.error("[digest]", e instanceof Error ? e.message : e);
    send({ type: "problem", kind: e instanceof Problem || e instanceof GeminiError ? e.kind : "half" });
  }
}
