"use client";
import { useEffect, useRef, useState } from "react";
import { Binder } from "./art/Scenes";
import { AlertIcon, DownloadIcon } from "./icons";
import { Check, Choice, Dialog, Text } from "./ui";
import { type Backup, MAX_FILE, readFile } from "@/lib/check";
import { CITE_NAMES, citation } from "@/lib/cite";
import { example } from "@/lib/example";
import { download, downloadBackup } from "@/lib/files";
import { getKey, getSettings, goodKey, setKey, setSettings, useKey, useSettings } from "@/lib/prefs";
import { askLeft, howLong, type Left } from "@/lib/run";
import { CARDS, DEFAULTS, EXTRA_NOTES, type Settings, TIMERS } from "@/lib/settings";
import { forgetStudy, removeEverything, restore, sizeOfData, unreadableText, useData } from "@/lib/store";
import { say } from "@/lib/toast";
import { EXTRAS, PART_NAMES } from "@/lib/types";

const SECTIONS = [
  ["reading", "Making a digest"],
  ["look", "Appearance"],
  ["citations", "Citations"],
  ["paper", "Print and Word"],
  ["study", "Study"],
  ["data", "Your data"],
  ["key", "Your own AI key"],
];
const size = (n: number) => (n < 1_000_000 ? `${Math.max(1, Math.round(n / 1000))} KB` : n < 1_000_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${(n / 1_000_000_000).toFixed(1)} GB`);

function Section({ id, name, children }: { id: string; name: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-name`} className="scroll-mt-4 border-t border-line pb-11 pt-5">
      <h2 id={`${id}-name`} className="mb-5 font-serif text-[1.625rem]">
        {name}
      </h2>
      <div className="flex flex-col gap-6">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const s = useSettings();
  const set = (patch: Partial<Settings>) => {
    if (!setSettings(patch)) say("Your browser would not save that. It counts until you close this page.");
  };
  const c = citation(example.meta, s.cite);

  return (
    <main className="wrap pb-16 pt-9 lg:pb-22 lg:pt-14">
      <h1 className="font-serif text-4xl leading-[1.15] lg:text-5xl">Settings</h1>
      <p className="mt-2.5 text-muted">Saved in this browser as you change them.</p>
      <div className="mt-9 grid items-start gap-x-16 lg:grid-cols-[190px_1fr]">
        <nav aria-label="Settings" className="mb-7 flex flex-wrap gap-x-5 lg:sticky lg:top-6 lg:block">
          {SECTIONS.map(([id, name]) => (
            <a key={id} href={`#${id}`} className="flex min-h-11 items-center font-medium text-muted hover:text-deep hover:underline">
              {name}
            </a>
          ))}
        </nav>
        <div className="min-w-0 max-w-[46rem]">
          <Section id="reading" name="Making a digest">
            <Choice
              name="Read the case"
              value={s.direction}
              onChange={(direction) => set({ direction })}
              options={[
                ["forward", "Top to bottom", "Starts from the facts, the way the decision is written."],
                ["backward", "Bottom to top", "Starts from what the Court decided, then looks for the facts that matter to it."],
              ]}
            />
            <Choice
              name="Length"
              value={s.length}
              onChange={(length) => set({ length })}
              options={[
                ["full", "Full", "Every issue and reason."],
                ["short", "Short", "At most four facts, two issues and three reasons."],
              ]}
            />
            <fieldset>
              <legend className="font-semibold">Also write</legend>
              <p className="mb-1 max-w-[60ch] text-base text-muted">Each part takes a little longer to make. Its lines are checked against the decision like the others.</p>
              {EXTRAS.map((k) => (
                <Check key={k} name={PART_NAMES[k]} note={EXTRA_NOTES[k]} on={s.extras.includes(k)} onChange={(on) => set({ extras: EXTRAS.filter((e) => (e === k ? on : s.extras.includes(e))) })} />
              ))}
            </fieldset>
            <Check name="Keyboard shortcuts on a digest" note="Press ? on a digest to see them." on={s.keys} onChange={(keys) => set({ keys })} />
          </Section>

          <Section id="look" name="Appearance">
            <Choice name="Theme" value={s.theme} onChange={(theme) => set({ theme })} options={[["device", "Same as my device"], ["light", "Light"], ["dark", "Dark"]]} />
            <Choice name="Text size" value={s.size} onChange={(v) => set({ size: v })} options={[["normal", "Normal"], ["large", "Large"], ["larger", "Larger"]]} />
            <Choice name="Font for digests and decisions" value={s.font} onChange={(font) => set({ font })} options={[["mixed", "Serif and sans"], ["serif", "Serif"], ["sans", "Sans"]]} />
            <div className="rounded-lg bg-tint px-5 py-4">
              <p className="read-big text-xl leading-snug">{example.parts.ruling[0].text}</p>
              <p className="read-text mt-2">{example.parts.reasons[1].text}</p>
            </div>
            <Choice name="Motion" value={s.motion} onChange={(motion) => set({ motion })} options={[["device", "Same as my device"], ["less", "Less motion"]]} />
          </Section>

          <Section id="citations" name="Citations">
            <Choice name="Format" value={s.cite} onChange={(cite) => set({ cite })} options={(Object.keys(CITE_NAMES) as Settings["cite"][]).map((k) => [k, CITE_NAMES[k]] as const)} />
            <p className="rounded-lg bg-tint px-5 py-4 font-serif">
              <em>{c.title}</em>
              {c.rest}.
            </p>
            <p className="max-w-[60ch] text-base text-muted">Lawlite does not know the volume and page in the Philippine Reports or the SCRA. Add them if your professor asks for them.</p>
          </Section>

          <Section id="paper" name="Print and Word">
            <div className="grid gap-5 sm:grid-cols-2">
              <Text name="Your name" value={s.student} onChange={(student) => set({ student })} />
              <Text name="Class or section" value={s.section} onChange={(section) => set({ section })} placeholder="JD 2B" />
              <Text name="Professor" value={s.professor} onChange={(professor) => set({ professor })} placeholder="Atty. Reyes" />
            </div>
            <p className="-mt-2 max-w-[60ch] text-base text-muted">These go at the top of what you print and of your Word files. They never leave this browser on their own.</p>
            <Choice name="Paper size" value={s.paper} onChange={(paper) => set({ paper })} options={[["a4", "A4"], ["letter", "Letter, or short bond"], ["folio", "Folio, or long bond"]]} />
            <fieldset>
              <legend className="font-semibold">Include</legend>
              <Check name="Paragraph numbers" note="After each line, where it is in the decision." on={s.sourceNumbers} onChange={(sourceNumbers) => set({ sourceNumbers })} />
              <Check name="My notes and highlights" on={s.notes} onChange={(notes) => set({ notes })} />
              <Check name="Cases and laws cited" on={s.cites} onChange={(cites) => set({ cites })} />
            </fieldset>
          </Section>

          <Section id="study" name="Study">
            <Choice name="Cards in one sitting" value={s.cards} onChange={(cards) => set({ cards })} options={CARDS.map((n) => [n, `${n}`] as const)} />
            <Choice
              name="Order"
              value={s.order}
              onChange={(order) => set({ order })}
              options={[
                ["hard", "Hard cards first", "The ones you missed most often come first."],
                ["due", "Longest wait first", "The ones that have been due the longest come first."],
                ["mixed", "Mixed", "A different order each time."],
              ]}
            />
            <Choice name="Time for each recitation answer" value={s.timer} onChange={(timer) => set({ timer })} options={TIMERS.map((n) => [n, n ? `${n} ${n === 1 ? "minute" : "minutes"}` : "No timer"] as const)} />
          </Section>

          <YourData />
          <OwnKey />
        </div>
      </div>
    </main>
  );
}

