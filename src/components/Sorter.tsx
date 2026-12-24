"use client";
import { useState } from "react";
import CaseTitle from "./CaseTitle";
import type { CaseMeta, Mark } from "@/lib/types";

const NAMES: [Mark, string][] = [
  ["facts", "Facts"],
  ["issue", "Issue"],
  ["ruling", "Ruling"],
  ["skip", "Leave out"],
];

/** Only the paragraphs where a part starts are kept. The ones after it follow along. */
export function fill(starts: (Mark | null)[]): (Mark | null)[] {
  let now: Mark | null = null;
  return starts.map((s) => (now = s ?? now));
}
const toStarts = (marks: (Mark | null)[]) => marks.map((m, i) => (m !== (marks[i - 1] ?? null) ? m : null));

export default function Sorter({ meta, paras, marks, onDone }: { meta: CaseMeta; paras: string[]; marks: (Mark | null)[]; onDone: (marks: (Mark | null)[]) => void }) {
  const [starts, setStarts] = useState(() => toStarts(marks));
  const full = fill(starts);
  const count = (m: Mark) => full.filter((x) => x === m).length;
  const missing = NAMES.slice(0, 3).filter(([m]) => !count(m));
  const left = full.filter((m) => !m).length;

  return (
    <main className="wrap grid items-start gap-9 pb-18 pt-9 lg:grid-cols-[372px_1fr] lg:gap-20 lg:pt-14">
      <section className="lg:sticky lg:top-6">
        <p className="font-medium text-muted">
          {meta.number}, <CaseTitle meta={meta} />
        </p>
        <h1 className="mb-4 mt-2 font-serif text-[1.9375rem] leading-[1.22] lg:text-[2.375rem]">Check where each section starts</h1>
        <p>We couldn’t find clear headings for the facts, the issue and the ruling. We marked our best guess. Go to each one and move it if it is wrong. The paragraphs after it follow along.</p>
        <dl className="my-6 border-t border-line">
          {NAMES.slice(0, 3).map(([m, name]) => (
            <div key={m} className="flex justify-between border-b border-line py-2.5">
              <dt>
                {name}
                {count(m) > 0 && <span className="block text-[0.9375rem] text-muted">{count(m) === 1 ? "1 paragraph" : `${count(m)} paragraphs`}</span>}
              </dt>
              <dd className="font-semibold">
                {count(m) ? (
                  <a className="link inline-flex min-h-11 items-center" href={`#p${full.indexOf(m) + 1}`} aria-label={`Go to where ${name} starts, paragraph ${full.indexOf(m) + 1}`}>
                    Starts at {full.indexOf(m) + 1}
                  </a>
                ) : (
                  "Not found"
                )}
              </dd>
            </div>
          ))}
        </dl>
        <button type="button" className="btn btn-main w-full" disabled={missing.length > 0} onClick={() => onDone(full)}>
          Make the digest
        </button>
        <p role="status" className="mt-2.5 text-[0.9375rem] text-muted">
          {missing.length ? `Still needed: ${missing.map(([, n]) => n.toLowerCase()).join(", ")}.` : left ? "Paragraphs you have not marked will be left out." : "Every paragraph is marked."}
        </p>
      </section>
      <section aria-label="Paragraphs of the decision">
        {paras.map((p, i) => (
          <div key={i} id={`p${i + 1}`} className="scroll-mt-4 border-t border-line py-5 target:bg-wash">
            <p className="mb-1 text-sm font-medium text-muted">{i + 1}</p>
            <p className={`max-w-[70ch] font-serif text-lg leading-relaxed ${full[i] === "skip" ? "text-muted" : ""}`}>{p}</p>
            <div role="group" aria-label={`Paragraph ${i + 1} starts`} className="mt-3.5 flex flex-wrap items-center gap-2">
              {NAMES.map(([m, name]) => {
                const starting = starts[i] === m;
                const following = !starting && full[i] === m;
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={starting}
                    onClick={() => setStarts(starts.map((s, j) => (j === i ? (starting ? null : m) : s)))}
                    className={`btn px-4 text-[0.9375rem] ${starting ? "btn-main" : following ? "border-violet bg-tint" : "border-line"}`}
                  >
                    {name}
                    {following && <span className="sr-only">, following the paragraph above</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
