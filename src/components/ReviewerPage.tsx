"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CloseIcon, DownIcon, DownloadIcon, PrintIcon, UpIcon } from "./icons";
import { PaperSettings } from "./PrintDigest";
import { PageSetup, ReviewerSheet } from "./Sheet";
import { Check, Text } from "./ui";
import { download, fileName } from "@/lib/files";
import { caseName } from "@/lib/format";
import { useSettings } from "@/lib/prefs";
import { removeReviewer, saveReviewer, useData } from "@/lib/store";
import { say } from "@/lib/toast";
import { type Digest, PART_NAMES, PART_ORDER } from "@/lib/types";
import { wordFile } from "@/lib/word";

export default function ReviewerPage({ id }: { id: string }) {
  const router = useRouter();
  const s = useSettings();
  const { ready, digests, reviewers } = useData();
  const r = reviewers.find((x) => x.id === id);
  if (!ready) return <p className="wrap py-18 text-muted">Opening your reviewer.</p>;
  if (!r)
    return (
      <main className="wrap py-14 lg:py-18">
        <h1 className="font-serif text-4xl leading-tight">This reviewer is not saved here</h1>
        <p className="mb-7 mt-4 max-w-[54ch] text-lg">Reviewers are kept in the browser that made them. It may have been removed, or made on another device.</p>
        <Link href="/reviewer" className="btn btn-main">
          See your reviewers
        </Link>
      </main>
    );

  const cases = r.digests.map((x) => digests.find((d) => d.id === x)).filter((d): d is Digest => !!d);
  const others = digests.filter((d) => !r.digests.includes(d.id));
  const set = (ids: string[]) => saveReviewer({ ...r, digests: ids });
  const shift = (i: number, by: number) => {
    const ids = cases.map((d) => d.id);
    const [one] = ids.splice(i, 1);
    ids.splice(i + by, 0, one);
    set(ids);
  };
  const word = async () => {
    try {
      download(`${fileName(r.name)}.docx`, await wordFile(cases, s, r));
    } catch {
      say("The Word file could not be made. Try again.");
    }
  };
  const left = cases.reduce((n, d) => n + r.parts.reduce((m, k) => m + d.parts[k].filter((l) => !l.checked).length, 0), 0);

  return (
    <main className="wrap grid items-start gap-x-14 gap-y-8 pb-16 pt-9 lg:grid-cols-[320px_1fr] lg:pt-12 print:block print:max-w-none print:p-0">
      <PageSetup paper={s.paper} numbers />
      <section className="flex flex-col gap-6 print:hidden">
        <div>
          <Link href="/reviewer" className="link inline-flex min-h-11 items-center">
            All reviewers
          </Link>
          <h1 className="mb-4 font-serif text-3xl leading-tight">Your reviewer</h1>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" className="btn btn-main" disabled={!cases.length} onClick={() => print()}>
              <PrintIcon />
              Print
            </button>
            <button type="button" className="btn" disabled={!cases.length} onClick={word}>
              <DownloadIcon />
              Word file
            </button>
          </div>
          {left > 0 && <p className="mt-3 text-base text-muted">{left} {left === 1 ? "line in it is" : "lines in it are"} not checked against the decision yet.</p>}
        </div>
        <Text name="Name" value={r.name} max={120} onChange={(name) => saveReviewer({ ...r, name })} />
        <div>
          <h2 className="mb-1 font-semibold">Cases</h2>
          <ol className="border-b border-line">
            {cases.map((d, i) => (
              <li key={d.id} className="flex items-center gap-1 border-t border-line py-1.5">
                <span className="min-w-0 flex-1 text-[0.9375rem] leading-snug">{caseName(d.meta)}</span>
                <button type="button" className="btn btn-quiet px-2" aria-label={`Move ${d.meta.number} up`} disabled={!i} onClick={() => shift(i, -1)}>
                  <UpIcon />
                </button>
                <button type="button" className="btn btn-quiet px-2" aria-label={`Move ${d.meta.number} down`} disabled={i === cases.length - 1} onClick={() => shift(i, 1)}>
                  <DownIcon />
                </button>
                <button type="button" className="btn btn-quiet px-2" aria-label={`Take ${d.meta.number} out`} onClick={() => say(`${d.meta.number} was taken out of this reviewer.`, set(cases.filter((x) => x !== d).map((x) => x.id)))}>
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ol>
          {others.length > 0 && (
            <select aria-label="Add a case" className="field mt-3" value="" onChange={(e) => set([...cases.map((d) => d.id), e.target.value])}>
              <option value="">Add a case</option>
              {others.map((d) => (
                <option key={d.id} value={d.id}>
                  {caseName(d.meta)}
                </option>
              ))}
            </select>
          )}
        </div>
        <fieldset>
          <legend className="font-semibold">Parts</legend>
          {PART_ORDER.map((k) => (
            <Check key={k} name={PART_NAMES[k]} on={r.parts.includes(k)} onChange={(on) => saveReviewer({ ...r, parts: PART_ORDER.filter((p) => (p === k ? on : r.parts.includes(p))) })} />
          ))}
        </fieldset>
        <PaperSettings />
        <button
          type="button"
          className="btn btn-quiet self-start px-0 text-bad"
          onClick={() => {
            say(`${r.name} was removed. Its digests are still here.`, removeReviewer(r.id));
            router.push("/reviewer");
          }}
        >
          Remove this reviewer
        </button>
      </section>
      <div className="min-w-0">
        {cases.length ? <ReviewerSheet name={r.name || "Reviewer"} digests={cases} parts={r.parts} settings={s} /> : <p className="border-y border-line py-10 text-muted">There are no cases in this reviewer. Add one from the list.</p>}
      </div>
    </main>
  );
}