function YourData() {
  const data = useData();
  const file = useRef<HTMLInputElement>(null);
  const [got, setGot] = useState<Backup | null>(null);
  const [bad, setBad] = useState("");
  const [asking, setAsking] = useState(false);
  const [space, setSpace] = useState<{ free?: number; safe?: boolean }>({});
  const mine = data.ready ? sizeOfData() : null;

  useEffect(() => {
    void Promise.all([navigator.storage?.estimate?.().catch(() => undefined), navigator.storage?.persisted?.().catch(() => undefined)]).then(([e, safe]) =>
      setSpace({ free: e?.quota !== undefined && e.usage !== undefined ? e.quota - e.usage : undefined, safe })
    );
  }, []);

  const open = async (f: File | undefined) => {
    setBad("");
    if (!f) return;
    try {
      if (f.size > MAX_FILE) throw new Error("This file is too large to be a Lawlite backup.");
      const x = readFile(await f.text());
      if (x.kind === "digest") throw new Error("This file holds one digest, not a backup. Open it from Your digests.");
      setGot(x.backup);
    } catch (e) {
      setBad((e as Error).message);
    }
  };
  const put = (how: "merge" | "replace") => {
    const before = getSettings();
    const undo = restore(got!, how);
    if (how === "replace" && got!.settings) setSettings(got!.settings);
    setGot(null);
    say(how === "merge" ? "The backup was added to what you have." : "Everything here was replaced with the backup.", () => {
      undo();
      setSettings(before);
    });
  };
  const wipe = () => {
    const before = getSettings();
    const key = getKey();
    const undo = removeEverything();
    setSettings(DEFAULTS);
    setKey(null);
    setAsking(false);
    say("Everything was deleted from this browser.", () => {
      undo();
      setSettings(before);
      setKey(key);
    });
  };
  const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

  return (
    <Section id="data" name="Your data">
      <p className="max-w-[62ch]">
        Your digests, notes and study progress are kept in this browser only. They are not on our server, so clearing your browser’s site data, or moving to another device, leaves them behind unless you have a backup.
      </p>
      {mine && (
        <p className="max-w-[62ch]">
          You have {count(data.digests.length, "digest")}, {count(data.folders.length, "subject")} and {count(data.reviewers.length, "reviewer")}, which take about {size(mine.bytes)}
          {mine.where === "visit" ? ". This browser does not let Lawlite keep them after you close the page." : mine.where === "localstorage" ? ". This browser only gives Lawlite about 5 MB." : space.free ? ` of the ${size(space.free + mine.bytes)} this browser allows.` : "."}
        </p>
      )}
      {data.unreadable > 0 && (
        <div className="rounded-lg bg-tint px-5 py-4">
          <p className="mb-3 max-w-[60ch]">Some digests from an older version of Lawlite could not be read. They are still in this browser, as they were.</p>
          <button type="button" className="btn" onClick={() => download("Lawlite_unread_digests.json", unreadableText())}>
            <DownloadIcon />
            Download them
          </button>
        </div>
      )}
      {space.safe === false && mine?.where === "indexeddb" && (
        <div>
          <p className="mb-3 max-w-[62ch]">Some browsers clear a site you have not opened for a while. You can ask yours not to.</p>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              const safe = await navigator.storage.persist().catch(() => false);
              setSpace({ ...space, safe });
              say(safe ? "Your browser will keep your digests until you delete them." : "Your browser said no. Download a backup from time to time instead.");
            }}
          >
            Ask to keep my digests
          </button>
        </div>
      )}
      <div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-main" disabled={!data.ready} onClick={downloadBackup}>
            <DownloadIcon />
            Back up everything
          </button>
          <button type="button" className="btn" onClick={() => file.current?.click()}>
            Restore from a file
          </button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label="Backup file"
            onChange={(e) => {
              void open(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        <p role="alert" className="mt-2.5 max-w-[60ch] text-bad">
          {bad}
        </p>
      </div>
      <div>
        <button
          type="button"
          className="btn"
          disabled={!Object.keys(data.study).length}
          onClick={() => say("Your study progress was cleared.", forgetStudy())}
        >
          Clear study progress
        </button>
      </div>
      <div className="border-t border-line pt-6">
        <p className="mb-3 max-w-[62ch]">This removes every digest, note, subject, reviewer, setting and your own AI key from this browser.</p>
        <button type="button" className="btn btn-bad" onClick={() => setAsking(true)}>
          Delete everything
        </button>
      </div>

      <Dialog open={asking} onClose={() => setAsking(false)} title="Delete everything in this browser?">
        <p>
          {count(data.digests.length, "digest")}, with their notes and highlights, will be gone. You can undo this until you leave or reload the page. After that only a backup brings them back.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn btn-bad" onClick={wipe}>
            Delete everything
          </button>
          <button type="button" className="btn" onClick={downloadBackup}>
            <DownloadIcon />
            Back up first
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setAsking(false)}>
            Keep it
          </button>
        </div>
      </Dialog>
      <Dialog open={!!got} onClose={() => setGot(null)} title="Restore this backup?">
        {got && (
          <>
            <Binder className="mx-auto mb-4 max-w-52" />
            <p>
              It has {count(got.digests.length, "digest")}, {count(got.folders.length, "subject")} and {count(got.reviewers.length, "reviewer")}.
              {got.dropped > 0 && ` ${count(got.dropped, "item")} in it could not be read and will be left out.`}
            </p>
            <p className="mt-3">Adding keeps everything you have here, and skips what you already have. Replacing removes what you have here first, and uses the settings in the backup.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn btn-main" onClick={() => put("merge")}>
                Add to what I have
              </button>
              <button type="button" className="btn btn-bad" onClick={() => put("replace")}>
                Replace everything
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setGot(null)}>
                Cancel
              </button>
            </div>
          </>
        )}
      </Dialog>
    </Section>
  );
}

