import assert from "node:assert/strict";
import { test } from "node:test";
import { digestFile, readDigest, readFile, readStudy } from "../src/lib/check.ts";
import { citationText } from "../src/lib/cite.ts";
import { findCites } from "../src/lib/cites.ts";
import { compare } from "../src/lib/diff.ts";
import example from "../src/lib/example.json" with { type: "json" };
import { mayMake, whatIsLeft } from "../src/lib/limit.ts";
import { fromCitation } from "../src/lib/link.ts";
import { digestBlocks } from "../src/lib/paper.ts";
import { DEFAULTS, mendSettings } from "../src/lib/settings.ts";
import { adopt, type Backend, migrate, OLD_KEY, openLocalStorage, type Records, same } from "../src/lib/storage.ts";
import { addDays, cardsOf, DAYS, hideNames, isDue, next, progress, quiz, recitation, sitting } from "../src/lib/study.ts";
import { type Digest, PART_ORDER } from "../src/lib/types.ts";

const line = (text: string, i = 0, part = "facts") => ({ id: `${part}-${i}`, text, sources: [i + 1], how: "matched" as const });
function digest(n: number, over: object = {}): Digest {
  return readDigest({
    id: `g-r-no-${n}`,
    url: `https://lawphil.net/judjuris/juri2016/apr2016/gr_${n}_2016.html`,
    direction: "forward",
    madeAt: "2026-01-02T03:04:05.000Z",
    meta: { number: `G.R. No. ${n}`, title: { first: `Ana Number${n}`, second: "Baybay Lending Cooperative" }, date: "April 5, 2016", court: "Supreme Court", division: "", writer: "" },
    parts: { facts: [line(`Ana Number${n} signed note ${n}.`)], history: [], issue: [line(`Whether note ${n} is valid.`)], ruling: [line(`Note ${n} is void.`)], reasons: [line(`Reason ${n}.`)] },
    paras: { 1: "A paragraph." },
    ...over,
  })!;
}
/** What the first version of the site saved, before there were other parts. */
const old = (n: number) => {
  const { id, url, direction, madeAt, meta, parts, paras } = digest(n);
  return { id, url, direction, madeAt, meta, parts: { facts: parts.facts, history: [], issue: parts.issue, ruling: parts.ruling, reasons: parts.reasons }, paras };
};

class FakeStorage {
  map = new Map<string, string>();
  room = Infinity;
  get length() {
    return this.map.size;
  }
  key = (i: number) => [...this.map.keys()][i] ?? null;
  getItem = (k: string) => this.map.get(k) ?? null;
  removeItem = (k: string) => void this.map.delete(k);
  clear = () => this.map.clear();
  setItem = (k: string, v: string) => {
    const rest = [...this.map].reduce((n, [a, b]) => (a === k ? n : n + b.length), 0);
    if (rest + v.length > this.room) throw new Error("QuotaExceededError");
    this.map.set(k, v);
  };
}
function memory(over: Partial<Backend> = {}): Backend & { map: Map<string, unknown> } {
  const map = new Map<string, unknown>();
  return {
    map,
    kind: "indexeddb",
    all: async () => [...map] as Records,
    get: async (keys) => keys.map((k) => [k, structuredClone(map.get(k))]),
    put: async (changes) => changes.forEach(([k, v]) => (v === undefined ? map.delete(k) : map.set(k, structuredClone(v)))),
    ...over,
  };
}

// Moving to the new storage

test("old digests move over, and the old list goes only after that", async () => {
  const local = new FakeStorage();
  local.setItem(OLD_KEY, JSON.stringify([old(1), old(2)]));
  const to = memory();
  const r = await migrate(local, to, readDigest);
  assert.deepEqual([r.moved, r.unreadable, r.found.length], [true, 0, 2]);
  assert.equal(local.getItem(OLD_KEY), null);
  const d = to.map.get("d:g-r-no-1") as Digest;
  assert.equal(d.parts.ruling[0].text, "Note 1 is void.");
  assert.deepEqual(d.parts.doctrine, []);
});

test("nothing is lost when the new storage fails or saves something else", async () => {
  for (const to of [memory({ put: () => Promise.reject(new Error("full")) }), memory({ put: async () => {} }), memory({ kind: "visit" })]) {
    const local = new FakeStorage();
    const raw = JSON.stringify([old(1)]);
    local.setItem(OLD_KEY, raw);
    const r = await migrate(local, to, readDigest);
    assert.deepEqual([r.moved, r.found.length, local.getItem(OLD_KEY)], [false, 1, raw]);
  }
});

