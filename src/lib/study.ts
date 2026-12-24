// Study material is made from the digests the reader already has. No AI, and nothing leaves the browser.
import { caseName } from "./format.ts";
import type { Settings } from "./settings.ts";
import type { CardState, Digest, Line, PartKey, StudyState } from "./types.ts";

export interface Card {
  digest: Digest;
  key: "issue" | "doctrine" | "why" | "which";
  ask: string;
  front: string;
  back: { name: string; lines: Line[] }[];
}

const lines = (d: Digest, k: PartKey) => d.parts[k].filter((l) => l.text.trim());
const text = (l: Line[]) => l.map((x) => x.text).join(" ");

const COMMON = new Set("people philippines republic court courts city bank corporation company commission cooperative trading lending group office department secretary heirs spouses estate national philippine international the and inc corp ltd for".split(" "));
/** Leaves a blank wherever a party is named, so the facts do not give the case away. */
export function hideNames(s: string, d: Digest): string {
  const names = new Set(`${d.meta.title.first} ${d.meta.title.second}`.split(/[^\p{L}\p{N}’'-]+/u).filter((w) => w.length > 2 && /^\p{Lu}/u.test(w) && !COMMON.has(w.toLowerCase())));
  return s.replace(/[\p{L}\p{N}’'-]+/gu, (w) => (names.has(w.replace(/[’']s$/, "")) ? "____" : w)).replace(/____(?:[ ,.]+____)+/g, "____");
}

export function cardsOf(d: Digest): Card[] {
  const out: Card[] = [];
  const name = caseName(d.meta);
  const issue = lines(d, "issue")[0];
  const ruling = lines(d, "ruling");
  const reasons = lines(d, "reasons");
  const doctrine = lines(d, "doctrine");
  if (issue && ruling.length) out.push({ digest: d, key: "issue", ask: "How did the Court answer this?", front: issue.text, back: [{ name: "Ruling", lines: ruling }] });
  if (doctrine.length) out.push({ digest: d, key: "doctrine", ask: "What is the doctrine of this case?", front: name, back: [{ name: "Doctrine", lines: doctrine }] });
  if (ruling.length && reasons.length) out.push({ digest: d, key: "why", ask: "Why did the Court decide this way?", front: text(ruling), back: [{ name: "Reasons", lines: reasons }] });
  const facts = lines(d, "facts").slice(0, 3);
  if (facts.length) out.push({ digest: d, key: "which", ask: "Which case is this?", front: hideNames(text(facts), d), back: [{ name, lines: issue ? [issue] : [] }] });
  return out;
}

/** Days until a card comes back, by how many times in a row it was known. */
export const DAYS = [0, 1, 3, 7, 14, 30, 60];
export type Answer = "knew" | "partly" | "missed";

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * The whole schedule: a card you knew moves up one step and waits longer. One you knew partly
 * stays on its step and comes back tomorrow. One you missed goes back to the start, and is due today.
 */
export function next(old: CardState | undefined, answer: Answer, today: string): CardState {
  const s = old ?? { box: 0, due: today, seen: 0, missed: 0 };
  const box = answer === "knew" ? Math.min(DAYS.length - 1, s.box + 1) : answer === "partly" ? s.box : 0;
  return { box, due: addDays(today, answer === "knew" ? DAYS[box] : answer === "partly" ? 1 : 0), seen: s.seen + 1, missed: s.missed + (answer === "missed" ? 1 : 0) };
}

type Study = Record<string, StudyState>;
const state = (c: Card, study: Study): CardState | undefined => study[c.digest.id]?.[c.key];
export const isDue = (c: Card, study: Study, today: string) => (state(c, study)?.due ?? today) <= today;

