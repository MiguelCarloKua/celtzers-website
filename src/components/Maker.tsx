"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AtDesk } from "./art/Scenes";
import CaseTitle from "./CaseTitle";
import { CheckIcon } from "./icons";
import Problem from "./Problem";
import Sorter from "./Sorter";
import { settleItem } from "@/lib/queue";
import { type MakeOrder, optionsNow, runDigest } from "@/lib/run";
import { addDigest } from "@/lib/store";
import type { CaseMeta, DigestEvent, Mark, PartKey, Parts, ProblemKind, StepKey } from "@/lib/types";
import { PART_NAMES } from "@/lib/types";

const STEPS: [StepKey, string][] = [
  ["open", "Open the decision on Lawphil"],
  ["sort", "Find the facts, issue and ruling"],
  ["facts", "Write the facts"],
  ["issue", "Write the issue"],
  ["ruling", "Write the ruling"],
  ["doctrine", "Write the doctrine"],
  ["arguments", "Write each side’s arguments"],
  ["opinions", "Read the separate opinions"],
];

interface Run {
  meta?: CaseMeta;
  steps: Partial<Record<StepKey, { done: boolean; note?: string }>>;
  parts: Partial<Parts>;
  sort?: { paras: string[]; marks: (Mark | null)[] };
  problem?: ProblemKind;
  wait?: number;
  /** Where the finished digest is saved. */
  done?: string;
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
      return { ...run, problem: e.kind, wait: e.wait };
    default:
      return run;
  }
}

export default function Maker({ url, chosen }: { url: string; chosen: { [K in keyof Omit<MakeOrder, "url" | "marks">]?: MakeOrder[K] } }) {
  const router = useRouter();
  const [run, setRun] = useState<Run>(START);
  const [job, setJob] = useState<{ n: number; marks?: (Mark | null)[] }>({ n: 0 });
  const [extras, setExtras] = useState(chosen.extras ?? []);
  const wanted = useMemo(() => Object.fromEntries(Object.entries(chosen).filter(([, v]) => v !== undefined)), [chosen]);

  useEffect(() => {
    const stop = new AbortController();
    const work = () => {
      const order: MakeOrder = { ...optionsNow(), ...wanted, url, marks: job.marks };
      setExtras(order.extras);
      return runDigest(
        order,
        (e) => {
          setRun((r) => step(r, e));
          if (e.type === "done")
            void addDigest(e.digest).then((id) => {
              settleItem(url, id);
              setRun((r) => ({ ...r, done: id }));
            });
        },
        stop.signal
      );
    };
    // Wait a moment, so a page that opens and closes at once does not use the AI.
    const t = setTimeout(work, 30);
    return () => {
      clearTimeout(t);
      stop.abort();
    };
  }, [url, wanted, job]);

  const again = (marks?: (Mark | null)[]) => {
    setRun(START);
    setJob((j) => ({ n: j.n + 1, marks }));
    window.scrollTo(0, 0);
  };

  if (run.problem) {
    return (
      <Problem
        kind={run.problem}
        wait={run.wait}
        url={url}
        onRetry={(next) => {
          if (next === url) return again(job.marks);
          const o = { ...optionsNow(), ...chosen };
          router.replace(`/new?${new URLSearchParams({ url: next, read: o.direction!, length: o.length!, with: o.extras!.join(",") })}`);
        }}
      />
    );
  }
  if (run.sort) return <Sorter meta={run.meta!} paras={run.sort.paras} marks={run.sort.marks} onDone={again} />;

  const done = run.done;
  const steps = STEPS.filter(([k]) => (k === "arguments" ? extras.includes("petitioner") || extras.includes("respondent") : k === "doctrine" || k === "opinions" ? extras.includes(k) : true));
  const view: [PartKey, StepKey][] = [["facts", "facts"], ["issue", "issue"], ["ruling", "ruling"], ...extras.map((k): [PartKey, StepKey] => [k, k === "petitioner" || k === "respondent" ? "arguments" : k])];
  const ready = steps.filter(([key]) => run.steps[key]?.done).length;

  return (
    <>
      <div className="bg-band text-white">
        <div className="wrap min-h-34 pb-9 pt-6 lg:pt-10">
          <p className="font-medium text-soft">{run.meta?.number ?? "Lawphil"}</p>
          <h1 className="mt-2 max-w-[24em] font-serif text-[1.6875rem] leading-[1.2] lg:text-[2.5rem]">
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
            {done ? "You can check each line against the decision." : "You can start reading each part as soon as it is written."}
          </p>
          <div className="mb-4 max-w-[330px]">
            <AtDesk done={done ? 5 : Math.min(4, Math.floor((ready / steps.length) * 5))} />
          </div>
          <ol>
            {steps.map(([key, name]) => {
              const s = run.steps[key];
              const now = s && !s.done;
              return (
                <li key={key} aria-current={now ? "step" : undefined} className={`flex gap-3.5 py-2.5 ${s ? "text-ink" : "text-muted"} ${now ? "font-bold" : "font-medium"}`}>
                  <span className={`mt-px flex size-6 flex-none items-center justify-center rounded-full border-2 text-on-act ${s ? "border-act" : "border-edge"} ${s?.done ? "bg-act" : ""}`}>
                    {s?.done && <CheckIcon size={14} />}
                    {now && <span className="dot size-2.5 rounded-full bg-act" />}
                  </span>
                  <span>
                    {name}
                    {s?.done && <span className="sr-only">, done</span>}
                    {s?.note && <span className="block text-[0.9375rem] font-normal text-muted">{s.note}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="mt-5.5">
            {done ? (
              <Link href={`/digest/${done}`} className="btn btn-main">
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
          {view.map(([part, key]) => (
            <div key={part} className="border-t border-line pt-4">
              <h2 className="text-[1.1875rem] font-bold text-violet">{PART_NAMES[part]}</h2>
              {run.parts[part]?.map((l) => (
                <p key={l.id} className="read-text mt-3 max-w-[66ch] text-lg">
                  {l.text}
                </p>
              ))}
              {!run.parts[part]?.length && <p className="mt-2.5 text-muted">{run.steps[key]?.done ? run.steps[key].note : run.steps[key] ? "Being written now." : "Waiting for its turn."}</p>}
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
