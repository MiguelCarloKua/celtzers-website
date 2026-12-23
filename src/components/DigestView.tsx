"use client";
import { useRef, useState } from "react";
import CaseTitle from "./CaseTitle";
import { CheckIcon, CopyIcon, DownloadIcon, EditIcon, OutIcon } from "./icons";
import { courtLine } from "@/lib/format";
import { rouge } from "@/lib/sources";
import { type Digest, type Line, PART_NAMES, PART_ORDER, type PartKey } from "@/lib/types";
import { downloadWord } from "@/lib/word";

const SHORT: Record<PartKey, string> = { issue: "Issue", ruling: "Ruling", reasons: "Reasons", facts: "Facts", history: "Courts" };

export default function DigestView({ digest, onChange }: { digest: Digest; onChange: (d: Digest) => boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState("");
  const [scores, setScores] = useState<[string, { one: number; l: number }][] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const parts = PART_ORDER.filter((k) => digest.parts[k].length);
  const all = parts.flatMap((k) => digest.parts[k]);
  const checked = all.filter((l) => l.checked).length;
  const line = all.find((l) => l.id === picked);
  const hasSources = all.some((l) => l.sources.length);

  const say = (text: string) => {
    clearTimeout(timer.current);
    setNote(text);
    timer.current = setTimeout(() => setNote(""), 4000);
  };
  const change = (id: string, patch: (l: Line) => Line) => {
    const next = { ...digest, parts: { ...digest.parts } };
    for (const k of PART_ORDER) next.parts[k] = digest.parts[k].map((l) => (l.id === id ? patch(l) : l));
    if (!onChange(next)) say("Your browser would not save that. Download the Word file to keep it.");
  };
  const mark = (id: string) => change(id, (l) => ({ ...l, checked: !l.checked }));
  const copy = async (key: PartKey) => {
    try {
      await navigator.clipboard.writeText(digest.parts[key].map((l) => l.text).join("\n"));
      say(`${PART_NAMES[key]} copied.`);
    } catch {
      say("Your browser blocked copying. Select the text and copy it instead.");
    }
  };
  const word = async () => {
    try {
      await downloadWord(digest);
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

  const source = (l: Line) => <Source line={l} digest={digest} hasSources={hasSources} onMark={() => mark(l.id)} />;

  return (
    <>
      <div className="bg-band text-white">
        <div className="wrap pb-7 pt-4 lg:pb-10 lg:pt-11">
          <p className="font-medium text-soft">{digest.meta.number}</p>
          <h1 className="mb-4 mt-2 max-w-[22em] font-serif text-[29px] leading-[1.2] tracking-[-.01em] lg:mb-6 lg:text-[50px] lg:leading-[1.16]">
            <CaseTitle meta={digest.meta} soft="text-soft" />
          </h1>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <p className="text-pale">
              {[digest.meta.court, digest.meta.division].filter(Boolean).join(", ")}
              <br />
              {digest.meta.date && `${digest.meta.date}. `}
              {courtLine({ ...digest.meta, court: "", division: "" })} Case read {digest.direction === "forward" ? "top to bottom" : "bottom to top"}.
            </p>
            <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto">
              <button type="button" className="btn btn-ghost px-3" aria-pressed={editing} onClick={() => setEditing(!editing)}>
                <EditIcon />
                {editing ? "Finish editing" : "Edit"}
              </button>
              <button type="button" className="btn btn-light px-3" onClick={word}>
                <DownloadIcon />
                Word file
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap grid items-start pb-12 lg:grid-cols-[1fr_300px] lg:gap-10 lg:pb-18 lg:pt-11 xl:grid-cols-[150px_1fr_336px] xl:gap-14">
        <nav
          aria-label="Sections"
          className="sticky top-0 z-10 -mx-5 flex justify-between border-b border-line bg-white px-5 py-1 lg:hidden xl:static xl:sticky xl:top-6 xl:mx-0 xl:block xl:border-0 xl:p-0"
        >
          {parts.map((k) => (
            <a key={k} href={`#${k}`} className="flex min-h-11 items-center font-medium text-muted hover:text-band hover:underline">
              <span className="xl:hidden">{SHORT[k]}</span>
              <span className="hidden xl:inline">{k === "history" ? "Lower courts" : PART_NAMES[k]}</span>
            </a>
          ))}
        </nav>

        <main className="flex min-w-0 flex-col gap-7 pt-5 lg:gap-9 lg:pt-0">
          {editing ? (
            <p className="rounded-lg bg-tint px-4.5 py-3.5">You are editing. Your changes are saved as you type, and go into the copied text and the Word file.</p>
          ) : (
            <p className="text-base text-muted lg:hidden">
              Tap a line to see the paragraph it came from. You have checked {checked} of {all.length}.
            </p>
          )}
          {parts.map((k) => (
            <section key={k} id={k} aria-labelledby={`${k}-name`}>
              <div className="mb-1.5 flex items-center justify-between gap-4 border-t border-line pt-2.5">
                <h2 id={`${k}-name`} className="text-lg font-bold text-violet lg:text-[19px]">
                  {PART_NAMES[k]}
                </h2>
                <button type="button" className="btn btn-quiet -mr-2.5 px-2.5 text-[15px]" aria-label={`Copy ${PART_NAMES[k]}`} onClick={() => copy(k)}>
                  <CopyIcon />
                  Copy
                </button>
              </div>
              {byDate(digest.parts[k]).map(([date, lines], g) => (
                <div key={g} className={k === "history" ? "grid gap-x-6 py-1.5 lg:grid-cols-[128px_1fr]" : ""}>
                  {k === "history" && <h3 className="pt-2.5 font-serif text-lg text-band">{date}</h3>}
                  <div>
                    {lines.map((l) => (
                      <Row
                        key={l.id}
                        line={l}
                        size={k === "ruling" ? "big" : k === "issue" && l === digest.parts.issue[0] ? "mid" : "base"}
                        on={picked === l.id}
                        editing={editing}
                        flag={hasSources}
                        onPick={() => setPicked(picked === l.id ? null : l.id)}
                        onEdit={(text) => change(l.id, (x) => ({ ...x, text, original: x.original ?? x.text, checked: false }))}
                      >
                        {source(l)}
                      </Row>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))}
          {hasSources && (
            <section aria-labelledby="scores-name" className="border-t border-line pt-5">
              <h2 id="scores-name" className="text-[19px] font-bold text-violet">
                Similarity scores
              </h2>
              <p className="mb-4 mt-2 max-w-[62ch]">
                These count the words a section shares with the paragraphs it came from. A digest is much shorter than its source, so low numbers are normal. They do not
                tell you that the digest is legally right.
              </p>
              {scores ? (
                <table className="w-full max-w-[34rem] text-left">
                  <thead className="text-[15px] text-muted">
                    <tr>
                      <th className="py-2 font-medium">Section</th>
                      <th className="py-2 text-right font-medium">Shared words (ROUGE-1)</th>
                      <th className="py-2 pl-4 text-right font-medium">In the same order (ROUGE-L)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scores.map(([name, s]) => (
                      <tr key={name} className="border-t border-line tabular-nums">
                        <th className="py-2.5 font-medium">{name}</th>
                        <td className="py-2.5 text-right">{s.one.toFixed(2)}</td>
                        <td className="py-2.5 text-right">{s.l.toFixed(2)}</td>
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

        <aside aria-label="Source" className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] overflow-auto rounded-[10px] border border-line bg-white p-5.5 lg:block">
          <h2 className="text-[19px] font-bold">Check the source</h2>
          {line ? (
            <>
              <p className="mt-4 text-sm font-semibold text-muted">In the digest</p>
              <p className="mt-1 text-base">{line.text}</p>
              <div className="mt-4.5">{source(line)}</div>
            </>
          ) : (
            <p className="mt-3 text-base text-muted">Choose any line to see the paragraph it came from.</p>
          )}
          <div className="mt-4.5 border-t border-line pt-4">
            <p className="text-[15px]">
              You have checked {checked} of {all.length} lines.
            </p>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#e4dff2]">
              <div className="h-full bg-violet" style={{ width: `${(checked / all.length) * 100}%` }} />
            </div>
          </div>
        </aside>
      </div>
      <div role="status" aria-live="polite">
        {note && <p className="fixed inset-x-5 bottom-5 z-20 mx-auto w-fit rounded-lg bg-ink px-5.5 py-3.5 text-base text-white">{note}</p>}
      </div>
    </>
  );
}

/** Keeps neighbours with the same date together. */
function byDate(lines: Line[]): [string, Line[]][] {
  const out: [string, Line[]][] = [];
  for (const l of lines) {
    const last = out.at(-1);
    if (last && last[0] === (l.date ?? "")) last[1].push(l);
    else out.push([l.date ?? "", [l]]);
  }
  return out;
}

const SIZES = { big: "font-serif text-2xl leading-[1.42] lg:text-[31px]", mid: "font-serif text-xl leading-[1.42] lg:text-2xl", base: "lg:text-lg" };

function Row(props: {
  line: Line;
  size: keyof typeof SIZES;
  on: boolean;
  editing: boolean;
  flag: boolean;
  onPick: () => void;
  onEdit: (text: string) => void;
  children: React.ReactNode;
}) {
  const { line, on } = props;
  if (props.editing)
    return (
      <textarea
        aria-label="Edit line"
        className="field my-1.5 field-sizing-content resize-y py-2.5"
        rows={Math.ceil(line.text.length / 60) + 1}
        value={line.text}
        onChange={(e) => props.onEdit(e.target.value)}
      />
    );
  return (
    <div className={`-mx-3 rounded-lg lg:-mx-4 ${on ? "bg-tint" : "hover:bg-[#f7f5fd]"}`}>
      <button type="button" aria-expanded={on} onClick={props.onPick} className="group flex w-full items-start gap-4 rounded-lg px-3 py-2.5 text-left lg:px-4">
        <span className={`min-w-0 flex-1 text-pretty ${SIZES[props.size]}`}>{line.text}</span>
        <span className="flex-none whitespace-nowrap pt-0.5 text-sm font-medium text-muted group-hover:text-violet group-hover:underline">
          {line.checked ? "Checked" : line.how === "none" && props.flag ? "No source" : "Source"}
        </span>
      </button>
      {on && <div className="px-3 pb-3.5 lg:hidden">{props.children}</div>}
    </div>
  );
}

function Source({ line, digest, hasSources, onMark }: { line: Line; digest: Digest; hasSources: boolean; onMark: () => void }) {
  const label = line.how === "matched" ? "Closest paragraph we found" : "In the decision";
  return (
    <>
      {line.sources.length ? (
        <>
          <p className="mb-1.5 text-sm font-semibold text-muted">{label}</p>
          <div className="max-h-[42vh] overflow-auto rounded-md border border-line bg-white p-4 lg:bg-[#fbfaff]" tabIndex={0} role="group" aria-label={label}>
            {line.sources.map((n) => (
              <p key={n} className="mb-3 font-serif text-base leading-relaxed last:mb-0">
                {digest.paras[n]}
              </p>
            ))}
          </div>
          {line.how === "matched" && <p className="mt-2 text-[15px] text-muted">Lawlite matched this by its words, so read it with care.</p>}
        </>
      ) : (
        <p className="rounded-md border border-dashed border-edge bg-white p-4 text-base">
          {hasSources
            ? "We could not find a paragraph in the decision that fits this line. Check it on Lawphil before you use it."
            : "This digest has no saved sources. Make it again to see the paragraph behind each line."}
        </p>
      )}
      <div className="mt-3.5 flex flex-col gap-1.5">
        <button type="button" className="btn btn-main" aria-pressed={!!line.checked} onClick={onMark}>
          <CheckIcon />
          {line.checked ? "Checked. Undo" : "Mark as checked"}
        </button>
        <a className="btn btn-quiet bg-transparent" href={digest.url} target="_blank" rel="noopener">
          Open on Lawphil
          <OutIcon />
        </a>
      </div>
    </>
  );
}