test("what cannot be read is left where it was", async () => {
  const local = new FakeStorage();
  local.setItem(OLD_KEY, JSON.stringify([old(1), { id: "broken" }]));
  const r = await migrate(local, memory(), readDigest);
  assert.deepEqual([r.moved, r.unreadable], [true, 1]);
  assert.equal(local.getItem(OLD_KEY), '[{"id":"broken"}]');
  local.setItem(OLD_KEY, "[{not json");
  assert.equal((await migrate(local, memory(), readDigest)).unreadable, 1);
  assert.equal(local.getItem(OLD_KEY), "[{not json");
});

test("a moved digest never replaces a different one, and moving twice adds nothing", async () => {
  const local = new FakeStorage();
  const to = memory();
  to.map.set("d:g-r-no-1", { ...digest(1), favorite: true });
  local.setItem(OLD_KEY, JSON.stringify([old(1)]));
  await migrate(local, to, readDigest);
  assert.deepEqual([...to.map.keys()], ["d:g-r-no-1", "d:g-r-no-1-2"]);
  assert.equal((to.map.get("d:g-r-no-1") as Digest).favorite, true);
  local.setItem(OLD_KEY, JSON.stringify([old(2)]));
  await migrate(local, to, readDigest);
  local.setItem(OLD_KEY, JSON.stringify([old(2)]));
  await migrate(local, to, readDigest);
  assert.equal(to.map.size, 3);
});

test("localStorage saves every change or none", async () => {
  const local = new FakeStorage();
  const b = openLocalStorage(local as unknown as Storage);
  await b.put([["a", "one"], ["b", "two"]]);
  local.room = 30;
  await assert.rejects(b.put([["a", "changed"], ["b", undefined], ["c", "x".repeat(50)]]));
  assert.deepEqual(Object.fromEntries(await b.all()), { a: "one", b: "two" });
});

test("what was kept in localStorage comes back to IndexedDB, and nothing is replaced", async () => {
  const local = new FakeStorage();
  await openLocalStorage(local as unknown as Storage).put([["d:g-r-no-1", digest(1, { favorite: true })], ["d:g-r-no-2", digest(2)], ["s:x", { why: 1 }]]);
  const broken = memory({ put: () => Promise.reject(new Error("full")) });
  await assert.rejects(adopt(local as unknown as Storage, broken));
  assert.equal(local.length, 3);
  const to = memory();
  to.map.set("d:g-r-no-1", digest(1)).set("s:x", { issue: 1 });
  await adopt(local as unknown as Storage, to);
  assert.deepEqual([...to.map.keys()], ["d:g-r-no-1", "s:x", "d:g-r-no-1-2", "d:g-r-no-2"]);
  assert.equal((to.map.get("d:g-r-no-1") as Digest).favorite, undefined);
  assert.deepEqual(to.map.get("d:g-r-no-1-2"), digest(1, { id: "g-r-no-1-2", favorite: true }));
  assert.deepEqual(to.map.get("s:x"), { issue: 1, why: 1 });
  assert.equal(local.length, 0);
});

// Files

test("a digest file comes back the same, without how the sender filed it", () => {
  const d: Digest = { ...digest(1), folder: "f-1", favorite: true, tags: ["x"] };
  d.parts.facts[0] = { ...d.parts.facts[0], checked: true, note: "mine", highlight: "coral" };
  const open = (raw: string) => {
    const f = readFile(raw);
    assert.ok(f.kind === "digest");
    return f.digest;
  };
  const plain = open(digestFile(d, false));
  assert.deepEqual([plain.folder, plain.favorite, plain.tags], [undefined, undefined, undefined]);
  assert.deepEqual([plain.parts.facts[0].checked, plain.parts.facts[0].note], [undefined, undefined]);
  assert.equal(plain.parts.facts[0].text, d.parts.facts[0].text);
  assert.equal(open(digestFile(d, true)).parts.facts[0].note, "mine");
  assert.equal(d.parts.facts[0].checked, true);
});

test("bad files are refused with a message a reader understands", () => {
  const cases: [string, RegExp][] = [
    ["", /not a Lawlite file/],
    ["{", /not a Lawlite file/],
    ["[]", /not made by Lawlite/],
    ['{"lawlite":"other","version":1}', /not made by Lawlite/],
    ['{"lawlite":"digest","version":2}', /newer version/],
    ['{"lawlite":"digest","version":1,"digest":{"id":"a"}}', /damaged/],
  ];
  for (const [raw, message] of cases) assert.throws(() => readFile(raw), message, raw);
});

