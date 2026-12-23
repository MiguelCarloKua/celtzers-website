import type { SourceKind } from "./types.ts";

const STOP = new Set(
  "a an and are as at be been but by for from had has have he her his in into is it its not of on or she that the their there they this to was were which who with".split(" ")
);

export function words(s: string): string[] {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Light stemming, enough for "dismissed" to meet "dismissal". */
const stem = (w: string) => (/^\d/.test(w) || w.length < 5 ? w : w.replace(/(ations?|ments?|ingly|ings?|edly|ed|als?|ies|es|s|ion|ions)$/, "") || w);
const keys = (s: string) => new Set(words(s).filter((w) => !STOP.has(w)).map(stem));

/** How much of the line's own vocabulary is in the paragraph, from 0 to 1. */
export function overlap(line: string, para: string): number {
  const a = keys(line);
  if (!a.size) return 0;
  const b = keys(para);
  let n = 0;
  a.forEach((w) => {
    if (b.has(w)) n++;
  });
  return n / a.size;
}

const AGREES = 0.35;
const CLOSE = 0.5;

/**
 * Checks the paragraphs the AI named for a line. The AI can be wrong, so a
 * paragraph only counts if it shares enough words with the line.
 */
export function linkSource(line: string, claimed: number[], paras: string[]): { sources: number[]; how: SourceKind } {
  const real = [...new Set(claimed)].filter((n) => Number.isInteger(n) && n >= 1 && n <= paras.length).slice(0, 3);
  const good = real.filter((n) => overlap(line, paras[n - 1]) >= AGREES);
  if (good.length) return { sources: good, how: "cited" };
  // A line may draw on several paragraphs, none of which is enough alone.
  if (real.length > 1 && overlap(line, real.map((n) => paras[n - 1]).join(" ")) >= CLOSE) return { sources: real, how: "cited" };

  let best = 0;
  let at = 0;
  paras.forEach((p, i) => {
    const s = overlap(line, p);
    if (s > best) {
      best = s;
      at = i + 1;
    }
  });
  return best >= CLOSE ? { sources: [at], how: "matched" } : { sources: [], how: "none" };
}

const f1 = (hit: number, a: number, b: number) => (hit ? (2 * hit) / (a + b) : 0);

export function rouge(made: string, reference: string): { one: number; l: number } {
  const a = words(made);
  const b = words(reference);
  const count = new Map<string, number>();
  b.forEach((w) => count.set(w, (count.get(w) ?? 0) + 1));
  let hit = 0;
  a.forEach((w) => {
    const n = count.get(w) ?? 0;
    if (n > 0) {
      hit++;
      count.set(w, n - 1);
    }
  });
  let row = new Uint16Array(b.length + 1);
  for (const w of a) {
    const next = new Uint16Array(b.length + 1);
    for (let j = 1; j <= b.length; j++) next[j] = w === b[j - 1] ? row[j - 1] + 1 : Math.max(row[j], next[j - 1]);
    row = next;
  }
  return { one: f1(hit, a.length, b.length), l: f1(row[b.length], a.length, b.length) };
}
