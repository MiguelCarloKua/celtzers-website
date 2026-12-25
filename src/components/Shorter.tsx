"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CaseTitle from "./CaseTitle";
import { example } from "@/lib/example";
import { lessMotion } from "@/lib/prefs";

const { issue, ruling, reasons, facts } = example.parts;
/** name, text, place in the decision, place in the digest, size in the digest */
const ITEMS: [string, string, number, number, number][] = [
  ["Reason", reasons.at(-1)!.text, 472, 358, 21],
  ["Facts", facts[4].text, 76, 484, 19],
  ["Issue", issue[0].text, 346, 0, 21],
  ["Ruling", ruling[0].text, 594, 156, 30],
];
const BARS = [
  [0, 5],
  [154, 11],
  [438, 2],
  [534, 4],
  [684, 8],
].flatMap(([y, n]) => Array.from({ length: n }, (_, i) => ({ top: y + i * 19, width: (i + 1) % 6 ? 100 : [58, 71, 42][(y + i) % 3], wait: (i % 9) * 22 })));

export default function Shorter() {
  const [long, setLong] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const play = () => {
    clearTimeout(timer.current);
    if (lessMotion()) return setLong(!long);
    setLong(true);
    setBusy(true);
    timer.current = setTimeout(() => {
      setLong(false);
      setBusy(false);
    }, 1900);
  };

  return (
    <main className="grid bg-band lg:grid-cols-[1fr_1.25fr] lg:gap-18">
      <div className="px-5 pb-10 pt-8 text-white lg:flex lg:flex-col lg:justify-between lg:pb-14 lg:pl-[max(40px,calc(50vw-600px))] lg:pr-0 lg:pt-24">
        <div>
          <h1 className="font-serif text-4xl leading-[1.1] tracking-[-.015em] xl:text-[3.75rem]">A long decision, cut down to what it decided</h1>
          <p className="mb-7 mt-5 min-h-[60px] max-w-[40ch] text-lg text-pale">
            {long ? "The issue and the ruling are in here somewhere." : "The issue and the ruling come first. The facts are right below."}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-light min-h-[54px] px-6 text-lg" onClick={play}>
              {long && !busy ? "Show the digest" : "Watch it get shorter"}
            </button>
            <Link href="/digest/example" className="btn btn-ghost min-h-[54px] px-6 text-lg">
              Read this digest
            </Link>
          </div>
        </div>
        <p className="mt-10 max-w-[52ch] text-[0.9375rem] text-soft">The sentences come from the digest of {example.meta.number}. The grey lines stand for the rest of the decision.</p>
      </div>
      <div className="overflow-hidden bg-paper px-5 pt-9 lg:px-16 lg:pt-13">
        <p className="text-base text-muted">
          {example.meta.number}, {example.meta.date}
        </p>
        <p className="mb-7 mt-1.5 max-w-[25em] font-serif text-2xl leading-[1.3]">
          <CaseTitle meta={example.meta} />
        </p>
        <div className="border-t border-line">
          <div className="relative mt-6.5 h-[660px] lg:h-[620px]">
            {BARS.map((b, i) => (
              <div
                key={i}
                aria-hidden
                className="mv absolute left-0 h-[7px] rounded-sm bg-track"
                style={{ top: b.top, width: `${b.width}%`, opacity: long ? 1 : 0, transform: long ? "none" : "scaleX(.55)", transitionDelay: `${b.wait}ms` }}
              />
            ))}
            {ITEMS.map(([name, text, from, to, size]) => (
              <div key={name} className="mv absolute inset-x-0 top-0" style={{ transform: `translateY(${long ? from : to}px)` }}>
                <p className="mv mb-1 text-base font-bold text-violet" style={{ opacity: long ? 0 : 1 }}>
                  {name}
                </p>
                <p className="mv font-serif leading-[1.45]" style={{ fontSize: long ? 16 : `min(${size}px, ${size === 30 ? "5.6vw" : "4.6vw"})` }}>
                  <span className="mv box-decoration-clone py-0.5" style={{ background: long ? "var(--track)" : "transparent" }}>
                    {text}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