test("only known fields get in, and links must be to Lawphil", () => {
  const d = digest(1);
  for (const url of ["javascript:alert(1)", "https://evil.com/a", "https://lawphil.net.evil.com/a"]) assert.equal(readDigest({ ...d, url }), null);
  for (const id of ["../x", "__proto__", "A", "", "example", 4]) assert.equal(readDigest({ ...d, id }), null, String(id));
  const got = readDigest({
    ...d,
    extra: 1,
    cites: [{ kind: "case", name: "A v. B", at: [1, -1, "2"], url: "javascript:alert(1)" }, { kind: "x", name: "no" }],
    opinions: [{ name: "x", url: "https://evil.com", from: 1, to: 2 }],
    parts: { ...d.parts, facts: [{ id: "<img>", text: "a\u202eb\u0000c", sources: [1, 1.5, "3"], how: "sure", highlight: "red; background:url(x)" }, 5, null] },
  })!;
  assert.equal("extra" in got, false);
  assert.deepEqual(got.cites, [{ kind: "case", name: "A v. B", at: [1] }]);
  assert.equal(got.opinions, undefined);
  assert.deepEqual(got.parts.facts, [{ id: "facts-0", text: "abc", sources: [1], how: "none" }]);
});

test("a backup keeps what is good and counts what is not", () => {
  const raw = JSON.stringify({ lawlite: "backup", version: 1, digests: [digest(1), { id: "x" }], folders: [{ id: "f-1", name: " Civil Law ", order: 0 }, {}], reviewers: [{ id: "r-1", name: "Mid", digests: ["g-r-no-1", "BAD"], parts: ["issue", "nope"] }], study: { "g-r-no-1": { issue: { box: 2, due: "2026-01-01", seen: 3, missed: 1 }, bad: { box: -1 } } }, settings: { theme: "dark", paper: "poster" } });
  const f = readFile(raw);
  assert.ok(f.kind === "backup");
  const b = f.backup;
  assert.deepEqual([b.digests.length, b.dropped, b.folders[0].name], [1, 2, "Civil Law"]);
  assert.deepEqual([b.reviewers[0].digests, b.reviewers[0].parts], [["g-r-no-1"], ["issue"]]);
  assert.deepEqual(Object.keys(b.study["g-r-no-1"]), ["issue"]);
  assert.deepEqual([b.settings!.theme, b.settings!.paper], ["dark", "a4"]);
});

test("the example passes the same check as any saved digest", () => {
  const d = readDigest({ ...example, id: "copy" })!;
  assert.ok(same({ ...d, id: "example" }, { ...example, ...("madeAt" in example ? { madeAt: d.madeAt } : {}) }));
});

// Settings

test("settings fall back one by one", () => {
  assert.deepEqual(mendSettings(null), DEFAULTS);
  assert.deepEqual(mendSettings({ theme: "dark", size: 5, cards: 7, keys: "yes", extras: ["opinions", "x", "doctrine"], student: "Ana\u0000 Cruz", unknown: 1 }), { ...DEFAULTS, theme: "dark", extras: ["doctrine", "opinions"], student: "Ana Cruz" });
  assert.equal(mendSettings({ professor: "x".repeat(500) }).professor.length, 80);
});

// Citations and cases cited

test("citation formats", () => {
  const m = { ...digest(188372).meta, title: { first: "Lim", second: "Cruz" }, date: "September 5, 2015" };
  assert.equal(citationText(m, "court"), "Lim v. Cruz, G.R. No. 188372, September 5, 2015.");
  assert.equal(citationText(m, "bluebook"), "Lim v. Cruz, G.R. No. 188372 (S.C., Sept. 5, 2015) (Phil.).");
  assert.equal(citationText(m, "apa"), "Lim v. Cruz, G.R. No. 188372 (Supreme Court of the Philippines, September 5, 2015).");
  assert.equal(citationText({ ...m, title: { first: "", second: "" }, date: "" }, "court"), "G.R. No. 188372.");
});

test("cases and laws cited are found, and a link is never made up", () => {
  const found = findCites(
    ["In Lim v. Baybay Lending Cooperative, G.R. No. 888881, May 12, 2014, the Court reduced the interest.", "Republic Act No. 7394 protects buyers. G.R. No. 999999 is this case."],
    [],
    [{ text: "Republic Act No. 7394", url: "https://lawphil.net/statutes/repacts/ra1992/ra_7394_1992.html" }],
    "G.R. No. 999999"
  );
  const lim = found.find((c) => c.kind === "case" && c.number?.includes("888881"))!;
  assert.match(lim.name, /Lim v\. Baybay/);
  assert.equal(lim.url, undefined);
  assert.deepEqual(lim.at, [1]);
  assert.match(found.find((c) => c.name.includes("7394"))!.url!, /ra_7394/);
  assert.ok(!found.some((c) => c.number?.includes("999999")));
});

test("a G.R. number needs a date before it can become a link", () => {
  assert.equal(fromCitation("G.R. No. 188372, November 25, 2015")?.url, "https://lawphil.net/judjuris/juri2015/nov2015/gr_188372_2015.html");
  for (const no of ["G.R. No. 188372", "G.R. No. L-1234, May 1, 1950", "November 25, 2015", "G.R. No. 188372/../../x"]) assert.equal(fromCitation(no), null, no);
});

