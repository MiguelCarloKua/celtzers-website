"use client";
import Link from "next/link";
import { useState } from "react";
import { End } from "./Cards";
import { Frame, Lines, record, useKeys } from "./shared";
import { CheckIcon, CloseIcon } from "../icons";
import { today } from "@/lib/files";
import { caseName } from "@/lib/format";
import { useSettings } from "@/lib/prefs";
import { getData } from "@/lib/store";
import { quiz } from "@/lib/study";
import type { Digest } from "@/lib/types";

export default function Quiz({ digests, back }: { digests: Digest[]; back: string }) {
  const s = useSettings();
  const [questions] = useState(() => quiz(digests, getData().study, today(), s));
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const q = questions[at];

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    setAnswers([...answers, i]);
    if (i !== q.right) record(q.card.digest.id, q.card.key, "missed");
  };
  const go = () => {
    setPicked(null);
    setAt(at + 1);
    window.scrollTo(0, 0);
  };
  useKeys(s.keys && !!q, (k) => {
    const n = Number(k) - 1;
    if (picked === null && q.options[n]) return (pick(n), true);
    if (picked !== null && k === "Enter") return (go(), true);
  });

  if (!questions.length)
    return (
      <End title="A quiz needs three different cases" back={back}>
        <p className="max-w-[46ch] text-lg">The wrong answers come from your other digests, so there have to be a few. Add more digests here, or choose all your digests.</p>
        <Link href="/study?do=quiz" className="btn btn-main">
          Use all my digests
        </Link>
      </End>
    );
  if (!q) {
    const wrong = questions.filter((x, i) => answers[i] !== x.right);
    return (
      <End title={`${questions.length - wrong.length} of ${questions.length} right`} back={back}>
        <p className="max-w-[46ch] text-lg">{wrong.length ? "The ones you missed will come back in your cards today." : "You got every one. Cards are harder, so try those next."}</p>
        {wrong.length > 0 && (
          <ul className="w-full max-w-[38rem] border-b border-line text-left">
            {wrong.map((x) => (
              <li key={x.card.digest.id + x.card.key} className="border-t border-line py-4">
                <p className="text-base text-muted">{x.ask}</p>
                <p className="read-text line-clamp-3">{x.front}</p>
                <p className="mt-1.5 font-semibold">{x.options[x.right]}</p>
                <Link href={`/digest/${x.card.digest.id}`} className="link inline-flex min-h-11 items-center">
                  Open {x.card.digest.meta.number}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </End>
    );
  }

  const right = picked === q.right;
  return (
    <Frame title="Quiz" at={at} of={questions.length} back={back}>
      <p className="font-semibold text-violet">{q.ask}</p>
      <p className={`read-big mt-3 text-pretty leading-snug ${q.front.length > 260 ? "text-xl" : "text-2xl lg:text-[1.75rem]"}`}>{q.front}</p>
      <div role="group" aria-label="Answers" className="mt-7 flex flex-col gap-3">
        {q.options.map((o, i) => {
          const show = picked !== null && (i === q.right || i === picked);
          return (
            <button
              key={i}
              type="button"
              aria-disabled={picked !== null}
              onClick={() => pick(i)}
              className={`flex min-h-14 items-center gap-3.5 rounded-lg border px-4.5 py-3 text-left text-lg ${show ? (i === q.right ? "border-2 border-act bg-tint" : "border-2 border-bad") : picked === null ? "border-edge hover:bg-tint" : "border-line text-muted"}`}
            >
              <span className={`flex size-7 flex-none items-center justify-center rounded-full border text-base font-semibold ${show && i === q.right ? "border-act bg-act text-on-act" : show ? "border-bad text-bad" : "border-edge"}`}>
                {show ? i === q.right ? <CheckIcon size={16} /> : <CloseIcon /> : i + 1}
              </span>
              <span>
                {o}
                {show && <span className="sr-only">{i === q.right ? ", the right answer" : ", your answer"}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="mt-6" role="status">
          <p className="text-lg font-semibold">{right ? "Right." : "Not this one."}</p>
          <p className="mb-2 mt-0.5 text-muted">
            {caseName(q.card.digest.meta)}, {q.card.digest.meta.number}
          </p>
          <Lines digest={q.card.digest} lines={q.card.key === "doctrine" ? q.card.back[0].lines : q.card.key === "issue" ? q.card.digest.parts.ruling.slice(0, 1) : q.card.digest.parts.issue.slice(0, 1)} />
          <button type="button" autoFocus className="btn btn-main mt-5 min-h-[54px] px-7 text-lg" onClick={go}>
            {at + 1 < questions.length ? "Next question" : "See how you did"}
          </button>
        </div>
      )}
    </Frame>
  );
}
