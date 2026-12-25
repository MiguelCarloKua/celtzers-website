"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { digestBlocks, type PaperOptions, WARNING } from "@/lib/paper";
import type { Settings } from "@/lib/settings";
import { caseName } from "@/lib/format";
import type { Digest, PartKey } from "@/lib/types";
import { byline, paperOptions } from "@/lib/word";

/** Width and height in millimetres. */
export const SIZES: Record<Settings["paper"], { w: number; h: number; css: string; name: string }> = {
  a4: { w: 210, h: 297, css: "A4", name: "A4" },
  letter: { w: 215.9, h: 279.4, css: "letter", name: "Letter, or short bond" },
  folio: { w: 215.9, h: 330.2, css: "8.5in 13in", name: "Folio, or long bond" },
};
const MARGIN = 18;

/** Tells the browser's print window which paper to use. Every value comes from the list above. */
export const PageSetup = ({ paper, numbers }: { paper: Settings["paper"]; numbers: boolean }) => (
  <style>{`@page { size: ${SIZES[paper].css}; margin: ${MARGIN}mm;${numbers ? ' @bottom-center { content: counter(page); font: 9pt Georgia, serif; color: #55506a; }' : ""} }`}</style>
);

export function CaseOnPaper({ digest, options, inReviewer = false }: { digest: Digest; options: PaperOptions; inReviewer?: boolean }) {
  const Title = inReviewer ? "h2" : "h1";
  const Part = inReviewer ? "h3" : "h2";
  return digestBlocks(digest, options).map((b, i) => {
    switch (b.is) {
      case "case":
        return <Title key={i} className="mb-[.35em] font-serif text-[1.7em] leading-tight text-deep">{b.text}</Title>;
      case "about":
        return <p key={i} className="text-muted">{b.text}</p>;
      case "part":
        return <Part key={i} className="mb-[.3em] mt-[1.1em] text-[1.08em] font-bold text-violet">{b.text}</Part>;
      case "date":
        return <p key={i} className="mt-[.5em] break-after-avoid font-serif text-deep">{b.text}</p>;
      case "note":
        return <p key={i} className="mb-[.45em] ml-[1.2em] whitespace-pre-line italic text-muted">Note: {b.text}</p>;
      case "cite":
        return <p key={i} className="mt-[1.3em]"><em>{b.title}</em>{b.text}</p>;
      default:
        return (
          <p key={i} className={`mb-[.45em] text-pretty ${b.is === "line" ? "read-text" : ""}`}>
            {b.highlight ? <mark className={`hl-${b.highlight} text-ink`}>{b.text}</mark> : b.text}
            {b.source && <span className="whitespace-nowrap text-[.82em] text-muted"> ({b.source})</span>}
          </p>
        );
    }
  });
}

const Byline = ({ settings }: { settings: Settings }) => {
  const by = byline(settings);
  return by.length ? <p className="mb-[1em] text-muted">{by.join(", ")}</p> : null;
};
const Small = ({ children }: { children: React.ReactNode }) => <p className="[overflow-wrap:anywhere] mt-[1em] border-t border-line pt-[.6em] text-[.82em] text-muted">{children}</p>;

const BOX = "sheet mx-auto border border-line p-6 shadow-lg sm:p-[18mm]";

export function DigestSheet({ digest, settings }: { digest: Digest; settings: Settings }) {
  return (
    <div className={BOX} style={{ maxWidth: `${SIZES[settings.paper].w}mm`, fontSize: "11pt" }}>
      <Byline settings={settings} />
      <CaseOnPaper digest={digest} options={paperOptions(settings)} />
      <Small>{WARNING} {digest.url}</Small>
    </div>
  );
}

