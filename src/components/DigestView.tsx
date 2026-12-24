"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CaseTitle from "./CaseTitle";
import Cited from "./Cited";
import Decision from "./Decision";
import { SubjectPicker, Tags } from "./Filing";
import { AlertIcon, BookIcon, CheckIcon, CloseIcon, CopyIcon, DownloadIcon, EditIcon, NoteIcon, OutIcon, PrintIcon, RedoIcon, StarIcon, UndoIcon } from "./icons";
import { Check, Dialog, ITEM, Menu } from "./ui";
import { citationText } from "@/lib/cite";
import { compare } from "@/lib/diff";
import { downloadDigestFile } from "@/lib/files";
import { courtLine } from "@/lib/format";
import { asHtml, asText, copyCitation, copyRich, digestBlocks, opinionOf } from "@/lib/paper";
import { lessMotion, useSettings } from "@/lib/prefs";
import { rouge } from "@/lib/sources";
import { changeDigests } from "@/lib/store";
import { say } from "@/lib/toast";
import { type Cite, type Digest, EXTRAS, type Highlight, type Line, PART_NAMES, PART_ORDER, type PartKey, type Parts } from "@/lib/types";
import { downloadWord, paperOptions } from "@/lib/word";

const SHORT: Record<PartKey, string> = { issue: "Issue", ruling: "Ruling", doctrine: "Doctrine", reasons: "Reasons", petitioner: "Petitioner", respondent: "Respondent", facts: "Facts", history: "Courts", opinions: "Opinions" };
const KEYS = [
  ["J", "Next line"],
  ["K", "Line before"],
  ["N", "Next line you have not checked"],
  ["C", "Mark the line as checked"],
  ["H", "Highlight the line"],
  ["M", "Write a note on the line"],
  ["D", "Open or close the full decision"],
  ["E", "Start editing"],
  ["Esc", "Finish editing, or close the line"],
];

const clock = () => Date.now();

interface Past {
  parts: Parts;
  /** Typing in one line counts as one change. */
  tag: string;
  at: number;
}

