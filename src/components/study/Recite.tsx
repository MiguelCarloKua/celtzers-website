"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Recite as Scene } from "../art/Scenes";
import { WRONG } from "../Study";
import { End } from "./Cards";
import { ANSWERS, Frame, Lines, record } from "./shared";
import { caseName } from "@/lib/format";
import { setSettings, useSettings } from "@/lib/prefs";
import { TIMERS } from "@/lib/settings";
import { type Answer, recitation } from "@/lib/study";
import { type Digest, PART_NAMES } from "@/lib/types";

export default function Recite({ digests, back, only }: { digests: Digest[]; back: string; only?: string }) {
  const s = useSettings();
  const [id, setId] = useState(only ?? "");
  const digest = digests.find((d) => d.id === id);

  if (digest) return <Sitting key={id} digest={digest} back={back} onAnother={digests.length > 1 ? () => setId(digests.filter((d) => d.id !== id)[Math.floor(Math.random() * (digests.length - 1))].id) : undefined} />;
  return (
    <main className="wrap grid items-start gap-x-16 gap-y-8 pb-16 pt-9 lg:grid-cols-[1.1fr_1fr] lg:pt-14">
      <div>
        <h1 className="font-serif text-4xl leading-[1.15] lg:text-5xl">Practice recitation</h1>
        <p className="mt-3 max-w-[52ch] text-lg">You are asked about one case, the way a professor would. Write what you would say, then compare it with the digest and the decision, and mark yourself.</p>
        <p className="mt-3 max-w-[52ch] text-base text-muted">
          {WRONG} Your answers are not saved.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" className="btn btn-main" disabled={!digests.length} onClick={() => setId(digests[Math.floor(Math.random() * digests.length)].id)}>
            Pick a case for me
          </button>
          <label className="flex items-center gap-2.5">
            Time for each answer
            <select className="field w-auto" value={s.timer} onChange={(e) => setSettings({ timer: Number(e.target.value) })}>
              {TIMERS.map((n) => (
                <option key={n} value={n}>
                  {n ? `${n} ${n === 1 ? "minute" : "minutes"}` : "No timer"}
                </option>
              ))}
            </select>
          </label>
        </div>
        <h2 className="head2 mb-2 mt-9">Or choose one</h2>
        {digests.length ? (
          <ul className="border-b border-line">
            {digests.map((d) => (
              <li key={d.id} className="border-t border-line">
                <button type="button" className="-mx-3 block w-[calc(100%+1.5rem)] rounded-lg px-3 py-3.5 text-left hover:bg-wash" onClick={() => setId(d.id)}>
                  <span className="block font-serif text-lg leading-snug">{caseName(d.meta)}</span>
                  <span className="text-[0.9375rem] text-muted">
                    {d.meta.number}, {recitation(d).length} questions
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">There are no digests in this subject yet.</p>
        )}
        <Link href={back} className="link mt-5 inline-flex min-h-11 items-center">
          Back to Study
        </Link>
      </div>
      <Scene className="mx-auto w-full max-w-md lg:sticky lg:top-10" />
    </main>
  );
}

function Sitting({ digest, back, onAnother }: { digest: Digest; back: string; onAnother?: () => void }) {
  const s = useSettings();
  const [prompts] = useState(() => recitation(digest));
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [marks, setMarks] = useState<Answer[]>([]);
  const p = prompts[at];
  const text = said[at] ?? "";

  if (!p) {
    const weak = prompts.filter((_, i) => marks[i] !== "knew");
    return (
      <End title="You may sit down" back={back}>
        <p className="max-w-[48ch] text-lg">
          {weak.length ? `Go over ${weak.map((x) => PART_NAMES[x.part].toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1")} before class.` : `You knew all of ${caseName(digest.meta)}.`}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={`/digest/${digest.id}`} className="btn btn-main">
            Open the digest
          </Link>
          {onAnother && (
            <button type="button" className="btn" onClick={onAnother}>
              Another case
            </button>
          )}
        </div>
      </End>
    );
  }
  const mark = (a: Answer) => {
    if (p.card) record(digest.id, p.card, a);
    setMarks([...marks, a]);
    setOpen(false);
    setAt(at + 1);
    window.scrollTo(0, 0);
  };

  return (
    <Frame title="Recitation" at={at} of={prompts.length} back={back}>
      <p className="text-muted">
        {caseName(digest.meta)}, {digest.meta.number}
      </p>
      <h2 className="mt-2 font-serif text-3xl leading-snug lg:text-4xl">{p.ask}</h2>
      {!open ? (
        <form
          key={at}
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(true);
            window.scrollTo(0, 0);
          }}
        >
          <div className="mb-2 flex items-end justify-between gap-4">
            <label htmlFor="said" className="font-semibold">
              Your answer
            </label>
            {s.timer > 0 && <Timer minutes={s.timer} />}
          </div>
          <textarea id="said" autoFocus rows={7} className="field text-lg" value={text} onChange={(e) => setSaid(Object.assign([...said], { [at]: e.target.value }))} />
          <button className="btn btn-main mt-4 min-h-[54px] px-7 text-lg">Compare with the digest</button>
        </form>
      ) : (
        <>
          <div className="mt-7 grid gap-x-10 gap-y-7 md:grid-cols-2">
            <section aria-labelledby="yours-name">
              <h3 id="yours-name" className="head2 border-b border-line pb-2">
                What you said
              </h3>
              <p className="mt-3 whitespace-pre-line text-lg [overflow-wrap:anywhere]">{text.trim() || <span className="text-muted">You left this one blank.</span>}</p>
            </section>
            <section aria-labelledby="theirs-name">
              <h3 id="theirs-name" className="head2 mb-3 border-b border-line pb-2">
                What the digest says
              </h3>
              <Lines digest={digest} lines={p.lines} />
              {p.part === "ruling" && digest.parts.reasons.length > 0 && (
                <>
                  <p className="mb-2 mt-5 font-semibold text-violet">The first reason</p>
                  <Lines digest={digest} lines={digest.parts.reasons.slice(0, 1)} />
                </>
              )}
            </section>
          </div>
          <div className="mt-8 border-t border-line pt-5">
            <p id="how" className="mb-3 font-semibold">
              How well did you know it?
            </p>
            <div role="group" aria-labelledby="how" className="grid grid-cols-3 gap-2.5">
              {ANSWERS.map(([a, name]) => (
                <button key={a} type="button" className="btn min-h-[54px] px-2 lg:text-lg" onClick={() => mark(a)}>
                  {name}
                </button>
              ))}
            </div>
            {p.card && <p className="mt-3 text-base text-muted">This also moves its card in your study schedule.</p>}
          </div>
        </>
      )}
    </Frame>
  );
}

function Timer({ minutes }: { minutes: number }) {
  const [left, setLeft] = useState(minutes * 60);
  const end = useRef(0);
  useEffect(() => {
    end.current = Date.now() + minutes * 60_000;
    const t = setInterval(() => setLeft(Math.max(0, Math.round((end.current - Date.now()) / 1000))), 500);
    return () => clearInterval(t);
  }, [minutes]);
  return left ? (
    <p className="tabular-nums text-muted" aria-label="Time left">
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </p>
  ) : (
    <p role="status" className="text-muted">
      Time is up. You can still finish your answer.
    </p>
  );
}
