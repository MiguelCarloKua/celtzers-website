import assert from "node:assert/strict";
import { test, mock } from "node:test";
import { parse } from "../src/lib/gemini.ts";
import { decodePage, headingMark, nameCase, party, readDecision, readParagraphs, suggest } from "../src/lib/lawphil.ts";
import { lawphilUrl } from "../src/lib/link.ts";
import { makeDigest, pick } from "../src/lib/pipeline.ts";
import { linkSource, rouge } from "../src/lib/sources.ts";
import type { DigestEvent } from "../src/lib/types.ts";
import { page, SORTED, URL_ } from "./fixture.ts";

test("only Lawphil case pages are accepted", () => {
  assert.equal(lawphilUrl(" http://lawphil.net/a/b.html?x=1#y "), "https://lawphil.net/a/b.html");
  for (const bad of ["", "abc", "https://lawphil.net/", "https://lawphil.net.evil.com/a", "https://evil.com/lawphil.net/a", "https://lawphil.net@evil.com/a", "https://x@lawphil.net/a", "https://lawphil.net:8080/a", "file:///etc/passwd", "http://169.254.169.254/a"])
    assert.equal(lawphilUrl(bad), null, bad);
});

test("reads who, when and which court", () => {
  const d = readDecision(page(SORTED), URL_)!;
  assert.deepEqual(d.meta, {
    number: "G.R. No. 999999",
    date: "April 5, 2016",
    title: { first: "Pedro Reyes Jr.", second: "Mabuhay Trading Corporation and Juan Dela Cruz" },
    court: "Supreme Court",
    division: "Third Division",
    writer: "Peralta",
  });
});

test("sorts by headings, drops footnotes and signatures", () => {
  const d = readDecision(page(SORTED), URL_)!;
  assert.equal(d.sorted, true);
  assert.deepEqual(d.marks, ["skip", "facts", "facts", "skip", "facts", "skip", "issue", "skip", "ruling", "ruling"]);
  assert.match(d.paras.at(-1)!, /SO ORDERED\.$/);
});

test("says so when there are no clear sections", () => {
  const d = readDecision(page(SORTED.filter((p) => p.length > 40)), URL_)!;
  assert.equal(d.sorted, false);
  assert.ok(d.marks.every((m) => m === null));
});

test("suggests where sections start, in order", () => {
  const paras = ["This is a petition for review on certiorari.", "The parties signed a lease.", "The sole issue for resolution is whether the lease is void.", "The petition is denied.", "A lease needs consent.", "SO ORDERED."];
  assert.deepEqual(suggest(paras, paras.map(() => null)), ["facts", "facts", "issue", "ruling", "ruling", "ruling"]);
});

test("names are cut down to how a case is cited", () => {
  assert.equal(party("QUEZON CITY, as represented by MAYOR HERBERT BAUTISTA, CITY OF MANILA, as represented by MAYOR JOSEPH ESTRADA, and NAVOTAS CITY, Respondents."), "Quezon City, et al.");
  assert.equal(party("PRESIDENTIAL COMMISSION ON GOOD GOVERNMENT (PCGG) and JUAN CRUZ (in his capacity as chairman), respondents, ANA LIM, petitioners-in-intervention."), "Presidential Commission on Good Government (PCGG) and Juan Cruz");
});

test("clutter and hidden marks on real pages are removed", () => {
  const html = page(SORTED).replace('<table id="lwphl">', '<div id="so"><b>Reyes v. Mabuhay,</b> G.R. No. 999999 <a>Decision</a></div><table>').replace("spoiled, and", 'spoiled,<a class="nt">4</a>1wphi1 and');
  const d = readDecision(html.replace(", April 5, 2016", ""), URL_)!;
  assert.equal(d.meta.title.first, "Pedro Reyes Jr.");
  assert.equal(d.meta.date, "April 2016");
  assert.match(d.paras[2], /spoiled, and/);
});