export default function DigestView({ digest, onChange, sample = false }: { digest: Digest; onChange: (d: Digest) => void; sample?: boolean }) {
  const s = useSettings();
  const [picked, setPicked] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [beside, setBeside] = useState(false);
  const [phone, setPhone] = useState<"digest" | "decision">("digest");
  const [showing, setShowing] = useState<number[] | null>(null);
  const [go, setGo] = useState(0);
  const [dialog, setDialog] = useState<"keys" | "share" | "compare" | null>(null);
  const [withNotes, setWithNotes] = useState(false);
  const [scores, setScores] = useState<[string, { one: number; l: number }][] | null>(null);
  const [past, setPast] = useState<Past[]>([]);
  const [future, setFuture] = useState<Parts[]>([]);
  const page = useRef<HTMLDivElement>(null);

  const parts = PART_ORDER.filter((k) => digest.parts[k].length);
  const all = useMemo(() => PART_ORDER.flatMap((k) => digest.parts[k]), [digest.parts]);
  const checked = all.filter((l) => l.checked).length;
  const left = all.length - checked;
  const line = all.find((l) => l.id === picked);
  const hasSources = all.some((l) => l.sources.length);
  const edited = all.filter((l) => l.original !== undefined && l.original !== l.text);
  const missing = EXTRAS.filter((k) => digest.missing?.[k]);

  const put = (next: Parts, tag: string) => {
    const now = clock();
    const last = past.at(-1);
    if (last && tag.startsWith("type:") && last.tag === tag && now - last.at < 1500 && !future.length) setPast([...past.slice(0, -1), { ...last, at: now }]);
    else setPast([...past.slice(-99), { parts: digest.parts, tag, at: now }]);
    setFuture([]);
    onChange({ ...digest, parts: next });
  };
  const change = (id: string, patch: (l: Line) => Line, tag = "one") => {
    const next = { ...digest.parts };
    for (const k of PART_ORDER) next[k] = digest.parts[k].map((l) => (l.id === id ? patch(l) : l));
    put(next, tag);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast(past.slice(0, -1));
    setFuture([digest.parts, ...future]);
    onChange({ ...digest, parts: last.parts });
  };
  const redo = () => {
    if (!future.length) return;
    setPast([...past, { parts: digest.parts, tag: "redo", at: 0 }]);
    onChange({ ...digest, parts: future[0] });
    setFuture(future.slice(1));
  };

  const mark = (id: string) => change(id, (l) => ({ ...l, checked: l.checked ? undefined : true }));
  const edit = (id: string, text: string) => change(id, (l) => ({ ...l, text, original: l.original ?? l.text, checked: undefined }), `type:${id}`);

  const pick = useCallback((id: string | null, follow = false) => {
    setPicked(id);
    setShowing(null);
    setGo((n) => n + 1);
    if (id && follow)
      requestAnimationFrame(() => {
        const row = document.getElementById(`line-${id}`);
        row?.scrollIntoView({ block: "center", behavior: lessMotion() ? "auto" : "smooth" });
        row?.querySelector("button")?.focus({ preventScroll: true });
      });
  }, []);
  const nextLeft = () => {
    const from = all.findIndex((l) => l.id === picked);
    const next = [...all.slice(from + 1), ...all.slice(0, from + 1)].find((l) => !l.checked);
    if (next) {
      setPhone("digest");
      pick(next.id, true);
    } else say("You have checked every line.");
  };
  const showParagraph = (n: number) => {
    setBeside(true);
    setPhone("decision");
    setShowing([n]);
    setGo((x) => x + 1);
    if (!beside) requestAnimationFrame(() => document.getElementById("reading")?.scrollIntoView());
  };

  useEffect(() => {
    if (!editing) return;
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") return setEditing(false);
      if (!(e.ctrlKey || e.metaKey) || e.altKey || !["z", "y"].includes(e.key.toLowerCase())) return;
      e.preventDefault();
      if (e.key.toLowerCase() === "y" || e.shiftKey) redo();
      else undo();
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  });
  useEffect(() => {
    if (!s.keys || editing || dialog) return;
    const keys = (e: KeyboardEvent) => {
      const on = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || on.closest("input, textarea, select, dialog, [contenteditable]")) return;
      const at = all.findIndex((l) => l.id === picked);
      const act: Record<string, () => void> = {
        j: () => pick(all[Math.min(all.length - 1, at + 1)].id, true),
        k: () => pick(all[Math.max(0, at - 1)].id, true),
        n: nextLeft,
        c: () => line && mark(line.id),
        h: () => line && change(line.id, (l) => ({ ...l, highlight: l.highlight ? undefined : "yellow" })),
        m: () => [...document.querySelectorAll<HTMLElement>("[data-note]")].find((n) => n.offsetParent)?.focus(),
        d: () => setBeside(!beside),
        e: () => setEditing(true),
        escape: () => pick(null),
        "?": () => setDialog("keys"),
      };
      const run = act[e.key.toLowerCase()];
      if (!run) return;
      e.preventDefault();
      run();
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  });

  const copyPart = async (key: PartKey) => {
    const blocks = digestBlocks(digest, { ...paperOptions(s, [key]), sourceNumbers: false, notes: false, cites: false }).filter((b) => b.is === "line");
    say((await copyRich(asHtml(blocks), asText(blocks))) ? `${PART_NAMES[key]} copied.` : "Your browser blocked copying. Select the text and copy it instead.");
  };
  const copyAll = async () => {
    const blocks = digestBlocks(digest, paperOptions(s));
    say((await copyRich(asHtml(blocks), asText(blocks))) ? "The digest is copied, with its headings." : "Your browser blocked copying. Select the text and copy it instead.");
  };
  const word = async () => {
    try {
      await downloadWord(digest, s);
    } catch {
      say("The Word file could not be made. Try again.");
    }
  };
  const score = () =>
    setScores(
      parts.map((k) => {
        const lines = digest.parts[k];
        const from = [...new Set(lines.flatMap((l) => l.sources))].sort((a, b) => a - b);
        return [PART_NAMES[k], rouge(lines.map((l) => l.text).join(" "), from.map((n) => digest.paras[n]).join(" "))];
      })
    );
  /** Adds the whole text to an older digest, but only when it is still the text the digest was made from. */
  const load = (full: string[], cites: Cite[]) => {
    if (!Object.entries(digest.paras).every(([n, p]) => full[Number(n) - 1] === p)) return false;
    onChange({ ...digest, full, cites });
    return true;
  };

  const tools = (l: Line) => <Tools key={l.id} line={l} onMark={() => mark(l.id)} onHighlight={(highlight) => change(l.id, (x) => ({ ...x, highlight }))} onNote={(note) => change(l.id, (x) => ({ ...x, note: note || undefined }), `type:note-${l.id}`)} />;
  const source = (l: Line) => <Source line={l} digest={digest} hasSources={hasSources} onOpen={() => (l.sources.length ? showParagraph(l.sources[0]) : setBeside(true))} />;
  const toCheck = left ? `${left} ${left === 1 ? "line" : "lines"} left to check` : "Every line is checked";
  const bar = (
    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-track">
      <div className="h-full bg-act" style={{ width: `${(checked / all.length) * 100}%` }} />
    </div>
  );

  return (
    <>
      <div className="bg-band text-white">
        <div className="wrap pb-7 pt-4 lg:pb-9 lg:pt-11">
          <p className="font-medium text-soft">{digest.meta.number}</p>
          <h1 className="mb-4 mt-2 max-w-[22em] font-serif text-[1.8125rem] leading-[1.2] tracking-[-.01em] lg:mb-6 lg:text-[3.125rem] lg:leading-[1.16]">
            <CaseTitle meta={digest.meta} soft="text-soft" />
          </h1>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <p className="text-pale">
              {[digest.meta.court, digest.meta.division].filter(Boolean).join(", ")}
              <br />
              {digest.meta.date && `${digest.meta.date}. `}
              {courtLine({ ...digest.meta, court: "", division: "" })} {digest.length === "short" ? "Short digest, read" : "Case read"} {digest.direction === "forward" ? "top to bottom" : "bottom to top"}.
            </p>
            <div className="flex w-full flex-wrap gap-2.5 sm:w-auto">
              {!sample && (
                <button type="button" className="btn btn-ghost px-3" aria-pressed={!!digest.favorite} aria-label="Favorite" title="Favorite" onClick={() => changeDigests([digest.id], (d) => ({ favorite: d.favorite ? undefined : true }))}>
                  <StarIcon on={digest.favorite} />
                </button>
              )}
              <button type="button" className="btn btn-ghost flex-1 px-3 sm:flex-none" aria-pressed={editing} onClick={() => setEditing(!editing)}>
                <EditIcon />
                {editing ? "Finish editing" : "Edit"}
              </button>
              <button type="button" className="btn btn-light flex-1 px-3 sm:flex-none" onClick={word}>
                <DownloadIcon />
                Word file
              </button>
              <Menu name={<span className="sr-only sm:not-sr-only">More</span>} className="btn btn-ghost px-3">
                <Link href={`/digest/${digest.id}/print`} className={ITEM}>
                  <PrintIcon />
                  Print or save as PDF
                </Link>
                <Link href={`/digest/${digest.id}/print?one=1`} className={ITEM}>
                  <PrintIcon />
                  One-page version
                </Link>
                <button type="button" className={ITEM} onClick={() => void copyAll()}>
                  <CopyIcon />
                  Copy the digest
                </button>
                <button type="button" className={ITEM} title={citationText(digest.meta, s.cite)} onClick={async () => say((await copyCitation(digest, s.cite)) ? `Copied: ${citationText(digest.meta, s.cite)}` : "Your browser blocked copying.")}>
                  <CopyIcon />
                  Copy the citation
                </button>
                <button type="button" className={ITEM} onClick={() => setDialog("share")}>
                  <OutIcon />
                  Share as a file
                </button>
                <button type="button" className={ITEM} disabled={!edited.length} onClick={() => setDialog("compare")}>
                  <EditIcon />
                  Compare with the original
                </button>
                {!sample && (
                  <Link href={`/study?do=recite&case=${digest.id}`} className={ITEM}>
                    <NoteIcon />
                    Practice recitation
                  </Link>
                )}
                {s.keys && (
                  <button type="button" className={`${ITEM} hidden lg:flex`} onClick={() => setDialog("keys")}>
                    <span className="w-[18px] text-center font-bold">?</span>
                    Keyboard shortcuts
                  </button>
                )}
              </Menu>
            </div>
          </div>
          {sample ? (
            <p className="mt-5 text-base text-soft">This is an example. You can try everything, but changes to it are not saved.</p>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#5a4a94] pt-4 text-base">
              <SubjectPicker digest={digest} className="field h-10 min-h-0 w-auto min-w-0 max-w-full" />
              <Tags digest={digest} />
            </div>
          )}
        </div>
      </div>

      {digest.fromFile && (
        <div className="border-b border-line bg-tint">
          <p className="wrap flex gap-3 py-3">
            <span className="text-bad"><AlertIcon /></span>
            This digest came from a file. Whoever sent it may have changed the digest or the paragraphs, so check it on Lawphil.
          </p>
        </div>
      )}

      <div
        id="reading"
        ref={page}
        className={`grid scroll-mt-0 items-start pb-12 lg:pb-18 lg:pt-11 ${beside ? "mx-auto max-w-[1560px] px-5 lg:grid-cols-[1fr_1fr] lg:gap-8 lg:px-10 lg:pt-6" : "wrap lg:grid-cols-[1fr_300px] lg:gap-10 xl:grid-cols-[150px_1fr_336px] xl:gap-14"}`}
      >
        <nav
          aria-label="Sections"
          className={`sticky top-0 z-10 -mx-5 flex gap-x-5 overflow-x-auto border-b border-line bg-paper px-5 py-1 [scrollbar-width:none] ${beside ? "hidden" : "lg:hidden xl:static xl:sticky xl:top-6 xl:mx-0 xl:block xl:border-0 xl:p-0"}`}
        >
          {[...parts, "cites" as const].map((k) => (
            <a key={k} href={`#${k}`} className="flex min-h-11 items-center whitespace-nowrap font-medium text-muted hover:text-deep hover:underline">
              <span className="xl:hidden">{k === "cites" ? "Cited" : SHORT[k]}</span>
              <span className="hidden xl:inline">{k === "cites" ? "Cited" : k === "history" ? "Lower courts" : k === "petitioner" || k === "respondent" || k === "opinions" ? SHORT[k] : PART_NAMES[k]}</span>
            </a>
          ))}
        </nav>
        {beside && (
          <div role="group" aria-label="Show" className="sticky top-0 z-10 -mx-5 flex items-center gap-2 border-b border-line bg-paper px-5 py-2 lg:hidden">
            {(["digest", "decision"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={phone === v} className={`btn flex-1 px-2 ${phone === v ? "btn-main" : ""}`} onClick={() => setPhone(v)}>
                {v === "digest" ? "Digest" : "Decision"}
              </button>
            ))}
            <button type="button" className="btn btn-quiet px-2.5" aria-label="Close the decision" onClick={() => setBeside(false)}>
              <CloseIcon />
            </button>
          </div>
        )}

        <main className={`min-w-0 flex-col gap-7 pt-5 lg:flex lg:gap-9 lg:pt-0 ${beside && phone === "decision" ? "hidden" : "flex"}`}>
          {editing ? (
            <div className="sticky top-12 z-10 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-tint px-4.5 py-2.5 lg:top-3">
              <p className="min-w-0 flex-1 basis-60 text-base">You are editing. Changes are saved as you type.</p>
              <div className="flex gap-1.5">
                <button type="button" className="btn px-3" disabled={!past.length} onClick={undo}>
                  <UndoIcon />
                  Undo
                </button>
                <button type="button" className="btn px-3" disabled={!future.length} onClick={redo}>
                  <RedoIcon />
                  Redo
                </button>
                <button type="button" className="btn btn-main px-3" onClick={() => setEditing(false)}>
                  Finish
                </button>
              </div>
            </div>
          ) : (
            <div className={beside ? "" : "lg:hidden"}>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <p className="text-base font-medium">{toCheck}</p>
                {left > 0 && (
                  <button type="button" className="link min-h-11 font-semibold" onClick={nextLeft}>
                    Next unchecked line
                  </button>
                )}
              </div>
              {bar}
              {!beside && (
                <>
                  <p className="mt-3 text-base text-muted">Tap a line to see the paragraph it came from.</p>
                  <button type="button" className="btn mt-3 w-full" onClick={() => (setBeside(true), setPhone("decision"))}>
                    <BookIcon />
                    Read the full decision
                  </button>
                </>
              )}
            </div>
          )}

          {parts.map((k) => (
            <section key={k} id={k} aria-labelledby={`${k}-name`}>
              <div className="mb-1.5 flex items-center justify-between gap-4 border-t border-line pt-2.5">
                <h2 id={`${k}-name`} className="text-lg font-bold text-violet lg:text-[1.1875rem]">
                  {PART_NAMES[k]}
                </h2>
                <button type="button" className="btn btn-quiet -mr-2.5 px-2.5 text-[0.9375rem]" aria-label={`Copy ${PART_NAMES[k]}`} onClick={() => void copyPart(k)}>
                  <CopyIcon />
                  Copy
                </button>
              </div>
              {k === "opinions" && <p className="mb-1 max-w-[60ch] text-base text-muted">What single justices wrote. This is not the ruling of the Court.</p>}
              {grouped(digest, k).map(([head, lines], g) => (
                <div key={g} className={k === "history" && !beside ? "grid gap-x-6 py-1.5 lg:grid-cols-[128px_1fr]" : ""}>
                  {(k === "history" || k === "opinions") && <h3 className="pt-2.5 font-serif text-lg text-deep">{head}</h3>}
                  <div>
                    {lines.map((l) => (
                      <Row
                        key={l.id}
                        line={l}
                        size={k === "ruling" ? "big" : (k === "issue" && l === digest.parts.issue[0]) || k === "doctrine" ? "mid" : "base"}
                        on={picked === l.id}
                        editing={editing}
                        flag={hasSources}
                        beside={beside}
                        onPick={() => pick(picked === l.id ? null : l.id)}
                        onEdit={(text) => edit(l.id, text)}
                        onBack={() => change(l.id, (x) => ({ ...x, text: x.original ?? x.text, original: undefined, checked: undefined }))}
                      >
                        {!beside && source(l)}
                        {beside && (
                          <button type="button" className="btn mb-3 w-full lg:hidden" onClick={() => setPhone("decision")}>
                            <BookIcon />
                            See it in the decision
                          </button>
                        )}
                        {beside && !l.sources.length && <p className="mb-3 text-base text-muted">No paragraph in the decision fits this line. Check it before you use it.</p>}
                        {tools(l)}
                      </Row>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))}
          {missing.map((k) => (
            <section key={k} className="border-t border-line pt-2.5">
              <h2 className="text-lg font-bold text-violet lg:text-[1.1875rem]">{PART_NAMES[k]}</h2>
              <p className="mt-2 text-muted">
                {digest.missing![k] === "failed" ? "This part could not be written. Make the digest again to try once more." : k === "opinions" ? "Lawphil lists no separate opinions with this decision." : "The decision does not state any."}
              </p>
            </section>
          ))}

          <Cited digest={digest} onLoad={load} onGo={showParagraph} />

          {hasSources && (
            <section aria-labelledby="scores-name" className="border-t border-line pt-5">
              <h2 id="scores-name" className="head2">
                Similarity scores
              </h2>
              <p className="mb-4 mt-2 max-w-[62ch]">
                These count the words a section shares with the paragraphs it came from. A digest is much shorter than its source, so low numbers are normal. They do not tell you that the digest is legally right.
              </p>
              {scores ? (
                <table className="w-full max-w-[34rem] text-left">
                  <thead className="text-[0.9375rem] text-muted">
                    <tr>
                      <th className="py-2 font-medium">Section</th>
                      <th className="py-2 text-right font-medium">Shared words (ROUGE-1)</th>
                      <th className="py-2 pl-4 text-right font-medium">In the same order (ROUGE-L)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scores.map(([name, x]) => (
                      <tr key={name} className="border-t border-line tabular-nums">
                        <th className="py-2.5 font-medium">{name}</th>
                        <td className="py-2.5 text-right">{x.one.toFixed(2)}</td>
                        <td className="py-2.5 text-right">{x.l.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <button type="button" className="btn" onClick={score}>
                  Work out scores
                </button>
              )}
            </section>
          )}
        </main>

        {beside ? (
          <aside aria-label="Decision" className={`-mx-5 flex-col overflow-hidden bg-paper lg:sticky lg:top-6 lg:mx-0 lg:flex lg:h-[calc(100dvh-3rem)] lg:rounded-[10px] lg:border lg:border-line ${phone === "decision" ? "flex h-[calc(100dvh-3.8rem)]" : "hidden"}`}>
            <div className="hidden items-center justify-between gap-3 border-b border-line py-2 pl-6 pr-2.5 lg:flex">
              <h2 className="text-[1.1875rem] font-bold">The full decision</h2>
              <button type="button" className="btn btn-quiet px-3" onClick={() => setBeside(false)}>
                <CloseIcon />
                Close
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <Decision digest={digest} sources={showing ?? line?.sources ?? []} go={go} onLoad={load} onUse={(n) => {
                const l = all.find((x) => x.sources.includes(n));
                if (l) {
                  setPhone("digest");
                  pick(l.id, true);
                }
              }} />
            </div>
            {line && (
              <div className="flex items-center gap-3 border-t border-line bg-tint px-4 py-3 lg:hidden">
                <p className="line-clamp-2 min-w-0 flex-1 text-[0.9375rem]">{line.text}</p>
                <button type="button" className="btn btn-main px-3" aria-pressed={!!line.checked} onClick={() => mark(line.id)}>
                  <CheckIcon />
                  {line.checked ? "Undo" : "Checked"}
                </button>
              </div>
            )}
          </aside>
        ) : (
          <aside aria-label="Source" className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] overflow-auto rounded-[10px] border border-line bg-paper p-5.5 lg:block">
            <h2 className="text-[1.1875rem] font-bold">Check the source</h2>
            {line ? (
              <>
                <p className="mt-4 text-sm font-semibold text-muted">In the digest</p>
                <p className="mt-1 text-base">{line.text}</p>
                <div className="mt-4.5">
                  {source(line)}
                  {tools(line)}
                </div>
              </>
            ) : (
              <>
                <p className="mt-3 text-base text-muted">Choose any line to see the paragraph it came from.</p>
                <button type="button" className="btn mt-4 w-full px-3" onClick={() => setBeside(true)}>
                  <BookIcon />
                  Read the full decision
                </button>
              </>
            )}
            <div className="mt-4.5 border-t border-line pt-4">
              <p className="text-[0.9375rem]">
                You have checked {checked} of {all.length} lines.
              </p>
              {bar}
              {left > 0 && (
                <button type="button" className="link mt-1.5 min-h-11 text-base font-semibold" onClick={nextLeft}>
                  Next unchecked line
                </button>
              )}
            </div>
          </aside>
        )}
      </div>

      <Dialog open={dialog === "keys"} onClose={() => setDialog(null)} title="Keyboard shortcuts">
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-2.5">
          {KEYS.map(([key, does]) => (
            <div key={key} className="contents">
              <dt>
                <kbd className="inline-flex min-w-9 justify-center rounded-md border border-edge px-2 py-0.5 font-sans text-base font-semibold">{key}</kbd>
              </dt>
              <dd>{does}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-base text-muted">
          While editing, Ctrl Z undoes and Ctrl Y does it again. You can turn single keys off in{" "}
          <Link href="/settings#reading" className="link">
            Settings
          </Link>
          .
        </p>
        <button type="button" className="btn btn-main mt-5" onClick={() => setDialog(null)}>
          Close
        </button>
      </Dialog>
      <Dialog open={dialog === "share"} onClose={() => setDialog(null)} title="Share this digest as a file">
        <p>Send the file to someone, and they can open it from their own Your digests page. Nothing is uploaded. Your checks, tags and subject stay out of it, so they can check the lines themselves.</p>
        <div className="mt-3">
          <Check name="Include my notes and highlights" on={withNotes} onChange={setWithNotes} />
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-main"
            onClick={() => {
              downloadDigestFile(digest, withNotes);
              setDialog(null);
            }}
          >
            <DownloadIcon />
            Download the file
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setDialog(null)}>
            Cancel
          </button>
        </div>
      </Dialog>
      <Dialog open={dialog === "compare"} onClose={() => setDialog(null)} title="What you changed">
        {edited.length ? (
          <>
            <p className="mb-4 text-base text-muted">
              <span className="rounded-sm bg-[var(--gone)] px-1 text-ink line-through">Taken out</span> and <span className="rounded-sm bg-[var(--added)] px-1 text-ink">put in</span>.
            </p>
            {edited.map((l) => (
              <div key={l.id} className="border-t border-line py-4">
                <p className="read-text">
                  {compare(l.original!, l.text).map((c, i) =>
                    c.is === "same" ? (
                      <span key={i}>{c.text}</span>
                    ) : c.is === "gone" ? (
                      <del key={i} className="rounded-sm bg-[var(--gone)]">
                        {c.text}
                      </del>
                    ) : (
                      <ins key={i} className="rounded-sm bg-[var(--added)] no-underline">
                        {c.text}
                      </ins>
                    )
                  )}
                </p>
                <button type="button" className="link min-h-11 font-semibold" onClick={() => change(l.id, (x) => ({ ...x, text: x.original!, original: undefined, checked: undefined }))}>
                  Put the original back
                </button>
              </div>
            ))}
          </>
        ) : (
          <p>Every line is as it was made.</p>
        )}
        <button type="button" className="btn btn-main mt-3" onClick={() => setDialog(null)}>
          Close
        </button>
      </Dialog>
    </>
  );
}

/** Keeps neighbours with the same date, or from the same opinion, together. */
function grouped(d: Digest, k: PartKey): [string, Line[]][] {
  const out: [string, Line[]][] = [];
  for (const l of d.parts[k]) {
    const head = k === "history" ? (l.date ?? "") : k === "opinions" ? opinionOf(d, l.sources) || "Not matched to one opinion" : "";
    const last = out.at(-1);
    if (last && last[0] === head) last[1].push(l);
    else out.push([head, [l]]);
  }
  return out;
}

const SIZES = { big: "read-big text-2xl leading-[1.42] lg:text-[1.9375rem]", mid: "read-big text-xl leading-[1.42] lg:text-2xl", base: "read-text lg:text-lg" };

function Row(props: {
  line: Line;
  size: keyof typeof SIZES;
  on: boolean;
  editing: boolean;
  flag: boolean;
  beside: boolean;
  onPick: () => void;
  onEdit: (text: string) => void;
  onBack: () => void;
  children: React.ReactNode;
}) {
  const { line, on } = props;
  if (props.editing) {
    const changed = line.original !== undefined && line.original !== line.text;
    return (
      <div className="my-1.5">
        <textarea aria-label="Edit line" className="field read-text field-sizing-content resize-y" rows={Math.ceil(line.text.length / 60) + 1} value={line.text} onChange={(e) => props.onEdit(e.target.value)} />
        {changed && (
          <button type="button" className="link min-h-11 text-base" onClick={props.onBack}>
            Put the original back
          </button>
        )}
      </div>
    );
  }
  return (
    <div id={`line-${line.id}`} className={`-mx-3 scroll-mt-16 rounded-lg lg:-mx-4 ${on ? "bg-tint" : "hover:bg-wash"}`}>
      <button type="button" aria-expanded={on} onClick={props.onPick} className="group flex w-full items-start gap-4 rounded-lg px-3 py-2.5 text-left lg:px-4">
        <span className={`min-w-0 flex-1 text-pretty ${SIZES[props.size]}`}>{line.highlight ? <mark className={`hl-${line.highlight} text-ink`}>{line.text}</mark> : line.text}</span>
        <span className="flex-none whitespace-nowrap pt-0.5 text-sm font-medium text-muted group-hover:text-violet group-hover:underline">
          {line.checked ? "Checked" : line.how === "none" && props.flag ? "No source" : "Source"}
        </span>
      </button>
      {line.note && (
        <p className="flex gap-2 px-3 pb-2.5 text-base text-muted lg:px-4">
          <span className="pt-1"><NoteIcon /></span>
          <span className="sr-only">Your note: </span>
          <span className="whitespace-pre-line">{line.note}</span>
        </p>
      )}
      {on && <div className={`px-3 pb-3.5 lg:px-4 ${props.beside ? "pt-3" : "lg:hidden"}`}>{props.children}</div>}
    </div>
  );
}

const COLORS: [Highlight, string][] = [
  ["yellow", "Yellow"],
  ["coral", "Coral"],
  ["green", "Green"],
];

/** What the reader can do with the chosen line. */
function Tools({ line, onMark, onHighlight, onNote }: { line: Line; onMark: () => void; onHighlight: (h: Highlight | undefined) => void; onNote: (note: string) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <button type="button" className="btn btn-main" aria-pressed={!!line.checked} onClick={onMark}>
        <CheckIcon />
        {line.checked ? "Checked. Undo" : "Mark as checked"}
      </button>
      <div role="group" aria-label="Highlight" className="flex items-center gap-2">
        <span className="mr-1 text-base">Highlight</span>
        {COLORS.map(([c, name]) => (
          <button
            key={c}
            type="button"
            aria-label={name}
            title={name}
            aria-pressed={line.highlight === c}
            className={`flex size-11 items-center justify-center rounded-full border-2 ${line.highlight === c ? "border-act" : "border-transparent"}`}
            style={{ background: `var(--hl-${c})` }}
            onClick={() => onHighlight(line.highlight === c ? undefined : c)}
          >
            {line.highlight === c && <CheckIcon />}
          </button>
        ))}
      </div>
      <label className="text-base">
        Your note
        <textarea data-note rows={2} className="field mt-1 field-sizing-content max-h-60 resize-y bg-paper text-base" value={line.note ?? ""} maxLength={4000} onChange={(e) => onNote(e.target.value)} />
      </label>
    </div>
  );
}

function Source({ line, digest, hasSources, onOpen }: { line: Line; digest: Digest; hasSources: boolean; onOpen: () => void }) {
  const opinion = opinionOf(digest, line.sources);
  const url = digest.opinions?.find((o) => o.name === opinion)?.url ?? digest.url;
  const label = line.how === "matched" ? "Closest paragraph we found" : opinion ? `In the ${opinion.replace(/^\w/, (c) => c.toLowerCase())}` : "In the decision";
  return (
    <div className="mb-3">
      {line.sources.length ? (
        <>
          <p className="mb-1.5 text-sm font-semibold text-muted">{label}</p>
          <div className="max-h-[36vh] overflow-auto rounded-md border border-line bg-paper p-4 lg:bg-wash" tabIndex={0} role="group" aria-label={label}>
            {line.sources.map((n) => (
              <p key={n} className="read-big mb-3 text-base leading-relaxed last:mb-0">
                {digest.paras[n] ?? digest.full?.[n - 1]}
              </p>
            ))}
          </div>
          {line.how === "matched" && <p className="mt-2 text-[0.9375rem] text-muted">Lawlite matched this by its words, so read it with care.</p>}
        </>
      ) : (
        <p className="rounded-md border border-dashed border-edge bg-paper p-4 text-base">
          {hasSources
            ? "We could not find a paragraph in the decision that fits this line. Check it on Lawphil before you use it."
            : "This digest has no saved sources. Make it again to see the paragraph behind each line."}
        </p>
      )}
      <div className="mt-1.5 flex flex-wrap gap-x-5">
        <button type="button" className="link min-h-11 text-base font-semibold" onClick={onOpen}>
          See it in the decision
        </button>
        <a className="link inline-flex min-h-11 items-center gap-1.5 text-base" href={url} target="_blank" rel="noopener">
          Open on Lawphil
          <OutIcon />
        </a>
      </div>
    </div>
  );
}