function OwnKey() {
  const key = useKey();
  const [value, setValue] = useState("");
  const [bad, setBad] = useState(false);
  const [left, setLeft] = useState<Left | null>(null);
  useEffect(() => {
    void askLeft().then(setLeft);
  }, [key]);

  return (
    <Section id="key" name="Your own AI key">
      <p className="max-w-[62ch]">You do not need this. If you have a Gemini key from Google, Lawlite can use it to write your digests, and Google charges them to you.</p>
      {left && (
        <p className="max-w-[62ch]">
          {!left.ready && !key ? "This copy of Lawlite has no key of its own, so it needs yours to make digests." : `This site lets you make ${left.each} digests every ${left.minutes} minutes, with or without your own key. You have ${left.left} left${left.wait ? `, and one more in ${howLong(left.wait)}` : ""}.`}
        </p>
      )}
      <div className="flex max-w-[62ch] gap-3 rounded-lg bg-tint px-5 py-4">
        <span className="pt-0.5 text-bad">
          <AlertIcon />
        </span>
        <p>
          The key is kept in this browser, where anyone who uses this computer can find it. It goes to our server with each digest you make, is used for that digest, and is not stored or logged there. Do not add it on a shared computer, and set a spending limit in Google first.
        </p>
      </div>
      {key ? (
        <div className="flex flex-wrap items-center gap-4">
          <p>
            Using your key that ends in <strong>{key.slice(-4)}</strong>.
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setKey(null);
              say("Your key was removed from this browser.");
            }}
          >
            Remove the key
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const good = goodKey(value.trim());
            setBad(!good);
            if (!good) return;
            setKey(value.trim());
            setValue("");
            say("Your key is saved in this browser.");
          }}
        >
          <label htmlFor="gemini" className="mb-1.5 block font-semibold">
            Gemini API key
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input id="gemini" type="password" autoComplete="off" spellCheck={false} className="field h-12" value={value} aria-invalid={bad} aria-describedby="gemini-hint" onChange={(e) => (setValue(e.target.value), setBad(false))} />
            <button className="btn btn-main min-h-12">Use this key</button>
          </div>
          <p id="gemini-hint" role="status" className="mt-1.5 text-base text-bad">
            {bad && "That does not look like a Gemini key. It is one long string of letters and numbers, with no spaces."}
          </p>
        </form>
      )}
    </Section>
  );
}