test("headings", () => {
  const cases: [string, string | undefined][] = [
    ["The Facts of the Case", "facts"], ["Factual Antecedents", "facts"], ["The Ruling of the Court of Appeals", "facts"], ["CA Decision", "facts"],
    ["Issues", "issue"], ["The Issues Before the Court", "issue"], ["II. Issue:", "issue"],
    ["The Court's Ruling", "ruling"], ["The Ruling of the Court", "ruling"], ["Ruling of this Court", "ruling"],
    ["Issues were raised by the parties at trial.", undefined], ["The facts are not in dispute, as the parties agreed at trial.", undefined],
  ];
  for (const [h, want] of cases) assert.equal(headingMark(h), want, h);
});

test("a page that is not a decision is refused", () => {
  assert.equal(readDecision("<body><p>Welcome to the library.</p></body>", URL_), null);
  assert.equal(readDecision("", URL_), null);
});

test("old encodings and loose text", () => {
  assert.equal(decodePage(new Uint8Array([0x43, 0x41, 0x92, 0x73, 0x20, 0xd1])), "CA’s Ñ");
  assert.equal(decodePage(new TextEncoder().encode("Ñ")), "Ñ");
  assert.deepEqual(readParagraphs("<body>Before<p>One</p>Between <b>bold</b><p>Two</p></body>"), ["Before", "One", "Between bold", "Two"]);
});

test("names", () => {
  assert.equal(nameCase("PEOPLE OF THE PHILIPPINES"), "People of the Philippines");
  assert.equal(nameCase("JOMERITO S. SOLIMAN"), "Jomerito S. Soliman");
  assert.equal(nameCase("Quezon City"), "Quezon City");
});

test("a source counts only when its words agree", () => {
  const paras = SORTED;
  const line = "The Regional Trial Court ordered Reyes to pay the full price on June 9, 2012.";
  assert.deepEqual(linkSource(line, [5], paras), { sources: [5], how: "cited" });
  assert.deepEqual(linkSource(line, [10, 99, -1], paras), { sources: [5], how: "matched" });
  assert.deepEqual(linkSource("The vessel sank near Cebu during a typhoon.", [2], paras), { sources: [], how: "none" });
});

test("scores", () => {
  assert.deepEqual(rouge("a b c", "a b c"), { one: 1, l: 1 });
  assert.equal(rouge("c b a", "a b c").one, 1);
  assert.ok(rouge("c b a", "a b c").l < 0.5);
  assert.deepEqual(rouge("a", ""), { one: 0, l: 0 });
});

test("AI answers are cleaned, and cut-off ones are refused", () => {
  const reply = (text: string, finishReason = "STOP") => ({ candidates: [{ finishReason, content: { parts: [{ text }] } }] });
  const got = parse(reply(JSON.stringify({ issues: [{ text: "- **Whether** a buyer must pay the full price [7].", sources: ["7"] }, { text: "" }, 5] })), SORTED, "issue");
  assert.equal(got.issues.length, 1);
  assert.equal(got.issues[0].text, "Whether a buyer must pay the full price.");
  assert.deepEqual(got.issues[0].sources, [7]);
  assert.throws(() => parse(reply("{}", "MAX_TOKENS"), SORTED, "issue"));
  assert.throws(() => parse(reply("not json"), SORTED, "issue"));
  assert.throws(() => parse({}, SORTED, "issue"));
});

test("reading directions", () => {
  const marks = ["facts", null, "issue", "ruling", "skip"] as const;
  assert.deepEqual(pick([...marks], ["facts"]), [1, 2]);
  assert.deepEqual(pick([...marks], ["ruling", "issue"]), [4, 3]);
});

