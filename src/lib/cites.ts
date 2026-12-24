// Finds the cases and laws that a decision names, by the patterns lawyers write them in. No AI, and no guessed links.
import { nameCase } from "./lawphil.ts";
import type { Cite } from "./types.ts";

const MONTH = "(?:January|February|March|April|May|June|July|August|September|October|November|December)";
const NUMBER = String.raw`(?:G\s?\.?\s?R\.?|A\.\s?M\.|A\.\s?C\.|B\.\s?M\.|UDK)\s*(?:SP\s*)?(?:Nos?\.?)?\s*(?:[A-Z]{1,4}-)?\d[\w-]*(?:(?:,\s*|\s*(?:&|and)\s*)(?:[A-Z]{1,2}-)?\d{4,6}(?!\d))*`;
const DATE = String.raw`${MONTH}\s+\d{1,2},\s+\d{4}`;
// A name starts with a capital and runs up to the comma before the number.
const NAME = String.raw`[A-ZÑ][^;:()\[\]"“”]{1,140}?\s(?:v|vs)\.?\s[^;:()\[\]"“”]{2,140}?`;
const CASE = new RegExp(String.raw`(${NAME})\s*,\s*(?:et al\.,\s*)?(${NUMBER})(?:\s*,\s*(${DATE}))?`, "g");
/** Older cases, and foreign ones, are cited by the book they are printed in. */
const BOOK = new RegExp(String.raw`(${NAME})\s*,\s*(?:et al\.,\s*)?(\d+(?:-[A-Z])?\s+(?:Phil\.|SCRA|U\.\s?S\.)\s+\d+)[\d\s,-]*(?:\((\d{4})\))?`, "g");
/** Words that come before a name but are not part of it. */
const LEAD = /^.*?\b(?:[Ss]ee(?: also)?|[Cc]iting|[Cc]ited in|[Cc]f\.?|[Ii]n|[Vv]ide|[Aa]ccord|[Aa]lso|[Uu]nder|[Tt]he case of|[Pp]er)\b[,:]?\s+(?=[A-ZÑ])/;

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
/** "G.R. No. 188372" and "GR No 188372" are the same case. */
export const numberKeys = (s: string): string[] => (s.toUpperCase().match(/(?:[A-Z]{1,4}-)*\d[\d-]*\d(?:-[A-Z]+)?/g) ?? []).filter((n) => n.replace(/\D/g, "").length >= 3);
const nameKey = (s: string) => s.toLowerCase().replace(/\bvs?\.?\s/g, "v ").replace(/[^a-z0-9]+/g, " ").trim();

function trimName(raw: string): string {
  let s = clean(raw);
  for (let i = 0; i < 4 && LEAD.test(s) && /\sv/.test(s.replace(LEAD, "")); i++) s = s.replace(LEAD, "");
  // A sentence can end right before the name starts.
  const stop = s.search(/(?<!\b(?:v|vs|Jr|Sr|Inc|Co|Corp|Ltd|Dr|Atty|Hon|Gen|Rev|St|Sta|Sto|Phil|Phils|[A-Z]))\.\s+(?=[A-ZÑ])/);
  if (stop > -1 && / vs?\.? /.test(s.slice(stop + 1))) s = clean(s.slice(stop + 1));
  return nameCase(s.replace(/\svs\.?\s/, " v. ").replace(/\sv\s/, " v. ").replace(/^(?:[\d\s.,]+|Cf\.\s|[IVX]+, (?:\w+, )+)/, ""));
}

const CODES: [RegExp, string][] = [
  [/civil code/i, "Civil Code"],
  [/revised penal code/i, "Revised Penal Code"],
  [/family code/i, "Family Code"],
  [/labor code/i, "Labor Code"],
  [/(?:national internal revenue|tax) code/i, "National Internal Revenue Code"],
  [/corporation code/i, "Corporation Code"],
  [/insurance code/i, "Insurance Code"],
  [/local government code/i, "Local Government Code"],
  [/administrative code/i, "Administrative Code"],
  [/omnibus election code/i, "Omnibus Election Code"],
  [/constitution/i, "Constitution"],
  [/(?:rules of (?:court|civil procedure|criminal procedure)|revised rules on evidence)/i, "Rules of Court"],
];
const CODE = CODES.map(([r]) => r.source).join("|");
const NUMS = String.raw`\d+(?:-[A-Z])?(?:\s*\([\w]+\))*`;
const LIST = String.raw`${NUMS}(?:(?:\s*,\s*(?:and\s+)?|\s+(?:and|to)\s+)${NUMS})*`;
const ARTICLES = new RegExp(String.raw`\b(?:Arts?\.|Articles?)\s+(${LIST})(?:,?\s*(?:paragraphs?|pars?\.)\s*[\w()]+)?,?\s+of\s+(?:the\s+)?(?:\d{4}\s+)?(?:New\s+|Philippine\s+)?(${CODE})`, "gi");
const SECTIONS = new RegExp(String.raw`\b(?:Secs?\.|Sections?)\s+(${LIST})\s*,?\s*(?:of\s+)?((?:Rule\s+\d+(?:-[A-Z])?|Article\s+[IVX]+))\s*,?\s*(?:of\s+)?(?:the\s+)?(?:\d{4}\s+)?(?:Revised\s+)?(${CODE})`, "gi");
const RULES = new RegExp(String.raw`\bRule\s+(\d+(?:-[A-Z])?)\s+of\s+(?:the\s+)?(?:\d{4}\s+)?(?:Revised\s+)?(rules of (?:court|civil procedure|criminal procedure))`, "gi");
const ACTS: [RegExp, string][] = [
  [/\b(?:Republic Act|Rep\. Act|R\.\s?A\.|RA)\s*(?:Nos?\.?\s*)?(\d{2,5})\b/g, "Republic Act No."],
  [/\b(?:Presidential Decree|Pres\. Decree|P\.\s?D\.|PD)\s*(?:Nos?\.?\s*)?(\d{1,4}(?:-[A-Z])?)\b/g, "Presidential Decree No."],
  [/\b(?:Batas Pambansa|B\.\s?P\.|BP)\s*(?:Blg\.?|Bilang|Nos?\.?)\s*(\d{1,3})\b/g, "Batas Pambansa Blg."],
  [/\b(?:Executive Order|E\.\s?O\.|EO)\s*(?:Nos?\.?\s*)?(\d{1,4}(?:-[A-Z])?)\b/g, "Executive Order No."],
  [/\bCommonwealth Act\s*(?:Nos?\.?\s*)?(\d{1,3})\b/g, "Commonwealth Act No."],
  [/(?<!Republic |Commonwealth |Rep\. )\bAct\s+No\.\s*(\d{3,4})\b/g, "Act No."],
];