export function ReviewerSheet({ name, digests, parts, settings }: { name: string; digests: Digest[]; parts: PartKey[]; settings: Settings }) {
  return (
    <div className={BOX} style={{ maxWidth: `${SIZES[settings.paper].w}mm`, fontSize: "11pt" }}>
      <h1 className="mb-[.4em] font-serif text-[2.2em] leading-tight text-deep">{name}</h1>
      <Byline settings={settings} />
      <h2 className="mb-[.4em] mt-[1.2em] text-[1.08em] font-bold text-violet">Cases</h2>
      <ol className="list-decimal pl-[1.6em]">
        {digests.map((d) => (
          <li key={d.id} className="mb-[.3em] pl-[.3em]">
            <a href={`#case-${d.id}`} className="font-serif underline decoration-line underline-offset-2">{caseName(d.meta)}</a>
            <span className="text-[.86em] text-muted"> {d.meta.number}{d.meta.date && `, ${d.meta.date}`}</span>
          </li>
        ))}
      </ol>
      <Small>{WARNING}</Small>
      {digests.map((d) => (
        <section key={d.id} id={`case-${d.id}`} className="mt-[3em] scroll-mt-4 break-before-page border-t border-line pt-[2em] print:mt-0 print:border-0 print:pt-0">
          <CaseOnPaper digest={d} options={paperOptions(settings, parts)} inReviewer />
        </section>
      ))}
    </div>
  );
}

const ONE: PartKey[] = ["issue", "ruling", "doctrine", "reasons", "facts"];
const STEPS = [11, 10.5, 10, 9.5, 9, 8.5];

/** Takes lines off the end, first of long facts, then of long reasons. The issue and the ruling always stay whole. */
function trim(d: Digest, drop: number): Digest {
  const keep = { facts: d.parts.facts.length, reasons: d.parts.reasons.length };
  const take = (k: keyof typeof keep, least: number) => {
    const n = Math.min(drop, Math.max(0, keep[k] - least));
    keep[k] -= n;
    drop -= n;
  };
  take("facts", 4);
  take("reasons", 3);
  take("facts", 0);
  take("reasons", 1);
  return { ...d, parts: { ...d.parts, facts: d.parts.facts.slice(0, keep.facts), reasons: d.parts.reasons.slice(0, keep.reasons) } };
}

/** Makes the text smaller, then leaves lines out, until it fits on one page. Give it a new `key` when anything it shows changes. */
export function OnePageSheet({ digest, settings }: { digest: Digest; settings: Settings }) {
  const box = useRef<HTMLDivElement>(null);
  const [try_, setTry] = useState(0);
  const { w, h } = SIZES[settings.paper];
  const most = digest.parts.facts.length + Math.max(0, digest.parts.reasons.length - 1);
  const drop = Math.max(0, try_ - STEPS.length + 1);
  const left = `${drop} ${drop === 1 ? "line was" : "lines were"}`;
  const size = STEPS[Math.min(try_, STEPS.length - 1)];
  const room = h - 2 * MARGIN - 6;

  useLayoutEffect(() => {
    const el = box.current!;
    const mm = 96 / 25.4;
    const again = () => el.offsetHeight > room * mm && drop < most && setTry((n) => n + 1);
    again();
    // The fonts may arrive after the first measure.
    void document.fonts.ready.then(again);
  }, [try_, room, drop, most]);

  const inside = (
    <>
      <Byline settings={settings} />
      <CaseOnPaper digest={trim(digest, drop)} options={{ ...paperOptions(settings, ONE), cites: false }} />
      <Small>
        {drop > 0 && `${left} left out to fit one page. `}
        {WARNING} {digest.url}
      </Small>
    </>
  );
  return (
    <>
      <p role="status" className="mx-auto mb-4 text-base text-muted print:hidden" style={{ maxWidth: `${w}mm` }}>
        {drop ? `${left} left out so it fits on one page.` : "Everything in these parts fits on one page."} It has the issue, ruling, doctrine, reasons and facts.
      </p>
      <div aria-hidden className="pointer-events-none invisible fixed left-0 top-0 h-0 overflow-hidden print:hidden">
        <div ref={box} className="sheet flow-root" style={{ width: `${w - 2 * MARGIN}mm`, fontSize: `${size}pt` }}>
          {inside}
        </div>
      </div>
      <div className={BOX} style={{ maxWidth: `${w}mm`, fontSize: `${size}pt` }}>
        {inside}
      </div>
    </>
  );
}

/** What to put on paper. These are the reader's settings, so they stay the same next time. */
export const INCLUDES: [keyof Pick<Settings, "sourceNumbers" | "notes" | "cites">, string][] = [
  ["sourceNumbers", "Paragraph numbers"],
  ["notes", "My notes and highlights"],
  ["cites", "Cases and laws cited"],
];