const answers = {
  facts: { facts: [{ text: "Mabuhay Trading Corporation sold rice to Pedro Reyes.", sources: [2] }], history: [{ text: "The RTC ordered Reyes to pay the full price of one hundred sacks.", sources: [5], date: "June 9, 2012" }] },
  issues: { issues: [{ text: "Whether a buyer must pay the full price for spoiled goods.", sources: [7] }] },
  outcome: { outcome: [{ text: "The petition is granted.", sources: [10] }], reasons: [{ text: "A buyer may withhold a proportionate part of the price for defective goods.", sources: [9] }] },
};
async function run(html: string | number | Error, input: Partial<Parameters<typeof makeDigest>[0]> = {}, gemini?: () => Response) {
  process.env.GEMINI_API_KEY = "test";
  const events: DigestEvent[] = [];
  const m = mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (String(url).includes("googleapis")) {
      if (gemini) return gemini();
      const body = String(init.body);
      const a = body.includes('\\"facts\\":') ? answers.facts : body.includes('\\"issues\\"') ? answers.issues : answers.outcome;
      return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(a) }] } }] });
    }
    if (html instanceof Error) throw html;
    if (html === 302) return new Response(null, { status: 302, headers: { location: "http://169.254.169.254/latest" } });
    return typeof html === "number" ? new Response("", { status: html }) : new Response(html);
  });
  const log = mock.method(console, "error", () => {});
  await makeDigest({ url: URL_, direction: "forward", ...input }, (e) => events.push(e), new AbortController().signal);
  m.mock.restore();
  log.mock.restore();
  return events;
}
const last = (e: DigestEvent[]) => e.at(-1)!;

test("makes a whole digest, one honest step at a time", async () => {
  const e = await run(page(SORTED));
  assert.deepEqual(e.filter((x) => x.type === "step" && x.done).map((x) => x.type === "step" && x.step), ["open", "sort", "facts", "issue", "ruling"]);
  const end = last(e);
  assert.ok(end.type === "done");
  assert.equal(end.digest.id, "g-r-no-999999-forward");
  assert.deepEqual(Object.keys(end.digest.paras), ["2", "5", "7", "9", "10"]);
  assert.equal(end.digest.parts.history[0].date, "June 9, 2012");
});

test("asks the reader to sort, then uses their marks", async () => {
  const html = page(SORTED.filter((p) => p.length > 40));
  const asked = last(await run(html));
  assert.ok(asked.type === "sort");
  assert.equal(last(await run(html, { marks: asked.paras.map((_, i) => (i < 3 ? "facts" : i === 3 ? "issue" : "ruling")) })).type, "done");
});

test("every failure has its own message", async () => {
  const kind = async (...a: Parameters<typeof run>) => {
    const e = last(await run(...a));
    return e.type === "problem" ? e.kind : e.type;
  };
  assert.equal(await kind(404), "link");
  assert.equal(await kind(500), "down");
  assert.equal(await kind(new TypeError("fetch failed")), "down");
  assert.equal(await kind(302), "link");
  assert.equal(await kind("<p>hello</p>"), "link");
  assert.equal(await kind(page(SORTED), {}, () => new Response("bad key", { status: 403 })), "setup");
  assert.equal(await kind(page(SORTED), {}, () => new Response("slow down", { status: 429 })), "busy");
  assert.equal(await kind(page(SORTED), {}, () => Response.json({})), "half");
});

test("each visitor and the whole site have a limit", async () => {
  const { mayMake } = await import("../src/lib/limit.ts");
  const at = 1_000_000;
  const tries = Array.from({ length: 13 }, () => mayMake("one", at));
  assert.equal(tries.filter(Boolean).length, 12);
  assert.equal(mayMake("two", at), true);
  assert.equal(mayMake("one", at + 11 * 60_000), true);
  let made = 0;
  for (let i = 0; i < 300; i++) if (mayMake(`v${i}`, at + 12 * 60_000)) made++;
  assert.ok(made > 50 && made <= 120);
});

test("a page that is too large is dropped before it is all read", async () => {
  const { readUpTo } = await import("../src/lib/limit.ts");
  let sent = 0;
  const endless = new ReadableStream({ pull(c) { sent += 1000; c.enqueue(new Uint8Array(1000)); } });
  assert.equal(await readUpTo(new Response(endless), 10_000), null);
  assert.ok(sent < 20_000);
  assert.equal((await readUpTo(new Response("hello"), 10))!.length, 5);
});