// Paper

test("paper shows what was asked for and nothing else", () => {
  const d = digest(1);
  d.parts.facts[0].note = "Ask about this.";
  const show = (o: object) => JSON.stringify(digestBlocks(d, { parts: PART_ORDER, sourceNumbers: false, notes: false, cites: false, cite: "court", ...o }));
  assert.doesNotMatch(show({}), /Ask about|¶/);
  assert.match(show({ notes: true }), /Ask about this/);
  assert.match(show({ sourceNumbers: true }), /¶1/);
  assert.doesNotMatch(show({ parts: ["issue"] }), /Reason 1/);
});

test("compare shows which words changed", () => {
  const c = compare("The sale is void.", "The sale is not void.");
  assert.equal(c.filter((x) => x.is !== "gone").map((x) => x.text).join(""), "The sale is not void.");
  assert.equal(c.filter((x) => x.is === "added").map((x) => x.text.trim()).join(""), "not");
});

// Study

const DAY = "2026-02-27";
test("a card waits longer each time it is known, and starts over when missed", () => {
  let s = next(undefined, "knew", DAY);
  const waits = [s.due];
  for (let i = 0; i < 6; i++) waits.push((s = next(s, "knew", DAY)).due);
  assert.deepEqual(waits, [...DAYS.slice(1), 60].map((n) => addDays(DAY, n)));
  assert.deepEqual(next(s, "partly", DAY), { box: 6, due: "2026-02-28", seen: 8, missed: 0 });
  assert.deepEqual(next(s, "missed", DAY), { box: 0, due: DAY, seen: 8, missed: 1 });
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("cards that saved well are read back", () => {
  for (const c of cardsOf(digest(1))) assert.ok(readStudy({ [c.key]: next(undefined, "knew", DAY) })![c.key]);
});

test("a sitting takes only what is due, hard cards first", () => {
  const cards = [1, 2, 3].flatMap((n) => cardsOf(digest(n)));
  const study = {
    "g-r-no-1": { issue: { box: 3, due: "2026-05-01", seen: 3, missed: 0 }, why: { box: 0, due: DAY, seen: 5, missed: 4 } },
    "g-r-no-2": { issue: { box: 2, due: "2026-01-01", seen: 3, missed: 0 } },
  };
  const hard = sitting(cards, study, DAY, { cards: 40, order: "hard" });
  assert.equal(hard.length, cards.length - 1);
  assert.deepEqual([hard[0].key, hard[0].digest.id], ["why", "g-r-no-1"]);
  const waited = sitting(cards, study, DAY, { cards: 5, order: "due" });
  assert.deepEqual([waited.length, waited[0].digest.id, waited[0].key], [5, "g-r-no-2", "issue"]);
  assert.equal(sitting(cards, study, DAY, { cards: 40, order: "mixed" }, true).length, cards.length);
  assert.ok(!isDue(cards[0], study, DAY));
  const p = progress(cards, study, DAY);
  assert.deepEqual([p.all, p.due, p.fresh, p.known, p.next], [9, 8, 6, 0, "2026-05-01"]);
});

test("a quiz needs three different cases, and has one right answer", () => {
  const s = { cards: 40, order: "mixed" as const };
  assert.deepEqual(quiz([digest(1), digest(2), { ...digest(2), id: "again" }], {}, DAY, s), []);
  const all = quiz([1, 2, 3, 4, 5].map((n) => digest(n)), {}, DAY, s);
  assert.equal(all.length, 10);
  for (const q of all) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.match(q.options[q.right], new RegExp(q.card.digest.meta.number.slice(-1)));
  }
});

test("the facts on a card do not name the parties", () => {
  assert.equal(hideNames("Ana Number1's note to Baybay Lending Cooperative is due. Another person paid.", digest(1)), "____ note to ____ Lending Cooperative is due. Another person paid.");
});

test("recitation asks only about parts the digest has", () => {
  assert.deepEqual(recitation(digest(1)).map((p) => p.part), ["facts", "issue", "ruling", "reasons"]);
});

// Limits

test("the number of digests left is the number that can be made", () => {
  const { each } = whatIsLeft("ana", 0);
  for (let i = 0; i < each; i++) {
    assert.equal(whatIsLeft("ana", i).left, each - i);
    assert.equal(mayMake("ana", i), true);
  }
  assert.equal(mayMake("ana", each), false);
  assert.deepEqual([whatIsLeft("ana", 1000).left, whatIsLeft("ana", 1000).wait], [0, 599]);
  assert.equal(mayMake("ana", 600_001), true);
  assert.equal(whatIsLeft("ben", 1000).left, each);
});
