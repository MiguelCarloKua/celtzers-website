import * as cheerio from "cheerio";
import { lawphilUrl } from "./link.ts";
import type { CaseMeta, Mark } from "./types.ts";

export interface Decision {
  meta: CaseMeta;
  /** The body of the decision, one entry per paragraph. */
  paras: string[];
  /** What each paragraph belongs to, from the headings. null when no heading covers it. */
  marks: (Mark | null)[];
  /** True when the decision itself has headings for the facts, the issue and the ruling. */
  sorted: boolean;
  /** The footnotes, which name most of the cases a decision relies on. */
  notes: string[];
  /** Links to other Lawphil pages that are in the text itself. */
  links: { text: string; url: string }[];
  /** Separate opinions that Lawphil lists above the decision. */
  opinions: { name: string; url: string; hash: string }[];
}

// Lawphil hides a mark such as "1wphi1" inside its text.
const MARKER = /(?:1[^\sa-z]{0,4}[a-zâ]{0,3}[^\sa-z]{0,2}|a?vv|w|law)phi[1l](?:\.n[eè]t)?/g;
const tidy = (s: string) => s.replace(MARKER, "").replace(/[\s\u00a0]+/g, " ").trim();

/** Lawphil has pages in both encodings and does not always say which. */
export function decodePage(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

const BLOCKS = "p, center, blockquote, h1, h2, h3, h4, h5, li, pre, td, div";

const isNotes = (p: string) => /^footnotes?\s*:?$/i.test(p);
const BREAK = "\u2021"; // Stands where a part of the page starts.

/** Every paragraph on the page, footnotes included. `parts` are the names of places where a new text starts. */
function readAll(html: string, parts: string[] = []): string[] {
  const $ = cheerio.load(html);
  $("[name], [id]").each((_, el) => {
    const name = parts.find((n) => n && (n === $(el).attr("name") || n === $(el).attr("id")));
    if (name) $(el).before(`<p>${BREAK}${parts.indexOf(name)}</p>`);
  });
  // Footnote numbers, and the list of separate opinions above some decisions.
  $("script, style, sup, noscript, #so, a.nt").remove();
  $('a[href^="#"]').each((_, a) => {
    if (/^[\s[(]*(\d{1,3}|[*†]+)[\])\s]*$/.test($(a).text())) $(a).remove();
  });
  $("br").replaceWith("\n");
  const root = $("#lwphl").length ? $("#lwphl").first() : $("body");
  const out: string[] = [];

  // Walk in page order, so text that sits beside a nested block is not lost.
  const walk = (el: ReturnType<typeof $>) => {
    let loose = "";
    const flush = () => {
      const pieces = loose.split(/\n\s*\n/).map(tidy).filter(Boolean);
      out.push(...pieces);
      loose = "";
    };
    el.contents().each((_, node) => {
      const child = $(node);
      if (node.type === "text") loose += child.text();
      else if (node.type === "tag") {
        if (child.is(BLOCKS) || child.find(BLOCKS).length) {
          flush();
          walk(child);
        } else loose += child.text();
      }
    });
    flush();
  };
  walk(root);
  return out.filter(meaningful);
}
const upToNotes = (all: string[]) => (all.some(isNotes) ? all.slice(0, all.findIndex(isNotes)) : all);
export const readParagraphs = (html: string) => upToNotes(readAll(html));

/** The paragraphs of each separate opinion on one page. `hashes` says where each one starts; "" is the top of the page. */
export function readOpinions(html: string, hashes: string[]): string[][] {
  const all = readAll(html, hashes);
  return hashes.map((hash, i) => {
    const from = hash ? all.indexOf(`${BREAK}${i}`) : 0;
    if (from === -1) return [];
    const rest = all.slice(from + (hash ? 1 : 0));
    const end = rest.findIndex((p) => p.startsWith(BREAK));
    const text = upToNotes(end === -1 ? rest : rest.slice(0, end));
    // The case's names come first, then a heading such as DISSENTING OPINION, then the author.
    const head = text.findIndex((p) => /\bO\s*P\s*I\s*N\s*I\s*O\s*N\b/i.test(p) && p.length < 60);
    const body = text.slice(head + 1);
    if (/^[^a-z]{2,60}?,?\s*(?:C|S?A)?\.?\s?J\.?\s*[:.,]*$/.test(body[0] ?? "")) body.shift();
    if (/^.{2,60}Justice\.?$/.test(body.at(-1) ?? "")) body.pop();
    return body;
  });
}

function readLinks(html: string, url: string): Pick<Decision, "links" | "opinions"> {
  const $ = cheerio.load(html);
  const to = (href: string | undefined) => {
    try {
      const u = new URL(href ?? "", url);
      return { url: lawphilUrl(u.href), hash: decodeURIComponent(u.hash.slice(1)) };
    } catch {
      return { url: null, hash: "" };
    }
  };
  const here = lawphilUrl(url);
  const opinions = $("div#so")
    .first()
    .html()
    ?.split(/<br\s*\/?>/i)
    .flatMap((row) => {
      const piece = cheerio.load(row, null, false);
      const at = to(piece("a[href]").first().attr("href"));
      const name = tidy(piece.root().text()).replace(/^[^\p{L}]+/u, "").replace(/,?\s*\[J\]\.?$/i, "").slice(0, 120);
      return at.url && at.url !== here && /opinion/i.test(name) ? [{ name, url: at.url, hash: at.hash }] : [];
    });
  $("#so").remove();
  const links = $("a[href]")
    .toArray()
    .flatMap((a) => {
      const at = to($(a).attr("href")).url;
      const text = tidy($(a).text());
      return at && at !== here && text && /\/(judjuris|statutes|consti)/.test(at) ? [{ text, url: at }] : [];
    });
  return { links, opinions: (opinions ?? []).slice(0, 8) };
}

function meaningful(p: string) {
  const bare = p.replace(/[\sxX*#.\-–—_]/g, "");
  return bare.length > 1;
}

const NUMBER = /\b(?:G\.\s?R\.|A\.\s?M\.|A\.\s?C\.|UDK|B\.\s?M\.)\s*(?:Nos?\.)?\s*[A-Z]{0,3}-?[\dA-Z][\w-]*/;
const DATE =
  /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\b/i;
const OPENING = /^(D\s*E\s*C\s*I\s*S\s*I\s*O\s*N|R\s*E\s*S\s*O\s*L\s*U\s*T\s*I\s*O\s*N)\b/i;

const SMALL = new Set(["and", "of", "the", "for", "in", "on", "by", "ng", "mga", "sa", "at", "to", "a", "an", "as"]);
const KEEP = /^(SPARK|SSS|GSIS|BIR|CIR|NLRC|COA|COMELEC|DAR|DENR|II|III|IV|JR\.?|SR\.?|[A-Z]\.|([A-Z]\.){2,}|BPI|PNB|PLDT|MERALCO)$/;

/** Lawphil prints names in capitals. Leave names alone if they are already mixed case. */
export function nameCase(s: string): string {
  const letters = s.replace(/\b(et al|and|of|the|represented by)\b/g, "").replace(/\P{L}/gu, "");
  if (letters.replace(/\p{Lu}/gu, "").length > letters.length * 0.3) return s;
  return s
    .split(" ")
    .map((w, i) => {
      const bare = w.replace(/[(),;]/g, "");
      if (/^(JR|SR)\.?$/i.test(bare)) return w[0].toUpperCase() + w.slice(1).toLowerCase();
      if (KEEP.test(bare) || /^\([A-Z]{2,10}\)$/.test(w.replace(/[,;.]+$/, ""))) return w;
      const low = w.toLowerCase();
      if (i > 0 && SMALL.has(low.replace(/[(),;]/g, ""))) return low;
      if (/^et$|^al\.?,?$/.test(low)) return low;
      return low.replace(/(^|[-('"“‘/])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
    })
    .join(" ");
}

const ROLE_WORD = /\b(?:plaintiff|defendant|accused|petitioner|respondent|appellant|appellee|complainant|movant|intervenor|oppositor)s?(?:-in-intervention)?\b/i;

/** One side of a case, as a digest would name it: no roles, no "represented by". */
export function party(raw: string): string {
  let s = tidy(raw).replace(/\*+/g, "").replace(/^[\s.,;:\])]+/, "");
  // A second group ("x, respondents, y, petitioners-in-intervention") is not part of the name.
  const role = s.search(ROLE_WORD);
  if (role > 0) s = s.slice(0, role);
  s = s
    .replace(/\([^)]*\bcapacity\b[^)]*\)/gi, "")
    .replace(/,?\s*(?:as\s+|herein\s+|duly\s+)*represented\s+(?:herein\s+)?(?:this act )?by\b[^,]*/gi, "")
    .replace(/,?\s*(?:namely|in (?:his|her|their|its) (?:\w+ )*capacity)\b.*$/i, "")
    .replace(/,?\s*minor, for (?:her|him)self\b.*$/i, "");
  s = tidy(s).replace(/\s+,/g, ",").replace(/[\s,;(]+$/, "");
  if (!/(?:\bal|\bjr|\bsr|\binc|\bco|\bcorp|\bltd|\b\p{L})\.$/iu.test(s)) s = s.replace(/\.+$/, "");
  s = nameCase(s);
  // Long lists read better the way lawyers cite them.
  const names = s.split(/,\s+(?!(?:Jr|Sr|Inc|Ltd|Corp|Co|II|III|IV)\b)/i);
  return names.length > 2 || (names.length === 2 && s.length > 90) ? `${names[0]}, et al.` : s;
}

const MONTHS = "January February March April May June July August September October November December".split(" ");
/** Some pages leave out the date. The address still has the month: /juri2010/feb2010/ */
function monthFrom(url: string): string {
  const m = url.match(/\/([a-z]{3})(\d{4})\//i);
  const name = m && MONTHS.find((x) => x.toLowerCase().startsWith(m[1].toLowerCase()));
  return name ? `${name} ${m![2]}` : "";
}

export function readMeta(head: string[], after: string[], url: string): CaseMeta {
  const top = head.join("\n");
  const number = tidy(top.match(NUMBER)?.[0] ?? "").replace(/G\.\s+R\./, "G.R.");
  const date = (top.match(DATE)?.[0] ?? "").replace(/^\w+/, (m) => m[0].toUpperCase() + m.slice(1).toLowerCase());

  // The parties come after the number, date and division, and before DECISION.
  const flat = tidy(head.join(" "));
  const at = flat.search(/[\s,.;*]+(?:vs?\.|versus|vs)\s/i);
  let first = "";
  let second = "";
  if (at > 0) {
    const before = flat.slice(0, at);
    let from = 0;
    for (const r of [NUMBER, DATE, /\b(?:DIVISION|EN BANC|Manila|Baguio City)\b/, /\bSUPREME COURT\b/]) {
      for (const m of before.matchAll(new RegExp(r.source, r.flags.replace("g", "") + "g"))) from = Math.max(from, m.index + m[0].length);
    }
    first = party(before.slice(from).replace(/^[\s\])*:,.;-]+/, ""));
    second = party(flat.slice(at).replace(/^[\s,.;*]+(?:vs?\.?|versus)\s+/i, ""));
  }

  const division = /\ben banc\b/i.test(top)
    ? "En Banc"
    : (top.match(/\b(First|Second|Third|Special First|Special Second|Special Third)\s+Division\b/i)?.[0] ?? "");
  const opening = after.slice(0, 3).join("\n");
  const writer = opening.match(/^\s*(\p{L}[\p{L} .,'’-]{1,60}?),?\s*((?:C|S?A)?\.?\s?J)\.?\s*(?:,\s*)?[:.]/mu);

  return {
    number,
    date: date || monthFrom(url),
    title: { first, second },
    // Everything under /judjuris/ on Lawphil is a Supreme Court decision. Looking
    // for a court's name in the text finds the lower court instead.
    court: /\/judjuris\//i.test(url) ? "Supreme Court" : "",
    division: division.toLowerCase().replace(/(^|\s)\w/g, (m) => m.toUpperCase()),
    writer: writer ? nameCase(tidy(writer[1])) : /^per curiam/im.test(opening) ? "the whole Court" : "",
  };
}

const LOWER = /\b(rtc|ca|mtc|metc|mtcc|nlrc|lower courts?|trial court|court of appeals|appellate|labor arbiter|ombudsman|sandiganbayan|cta|comelec|panel|la)\b/i;

/** What a heading introduces, or undefined when the paragraph is not a heading we know. */
export function headingMark(p: string): Mark | undefined {
  if (p.length > 90 || /[a-z][.;]$/.test(p)) return undefined;
  const h = p.replace(/^[\sIVXivx\d]+[.)]\s*/, "").replace(/[:.]+$/, "").trim();
  if (h.split(" ").length > 9) return undefined;
  if (/\b(rulings?|decision|resolution|findings)\b/i.test(h) && LOWER.test(h)) return "facts";
  if (/^(the\s+)?(parties'?\s+)?(sole\s+|main\s+|core\s+|principal\s+|procedural\s+|substantive\s+)?(issues?|assignment of errors?|errors assigned)(\s+(before|for|presented|to be|and)\b.*)?$/i.test(h)) return "issue";
  if (/^(the\s+|a\s+|brief\s+)?(statement of (the\s+)?)?(relevant\s+|undisputed\s+|material\s+|procedural\s+)?(facts?|factual (antecedents|background|milieu|backdrop)|antecedents?( facts| proceedings)?|background( facts)?|case)(\s+(of|and)\b.*)?$/i.test(h)) return "facts";
  if (/^((the|our|this)\s+)?(supreme\s+)?(court[’']?s?\s+)?(rulings?|held|holding|discussion|disposition)(\s+of (the|this) (supreme\s+)?court)?$/i.test(h)) return "ruling";
  return undefined;
}

export function markSections(paras: string[]): { marks: (Mark | null)[]; sorted: boolean } {
  let now: Mark | null = null;
  const seen = new Set<Mark>();
  const marks = paras.map((p) => {
    const m = headingMark(p);
    if (m) {
      // "The facts" cannot start again once the court has begun to rule.
      if (!(now === "ruling" && m === "facts")) now = m;
      seen.add(now!);
      return "skip" as Mark;
    }
    return now;
  });
  const sorted = seen.has("facts") && seen.has("issue") && seen.has("ruling");
  return { marks, sorted };
}

const ISSUE_START = /\b(?:issues?|assign(?:ed|ment of) errors?|errors? (?:of law|assigned)|questions?)\b.{0,80}(?::|\bfollowing\b|\bwhether\b)|^(?:the )?(?:sole |main |core |pivotal |principal )?(?:issue|question)\b.{0,60}\bis\b|\bresolve the .{0,30}issue\b/i;
const RULING_START = /^(?:we |the court )(?:finds?|grants?|den(?:y|ies)|rules?|affirms?|dismiss(?:es)?|resolves? to)\b|^(?:the|this|both|these|petitioners?[’']s?) (?:\w+ ){0,3}(?:petitions?|(?<!of )appeals?|arguments?|contentions?) (?:is|are|must|should|has|have|lacks?|deserves?|fails?)\b/i;

/** A best guess for a decision without clear headings. The reader always confirms it. */
export function suggest(paras: string[], marks: (Mark | null)[]): (Mark | null)[] {
  const out = marks.map((m) => (m === "skip" ? null : m));
  const has = (m: "facts" | "issue" | "ruling") => out.indexOf(m);
  const put = (m: "facts" | "issue" | "ruling", at: number, end: number) => {
    for (let i = at; i < end; i++) out[i] = m;
  };
  if (has("facts") === -1) put("facts", 0, [has("issue"), has("ruling"), paras.length].find((n) => n > -1)!);
  else put("facts", 0, has("facts"));
  if (has("ruling") === -1) {
    const from = Math.max(has("issue") + 1, 2);
    const at = paras.findIndex((p, i) => i >= from && RULING_START.test(p));
    if (at > -1) put("ruling", at, paras.length);
  }
  if (has("issue") === -1) {
    const end = has("ruling") === -1 ? paras.length : has("ruling");
    const at = paras.findIndex((p, i) => i > 0 && i < end && p.length < 900 && ISSUE_START.test(p));
    if (at > -1) put("issue", at, end);
  }
  // Fill what headings left open, so each part runs up to the next one.
  let now: Mark | null = null;
  return out.map((m) => (now = m ?? now));
}

/** Reads a Lawphil page. Returns null when the page is not a court decision. */
export function readDecision(html: string, url: string): Decision | null {
  const whole = readAll(html);
  const all = upToNotes(whole);
  const open = all.findIndex((p) => OPENING.test(p) && p.length < 40);
  const versus = all.findIndex((p) => /\bvs?\.|\bversus\b/i.test(p));
  if (open === -1 && versus === -1) return null;

  const start = open === -1 ? versus : open;
  const head = all.slice(0, open === -1 ? versus + 2 : open);
  let paras = all.slice(start + 1);
  const meta = readMeta(head, paras, url);
  if (!meta.number) return null;

  // Drop the author line, and the signatures after the order.
  if (/^[^a-z]{2,60}?,?\s*(?:C|S?A)?\.?\s?J\.?\s*[:.,]*$/.test(paras[0] ?? "") || /^per curiam/i.test(paras[0] ?? "")) paras = paras.slice(1);
  let last = -1;
  paras.forEach((p, i) => {
    if (/\bSO\s+ORDERED\b/i.test(p)) last = i;
  });
  if (last > 0) paras = paras.slice(0, last + 1);
  if (paras.join(" ").length < 600) return null;

  return { meta, paras, notes: whole.slice(all.length + 1), ...readLinks(html, url), ...markSections(paras) };
}
