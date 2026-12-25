"use client";
import { useEffect, useRef, useState } from "react";
import { DownIcon, OutIcon, UpIcon } from "./icons";
import { lessMotion } from "@/lib/prefs";
import type { Cite, Digest } from "@/lib/types";

/** The whole decision, with the paragraphs behind the chosen line marked. It scrolls inside `box`. */
export default function Decision({ digest, sources, go, onLoad, onUse }: { digest: Digest; sources: number[]; go: number; onLoad: (full: string[], cites: Cite[]) => boolean; onUse: (paragraph: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [find, setFind] = useState("");
  const [at, setAt] = useState(0);
  const full = digest.full;
  const q = find.trim().toLowerCase();
  const hits = q.length > 1 && full ? full.flatMap((p, i) => (p.toLowerCase().includes(q) ? [i + 1] : [])) : [];
  const used = new Map<number, number>();
  Object.values(digest.parts).flat().forEach((l) => l.sources.forEach((n) => used.set(n, (used.get(n) ?? 0) + 1)));
  const first = sources[0];

  const show = (n: number | undefined) => {
    const el = box.current;
    const p = n && el?.querySelector<HTMLElement>(`[data-n="${n}"]`);
    if (el && p) el.scrollTo({ top: p.offsetTop - 60, behavior: lessMotion() ? "auto" : "smooth" });
  };
  // `go` counts up each time a line is chosen, so choosing the same one again scrolls back to it.
  useEffect(() => show(first), [first, go]);

  const step = (by: number) => {
    const next = (at + by + hits.length) % hits.length;
    setAt(next);
    show(hits[next]);
  };

  if (!full) return <GetDecision digest={digest} onLoad={onLoad} />;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <form
        className="flex items-center gap-1.5 border-b border-line p-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (hits.length) step(1);
        }}
      >
        <input
          type="search"
          aria-label="Find words in the decision"
          placeholder="Find words in the decision"
          className="field h-11 min-w-0 flex-1 text-base"
          value={find}
          onChange={(e) => {
            setFind(e.target.value);
            setAt(-1);
          }}
        />
        {q.length > 1 && (
          <>
            <span role="status" className="px-1.5 text-sm tabular-nums text-muted">
              {hits.length ? `${Math.max(1, at + 1)} of ${hits.length}` : "None"}
            </span>
            <button type="button" className="btn btn-quiet px-2.5" aria-label="Previous match" disabled={!hits.length} onClick={() => step(-1)}>
              <UpIcon />
            </button>
            <button type="submit" className="btn btn-quiet px-2.5" aria-label="Next match" disabled={!hits.length}>
              <DownIcon />
            </button>
          </>
        )}
      </form>
      <div ref={box} tabIndex={0} role="group" aria-label="The full decision" className="relative min-h-0 flex-1 overflow-auto overscroll-contain px-4 py-3 lg:px-6">
        {full.map((p, i) => {
          const n = i + 1;
          const opinion = digest.opinions?.find((o) => o.from === n);
          const inside = digest.opinions?.find((o) => n >= o.from && n <= o.to);
          const on = sources.includes(n);
          return (
            <div key={n} data-n={n}>
              {opinion && <h3 className="mb-2 mt-8 border-t border-line pt-6 font-serif text-xl">{opinion.name}</h3>}
              <div className={`-mx-2 grid grid-cols-[2.4rem_1fr] gap-x-2 rounded-md px-2 py-2.5 lg:-mx-3 lg:px-3 ${on ? "bg-tint outline-2 -outline-offset-2 outline-act" : hits[at] === n ? "bg-wash" : ""}`}>
                <span className="pt-1 text-sm tabular-nums text-muted" aria-label={`Paragraph ${n}`}>
                  {inside ? n - inside.from + 1 : n}
                </span>
                <div>
                  <p className="read-big text-pretty text-[1.0625rem] leading-relaxed">{q.length > 1 && p.toLowerCase().includes(q) ? <Marked text={p} q={q} /> : p}</p>
                  {used.has(n) && !on && (
                    <button type="button" className="link min-h-8 text-sm" onClick={() => onUse(n)}>
                      Behind {used.get(n)} {used.get(n) === 1 ? "line" : "lines"} of the digest
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <p className="border-t border-line py-4 text-base text-muted">
          Footnotes are left out here.{" "}
          <a className="link inline-flex items-center gap-1.5" href={digest.url} target="_blank" rel="noopener">
            Read them on Lawphil
            <OutIcon />
          </a>
        </p>
      </div>
    </div>
  );
}

function Marked({ text, q }: { text: string; q: string }) {
  const out: React.ReactNode[] = [];
  const low = text.toLowerCase();
  let from = 0;
  for (let i = low.indexOf(q); i > -1; i = low.indexOf(q, from)) {
    out.push(text.slice(from, i), <mark key={i} className="hl-yellow text-ink">{text.slice(i, i + q.length)}</mark>);
    from = i + q.length;
  }
  return <>{[...out, text.slice(from)]}</>;
}

const WHY: Record<string, string> = {
  link: "There is no decision at this link any more. Try opening it on Lawphil.",
  limit: "You have opened a lot of decisions in a short time. Try again in a few minutes.",
  down: "Lawphil is not answering. Wait a little, then try again.",
};

/** For digests that were made before Lawlite kept the whole decision. */
export function GetDecision({ digest, onLoad }: { digest: Digest; onLoad: (full: string[], cites: Cite[]) => boolean }) {
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState("");
  const get = async () => {
    setBusy(true);
    setBad("");
    try {
      const res = await fetch("/api/decision", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: digest.url }) });
      const got = await res.json();
      if (!res.ok) setBad(WHY[got.kind] ?? WHY.down);
      else if (!onLoad(got.full, got.cites)) setBad("The page on Lawphil has changed since this digest was made, so its paragraphs no longer match. Make the digest again to read them side by side.");
    } catch {
      setBad(navigator.onLine ? WHY.down : "You are not connected to the internet. Connect, then try again.");
    }
    setBusy(false);
  };
  return (
    <div className="p-5">
      <p className="mb-4 max-w-[52ch]">This digest was made before Lawlite kept the whole decision. It can open the page on Lawphil and add the text now. This does not use up one of your digests.</p>
      <button type="button" className="btn btn-main" disabled={busy} onClick={() => void get()}>
        {busy ? "Opening it on Lawphil" : "Get the decision"}
      </button>
      <p role="alert" className="mt-3 max-w-[52ch] text-bad">
        {bad}
      </p>
    </div>
  );
}
