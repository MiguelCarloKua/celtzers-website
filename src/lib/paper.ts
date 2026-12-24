// What goes on paper. The page to print, the Word file and the formatted copy are all made from these blocks, so they always agree.
import { citation } from "./cite.ts";
import { caseName, courtLine } from "./format.ts";
import type { Settings } from "./settings.ts";
import { type Digest, PART_NAMES, PART_ORDER, type PartKey } from "./types.ts";

export interface Block {
  is: "case" | "about" | "cite" | "part" | "date" | "line" | "note" | "plain" | "small";
  text: string;
  /** For a citation: the title, which is set in italics. */
  title?: string;
  /** For a line: where it is in the decision. */
  source?: string;
  highlight?: string;
  id?: string;
}

export interface PaperOptions {
  parts: PartKey[];
  sourceNumbers: boolean;
  notes: boolean;
  cites: boolean;
  cite: Settings["cite"];
}

export function sourceLabel(d: Digest, sources: number[]): string {
  if (!sources.length) return "no source";
  const inOpinion = (n: number) => d.opinions?.find((o) => n >= o.from && n <= o.to);
  return sources.map((n) => (inOpinion(n) ? `opinion ¶${n - inOpinion(n)!.from + 1}` : `¶${n}`)).join(", ");
}

/** Whose opinion a line is about, worked out from the paragraph it came from. */
export const opinionOf = (d: Digest, sources: number[]) => d.opinions?.find((o) => sources.some((n) => n >= o.from && n <= o.to))?.name ?? "";

export function digestBlocks(d: Digest, o: PaperOptions): Block[] {
  const c = citation(d.meta, o.cite);
  const out: Block[] = [
    { is: "case", text: caseName(d.meta), id: d.id },
    { is: "about", text: [caseName(d.meta) === d.meta.number ? "" : d.meta.number, d.meta.date].filter(Boolean).join(", ") },
    { is: "about", text: courtLine(d.meta) },
  ];
  for (const key of PART_ORDER) {
    const lines = o.parts.includes(key) ? d.parts[key].filter((l) => l.text.trim()) : [];
    if (!lines.length) continue;
    out.push({ is: "part", text: PART_NAMES[key], id: key });
    let head = "";
    for (const l of lines) {
      const next = key === "history" ? (l.date ?? "") : key === "opinions" ? opinionOf(d, l.sources) : "";
      if (next && next !== head) out.push({ is: "date", text: next });
      head = next || head;
      out.push({ is: "line", text: l.text, source: o.sourceNumbers ? sourceLabel(d, l.sources) : undefined, highlight: o.notes ? l.highlight : undefined });
      if (o.notes && l.note?.trim()) out.push({ is: "note", text: l.note.trim() });
    }
  }
  if (o.cites && d.cites?.length) {
    out.push({ is: "part", text: "Cases and laws cited", id: "cites" });
    for (const x of d.cites) out.push({ is: "plain", text: [x.name, x.number, x.date].filter(Boolean).join(", ") });
  }
  out.push({ is: "cite", title: c.title, text: `${c.rest}.` });
  return out.filter((b) => b.text || b.title);
}

export const WARNING = "Made with Lawlite for study only. A digest can be wrong, so check it against the decision.";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const TAGS: Record<Block["is"], [string, string]> = {
  case: ["<h1>", "</h1>"],
  about: ["<p>", "</p>"],
  cite: ["<p>", "</p>"],
  part: ["<h2>", "</h2>"],
  date: ["<h3>", "</h3>"],
  line: ["<p>", "</p>"],
  note: ["<p><em>Note: ", "</em></p>"],
  plain: ["<p>", "</p>"],
  small: ["<p><small>", "</small></p>"],
};
/** For the clipboard, so a paste into a document keeps its headings. Every bit of text is escaped. */
export const asHtml = (blocks: Block[]) =>
  blocks.map((b) => `${TAGS[b.is][0]}${b.title ? `<em>${escape(b.title)}</em>` : ""}${escape(b.text)}${b.source ? ` (${escape(b.source)})` : ""}${TAGS[b.is][1]}`).join("\n");
export const asText = (blocks: Block[]) =>
  blocks.map((b) => `${b.is === "part" ? "\n" : ""}${b.is === "note" ? "Note: " : ""}${b.title ?? ""}${b.text}${b.source ? ` (${b.source})` : ""}`).join("\n");

/** Copies text that keeps its headings and italics where it is pasted, or plain text when the browser only allows that. */
export async function copyRich(html: string, plain: string): Promise<boolean> {
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plain], { type: "text/plain" }) })]);
      return true;
    }
  } catch {}
  try {
    await navigator.clipboard.writeText(plain);
    return true;
  } catch {
    return false;
  }
}
export const copyCitation = (d: Digest, style: Settings["cite"]) => {
  const c = citation(d.meta, style);
  return copyRich(`<p>${c.title ? `<em>${escape(c.title)}</em>` : ""}${escape(c.rest)}.</p>`, `${c.title}${c.rest}.`);
};