export function findCites(paras: string[], notes: string[], links: { text: string; url: string }[], own: string): Cite[] {
  const mine = new Set(numberKeys(own));
  const cases = new Map<string, Cite>();
  const laws = new Map<string, Cite>();
  const seen = (c: Cite, at: number) => {
    if (at && !c.at.includes(at)) c.at.push(at);
  };
  const law = (name: string, at: number) => {
    const c = laws.get(name) ?? { kind: "law" as const, name, at: [] };
    laws.set(name, c);
    seen(c, at);
  };

  [...paras.map((p, i) => [p, i + 1] as const), ...notes.map((p) => [p, 0] as const)].forEach(([raw, at]) => {
    const p = clean(raw);
    for (const m of p.matchAll(CASE)) {
      const keys = numberKeys(m[2]);
      const name = trimName(m[1]);
      if (!keys.length || keys.some((k) => mine.has(k)) || !/^[\p{Lu}\d]/u.test(name) || name.length < 6) continue;
      const known = keys.map((k) => cases.get(k)).find(Boolean);
      const c = known ?? { kind: "case" as const, name, number: clean(m[2]).replace(/G\s?\.?\s?R\.?/, "G.R."), at: [] };
      if (m[3] && !c.date) c.date = clean(m[3]);
      keys.forEach((k) => cases.set(k, c));
      seen(c, at);
    }
    for (const m of p.matchAll(BOOK)) {
      const name = trimName(m[1]);
      const key = nameKey(name);
      if (!/^[\p{Lu}]/u.test(name) || name.length < 6 || /G\s?\.?\s?R\.? ?No/.test(name)) continue;
      const known = cases.get(key) ?? [...cases.values()].find((c) => nameKey(c.name) === key);
      const c = known ?? { kind: "case" as const, name, number: clean(m[2]).replace("U. S.", "U.S."), ...(m[3] && { date: m[3] }), at: [] };
      cases.set(key, c);
      seen(c, at);
    }
    for (const [pattern, name] of ACTS) for (const m of p.matchAll(pattern)) law(`${name} ${m[1]}`, at);
    const code = (s: string) => CODES.find(([r]) => r.test(s))![1];
    for (const m of p.matchAll(ARTICLES)) for (const n of m[1].match(/\d+(?:-[A-Z])?/g) ?? []) law(`Article ${n}, ${code(m[2])}`, at);
    for (const m of p.matchAll(SECTIONS)) for (const n of m[1].match(/(?<![\w(])\d+(?:-[A-Z])?/g) ?? []) law(`Section ${n}, ${m[2].replace(/^\w/, (x) => x.toUpperCase())}, ${code(m[3])}`, at);
    for (const m of p.matchAll(RULES)) law(`Rule ${m[1]}, Rules of Court`, at);
  });

  // A footnote gives the number. The text above it only gives the name.
  const list = [...new Set(cases.values())];
  for (const c of list) {
    const key = nameKey(c.name);
    paras.forEach((p, i) => {
      if (nameKey(p).includes(key)) seen(c, i + 1);
    });
    c.at.sort((a, b) => a - b);
  }
  const all = [...list, ...[...laws.values()].sort((a, b) => b.at.length - a.at.length)];
  for (const { text, url } of links) {
    const keys = numberKeys(text);
    const name = nameKey(text);
    const c = all.find((x) => (x.kind === "case" ? keys.some((k) => numberKeys(x.number ?? "").includes(k)) || (name.length > 8 && name.includes(nameKey(x.name))) : lawIn(text, x.name)));
    if (c && !c.url) c.url = url;
  }
  return all.slice(0, 400);
}
function lawIn(text: string, name: string) {
  const found = ACTS.flatMap(([r, n]) => [...text.matchAll(r)].map((m) => `${n} ${m[1]}`));
  return found.length === 1 && found[0] === name;
}