export function shuffle<T>(list: T[], random = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The cards for one sitting. `everything` also takes the ones that are not due yet. */
export function sitting(cards: Card[], study: Study, today: string, s: Pick<Settings, "cards" | "order">, everything = false, random = Math.random): Card[] {
  const list = shuffle(everything ? cards : cards.filter((c) => isDue(c, study, today)), random);
  const hard = (c: Card) => {
    const x = state(c, study);
    return x ? x.missed * 2 - x.box : 0;
  };
  // A new card has not been waiting, so it comes after the ones that have.
  const due = (c: Card) => state(c, study)?.due ?? today;
  if (s.order === "hard") list.sort((a, b) => hard(b) - hard(a));
  if (s.order === "due") list.sort((a, b) => due(a).localeCompare(due(b)));
  return list.slice(0, s.cards);
}

export function progress(cards: Card[], study: Study, today: string) {
  const states = cards.map((c) => state(c, study));
  return {
    all: cards.length,
    due: cards.filter((c) => isDue(c, study, today)).length,
    fresh: states.filter((x) => !x).length,
    known: states.filter((x) => x && x.box >= 4).length,
    next: states.flatMap((x) => (x && x.due > today ? [x.due] : [])).sort()[0] as string | undefined,
  };
}

export interface Question {
  card: Card;
  ask: string;
  front: string;
  options: string[];
  right: number;
}

/** Wrong answers come from the reader's other cases, so a quiz needs at least three different ones. */
export function quiz(digests: Digest[], study: Study, today: string, s: Pick<Settings, "cards" | "order">, random = Math.random): Question[] {
  const byNumber = new Map(digests.map((d) => [d.meta.number, d]));
  if (byNumber.size < 3) return [];
  const pool = [...byNumber.values()];
  const cards = sitting(pool.flatMap(cardsOf).filter((c) => c.key !== "why"), study, today, s, true, random);
  return cards.flatMap((card): Question[] => {
    const show = card.key === "issue" ? (d: Digest) => text(lines(d, "ruling").slice(0, 1)) : (d: Digest) => caseName(d.meta);
    const answer = show(card.digest);
    // Cases from the same subject are the ones that are easy to mix up.
    const others = shuffle(pool.filter((d) => d !== card.digest), random).sort((a, b) => Number(b.folder === card.digest.folder) - Number(a.folder === card.digest.folder));
    const wrong = [...new Set(others.map(show))].filter((x) => x && x !== answer).slice(0, 3);
    if (!answer || wrong.length < 2) return [];
    const options = shuffle([answer, ...wrong], random);
    const doctrine = card.key === "doctrine";
    return [{ card, ask: card.key === "issue" ? "What did the Court decide?" : doctrine ? "Which case stands for this?" : card.ask, front: doctrine ? text(card.back[0].lines) : card.front, options, right: options.indexOf(answer) }];
  });
}

export interface Prompt {
  part: PartKey;
  ask: string;
  lines: Line[];
  /** The flashcard that comes back when this is missed. */
  card?: Card["key"];
}
/** What a professor would ask, in the order they would ask it. */
export function recitation(d: Digest): Prompt[] {
  const all: Prompt[] = [
    { part: "facts", ask: "What happened between the parties?", lines: lines(d, "facts") },
    { part: "history", ask: "What did the lower courts decide?", lines: lines(d, "history") },
    { part: "issue", ask: "What did the Court have to decide?", lines: lines(d, "issue") },
    { part: "petitioner", ask: "What did the petitioner argue?", lines: lines(d, "petitioner") },
    { part: "respondent", ask: "What did the respondent argue?", lines: lines(d, "respondent") },
    { part: "ruling", ask: "How did the Court rule?", lines: lines(d, "ruling"), card: "issue" },
    { part: "reasons", ask: "Why did the Court rule that way?", lines: lines(d, "reasons"), card: "why" },
    { part: "doctrine", ask: "What rule would you use in another case?", lines: lines(d, "doctrine"), card: "doctrine" },
    { part: "opinions", ask: "What did the separate opinions say?", lines: lines(d, "opinions") },
  ];
  return all.filter((p) => p.lines.length);
}
