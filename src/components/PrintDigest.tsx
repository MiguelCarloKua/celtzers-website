"use client";
import Link from "next/link";
import { DownloadIcon, PrintIcon } from "./icons";
import { DigestSheet, INCLUDES, OnePageSheet, PageSetup, SIZES } from "./Sheet";
import { Check, Choice } from "./ui";
import { useRouter } from "next/navigation";
import { setSettings, useSettings } from "@/lib/prefs";
import type { Settings } from "@/lib/settings";
import { say } from "@/lib/toast";
import type { Digest } from "@/lib/types";
import { downloadWord } from "@/lib/word";

export function PaperSettings({ one = false }: { one?: boolean }) {
  const s = useSettings();
  return (
    <>
      <Choice name="Paper size" value={s.paper} onChange={(paper) => setSettings({ paper })} options={(Object.keys(SIZES) as Settings["paper"][]).map((k) => [k, SIZES[k].name] as const)} />
      <fieldset>
        <legend className="font-semibold">Include</legend>
        {INCLUDES.filter(([k]) => !one || k !== "cites").map(([k, name]) => (
          <Check key={k} name={name} on={s[k]} onChange={(on) => setSettings({ [k]: on })} />
        ))}
      </fieldset>
      <p className="text-base text-muted">
        {s.student ? "Your name goes at the top." : "You can add your name, class and professor."}{" "}
        <Link href="/settings#paper" className="link">
          Change it in Settings
        </Link>
      </p>
    </>
  );
}

export default function PrintDigest({ digest, one }: { digest: Digest; one: boolean }) {
  const router = useRouter();
  const s = useSettings();
  return (
    <main className="wrap grid items-start gap-x-14 gap-y-8 pb-16 pt-9 lg:grid-cols-[290px_1fr] lg:pt-12 print:block print:max-w-none print:p-0">
      <PageSetup paper={s.paper} numbers={!one} />
      <section className="flex flex-col gap-5 lg:sticky lg:top-6 print:hidden">
        <div>
          <Link href={`/digest/${digest.id}`} className="link inline-flex min-h-11 items-center">
            Back to the digest
          </Link>
          <h1 className="font-serif text-3xl leading-tight">Print or save as PDF</h1>
        </div>
        <Choice
          name="Layout"
          value={one ? "one" : "full"}
          onChange={(v) => router.replace(`/digest/${digest.id}/print${v === "one" ? "?one=1" : ""}`, { scroll: false })}
          options={[
            ["full", "The whole digest"],
            ["one", "One page"],
          ]}
        />
        <PaperSettings one={one} />
        <div className="flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-main" onClick={() => print()}>
            <PrintIcon />
            Print
          </button>
          <button type="button" className="btn" onClick={() => void downloadWord(digest, s).catch(() => say("The Word file could not be made. Try again."))}>
            <DownloadIcon />
            Word file
          </button>
        </div>
        <p className="text-base text-muted">For a PDF, choose Save as PDF where the print window asks for a printer.</p>
      </section>
      <div className="min-w-0">{one ? <OnePageSheet key={JSON.stringify([s, digest.parts])} digest={digest} settings={s} /> : <DigestSheet digest={digest} settings={s} />}</div>
    </main>
  );
}
