"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Rested } from "../art/Scenes";
import { ANSWERS, Frame, Lines, record, useKeys } from "./shared";
import { today } from "@/lib/files";
import { caseName } from "@/lib/format";
import { useSettings } from "@/lib/prefs";
import { getData } from "@/lib/store";
import { type Answer, type Card, cardsOf, sitting } from "@/lib/study";
import type { Digest } from "@/lib/types";

export default function Cards({ digests, back, all, again }: { digests: Digest[]; back: string; all: boolean; again: string }) {
  const s = useSettings();
  // Chosen once, so marking a card does not shuffle the rest.
  const [deck, setDeck] = useState<Card[]>(() => sitting(digests.flatMap(cardsOf), getData().study, today(), s, all));
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [marks, setMarks] = useState<Record<string, Answer>>({});
  const answer = useRef<HTMLDivElement>(null);
  const card = deck[at];

  const mark = (a: Answer) => {
    record(card.digest.id, card.key, a);
    const id = card.digest.id + card.key;
    // What counts at the end is the first try.
    setMarks((m) => ({ [id]: a, ...m }));
    if (a === "missed") setDeck([...deck, card]);
    setOpen(false);
    setAt(at + 1);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    if (open) answer.current?.focus({ preventScroll: true });
  }, [open]);
  useKeys(s.keys && !!card, (k) => {
    if (!open && (k === " " || k === "Enter")) return (setOpen(true), true);
    const n = ["1", "2", "3"].indexOf(k);
    if (open && n > -1) return (mark(ANSWERS[n][0]), true);
  });

  if (!deck.length)
    return (
      <End title="Nothing is due right now" back={back}>
        <p className="max-w-[46ch] text-lg">{digests.length ? "You have gone over every card that was ready. You can still go over them early." : "There are no digests in this subject yet."}</p>
        {digests.length > 0 && (
          <Link href={again} className="btn btn-main">
            Go over them anyway
          </Link>
        )}
      </End>
    );
  if (!card) {
    const count = (a: Answer) => Object.values(marks).filter((m) => m === a).length;
    const seen = Object.keys(marks).length;
    const weak = [...new Map(deck.map((c) => [c.digest.id + c.key, c])).values()].filter((c) => marks[c.digest.id + c.key] !== "knew");
    return (
      <End title="That is all for this sitting" back={back}>
        <p className="text-lg">
          {seen} {seen === 1 ? "card" : "cards"}: {count("knew")} you knew, {count("partly")} partly and {count("missed")} missed.
        </p>
        {weak.length > 0 && (
          <div className="w-full max-w-[34rem] text-left">
            <h2 className="mb-1 font-semibold">Worth another look</h2>
            <ul className="border-b border-line">
              {weak.map((c) => (
                <li key={c.digest.id + c.key} className="border-t border-line">
                  <Link href={`/digest/${c.digest.id}`} className="block py-3 hover:underline">
                    <span className="block font-serif text-lg leading-snug">{caseName(c.digest.meta)}</span>
                    <span className="text-[0.9375rem] text-muted">{c.ask}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </End>
    );
  }

  const named = card.key === "which";
  return (
    <Frame title="Cards" at={at} of={deck.length} back={back}>
      <article className="rounded-xl border border-line border-t-[7px] border-t-[#ef7d63] bg-paper px-5 py-6 lg:px-10 lg:py-9">
        <p className="font-semibold text-violet">{card.ask}</p>
        <p className={`read-big mt-3 text-pretty leading-snug ${card.front.length > 260 ? "text-xl" : "text-2xl lg:text-[1.75rem]"}`}>{card.front}</p>
        {!named && card.key !== "doctrine" && <p className="mt-3 text-base text-muted">{caseName(card.digest.meta)}</p>}
        {open && (
          <div ref={answer} tabIndex={-1} className="mt-7 border-t border-line pt-6 outline-none">
            {card.back.map((b) => (
              <div key={b.name}>
                {named ? (
                  <>
                    <p className="font-serif text-2xl leading-snug lg:text-[1.75rem]">{b.name}</p>
                    <p className="mb-4 text-muted">{card.digest.meta.number}</p>
                    {b.lines.length > 0 && <p className="mb-1.5 font-semibold text-violet">Issue</p>}
                  </>
                ) : (
                  <p className="mb-2 font-semibold text-violet">{b.name}</p>
                )}
                <Lines digest={card.digest} lines={b.lines} big={!named && b.lines.length < 3} />
              </div>
            ))}
            <Link href={`/digest/${card.digest.id}`} className="link mt-2 inline-flex min-h-11 items-center text-[0.9375rem]">
              Open the digest
            </Link>
          </div>
        )}
      </article>
      <div className="sticky bottom-0 mt-5 bg-paper py-3">
        {open ? (
          <div role="group" aria-label="How well did you know it?" className="grid grid-cols-3 gap-2.5">
            {ANSWERS.map(([a, name], i) => (
              <button key={a} type="button" className={`btn min-h-[54px] px-2 lg:text-lg ${a === "knew" ? "btn-main" : ""}`} onClick={() => mark(a)} title={s.keys ? `Press ${i + 1}` : undefined}>
                {name}
              </button>
            ))}
          </div>
        ) : (
          <button type="button" className="btn btn-main min-h-[54px] w-full text-lg" onClick={() => setOpen(true)}>
            Show the answer
          </button>
        )}
        <p className="mt-2.5 hidden text-center text-[0.9375rem] text-muted lg:block">{!s.keys ? "\u00a0" : open ? "Or press 1, 2 or 3." : "Say it to yourself first. Space shows the answer."}</p>
      </div>
    </Frame>
  );
}

export function End({ title, back, children }: { title: string; back: string; children: React.ReactNode }) {
  return (
    <main className="wrap flex flex-col items-center gap-5 pb-16 pt-10 text-center lg:pt-14">
      <Rested className="w-full max-w-64" />
      <h1 className="font-serif text-3xl leading-tight lg:text-4xl">{title}</h1>
      {children}
      <Link href={back} className="btn">
        Back to Study
      </Link>
    </main>
  );
}
