"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AtDesk } from "./art/Scenes";
import CaseTitle from "./CaseTitle";
import { CheckIcon } from "./icons";
import Problem from "./Problem";
import Sorter from "./Sorter";
import { saveDigest } from "@/lib/store";
import type { CaseMeta, Digest, DigestEvent, Direction, Mark, Parts, ProblemKind, StepKey } from "@/lib/types";

const STEPS: [StepKey, string][] = [
  ["open", "Open the decision on Lawphil"],
  ["sort", "Find the facts, issue and ruling"],
  ["facts", "Write the facts"],
  ["issue", "Write the issue"],
  ["ruling", "Write the ruling"],
];

interface Run {
  meta?: CaseMeta;
  steps: Partial<Record<StepKey, { done: boolean; note?: string }>>;
  parts: Partial<Parts>;
  sort?: { paras: string[]; marks: (Mark | null)[] };
  problem?: ProblemKind;
  done?: Digest;
  unsaved?: boolean;
}

const START: Run = { steps: {}, parts: {} };

function step(run: Run, e: DigestEvent): Run {
  switch (e.type) {
    case "step":
      return { ...run, steps: { ...run.steps, [e.step]: { done: e.done, note: e.note } } };
    case "meta":
      return { ...run, meta: e.meta };
    case "part":
      return { ...run, parts: { ...run.parts, ...e.parts } };
    case "sort":
      return { ...run, sort: { paras: e.paras, marks: e.marks } };
    case "problem":
      return { ...run, problem: e.kind };
    case "done":
      return { ...run, done: e.digest };
  }
}

export default function Maker({ url, direction }: { url: string; direction: Direction }) {
  const router = useRouter();
  const [run, setRun] = useState<Run>(START);
  const [job, setJob] = useState<{ n: number; marks?: (Mark | null)[] }>({ n: 0 });

  useEffect(() => {
    const stop = new AbortController();
    const work = async () => {
      let ended = false;
      try {
        const res = await fetch("/api/digest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, direction, marks: job.marks }),
          signal: stop.signal,
        });
        if (!res.body) throw new Error("no answer");
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = "";
        for (;;) {
          const { value, done } = await reader.read();
          rest += value ?? "";
          if (done && rest) rest += "\n";
          const lines = rest.split("\n");
          rest = lines.pop()!;
          for (const l of lines) {
            if (!l.trim()) continue;
            const e = JSON.parse(l) as DigestEvent;
            if (e.type === "done" || e.type === "problem" || e.type === "sort") ended = true;
            const unsaved = e.type === "done" && !saveDigest(e.digest);
            if (!stop.signal.aborted) setRun((r) => ({ ...step(r, e), unsaved: r.unsaved || unsaved }));
          }
          if (done) break;
        }
        if (!ended) throw new Error("cut off");
      } catch {
        if (!stop.signal.aborted && !ended) setRun((r) => ({ ...r, problem: "half" }));
      }
    };
    // Wait a moment, so a page that opens and closes at once does not use the AI.
    const t = setTimeout(work, 30);
    return () => {
      clearTimeout(t);
      stop.abort();
    };
  }, [url, direction, job]);

  const again = (marks?: (Mark | null)[]) => {
    setRun(START);
    setJob((j) => ({ n: j.n + 1, marks }));
    window.scrollTo(0, 0);
  };

  if (run.problem) {
    return (
      <Problem
        kind={run.problem}
        url={url}
        onRetry={(next) => (next === url ? again(job.marks) : router.replace(`/new?${new URLSearchParams({ url: next, read: direction })}`))}
      />
    );
  }
  if (run.sort) return <Sorter meta={run.meta!} paras={run.sort.paras} marks={run.sort.marks} onDone={again} />;

  const done = run.done;
  const view: [string, StepKey, string[] | undefined][] = [
    ["Facts", "facts", run.parts.facts?.map((l) => l.text)],
    ["Issue", "issue", run.parts.issue?.map((l) => l.text)],
    ["Ruling", "ruling", run.parts.ruling?.map((l) => l.text)],
  ];

  return (
    <>
      <div className="bg-band text-white">
        <div className="wrap min-h-34 pb-9 pt-6 lg:pt-10">
          <p className="font-medium text-soft">{run.meta?.number ?? "Lawphil"}</p>
          <h1 className="mt-2 max-w-[24em] font-serif text-[27px] leading-[1.2] lg:text-[40px]">
            {run.meta ? <CaseTitle meta={run.meta} soft="text-soft" /> : "Opening the decision"}
          </h1>
        </div>
      </div>
      <main className="wrap grid items-start gap-9 pb-18 pt-8 lg:grid-cols-[400px_1fr] lg:gap-22 lg:pt-12">
        <section>
          <h2 className="text-2xl font-bold" role="status">
            {done ? "Your digest is ready" : "Making your digest"}
          </h2>
          <p className="mb-5 mt-1.5 text-muted">
            {done
              ? run.unsaved
                ? "Your browser would not save it, so download the Word file before you leave."
                : "You can check each line against the decision."
              : "You can start reading each part as soon as it is written."}
          </p>
          <div className="mb-4 max-w-[330px]">
            <AtDesk done={done ? 5 : STEPS.filter(([key]) => run.steps[key]?.done).length} />
          </div>
          <ol>
            {STEPS.map(([key, name]) => {
              const s = run.steps[key];
              const now = s && !s.done;
              return (
                <li key={key} aria-current={now ? "step" : undefined} className={`flex gap-3.5 py-2.5 ${s ? "text-ink" : "text-muted"} ${now ? "font-bold" : "font-medium"}`}>
                  <span className={`mt-px flex size-6 flex-none items-center justify-center rounded-full border-2 text-white ${s ? "border-violet" : "border-[#8b83a3]"} ${s?.done ? "bg-violet" : ""}`}>
                    {s?.done && <CheckIcon size={14} />}
                    {now && <span className="dot size-2.5 rounded-full bg-violet" />}
                  </span>
                  <span>
                    {name}
                    {s?.done && <span className="sr-only">, done</span>}
                    {s?.note && <span className="block text-[15px] font-normal text-muted">{s.note}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="mt-5.5">
            {done ? (
              <Link href={`/digest/${done.id}`} className="btn btn-main">
                Open the digest
              </Link>
            ) : (
              <Link href="/" className="btn">
                Stop
              </Link>
            )}
          </div>
        </section>
        <section className="flex flex-col gap-8" aria-label="The digest so far">
          {view.map(([name, key, lines]) => (
            <div key={key} className="border-t border-line pt-4">
              <h2 className="text-[19px] font-bold text-violet">{name}</h2>
              {lines?.map((t, i) => (
                <p key={i} className="mt-3 max-w-[66ch] text-lg">
                  {t}
                </p>
              )) ?? <p className="mt-2.5 text-muted">{run.steps[key] ? "Being written now." : "Waiting for its turn."}</p>}
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
