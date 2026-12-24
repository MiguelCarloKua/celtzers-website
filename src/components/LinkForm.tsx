"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import LeftNote from "./LeftNote";
import { fromCitation, lawphilUrl } from "@/lib/link";
import { useSettings } from "@/lib/prefs";
import { EXTRA_NOTES } from "@/lib/settings";
import { EXTRAS, PART_NAMES, type Direction, type ExtraKey, type Length } from "@/lib/types";

export default function LinkForm() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const [mine, setMine] = useState<{ direction?: Direction; length?: Length; extras?: ExtraKey[] }>({});
  const s = useSettings();
  const { direction, length, extras } = { direction: s.direction, length: s.length, extras: s.extras, ...mine };

  const link = lawphilUrl(text);
  const cited = link ? null : fromCitation(text);
  const good = link ?? cited?.url;
  const bad = tried && !good;
  const hint = bad
    ? /\bG\.?\s?R\b/i.test(text)
      ? "Add the date of the decision too, such as G.R. No. 188372, November 25, 2015."
      : text.trim()
        ? "That is not a Lawphil case page. The link should start with https://lawphil.net/"
        : "Paste a link first. It should start with https://lawphil.net/"
    : link
      ? "That looks like a Lawphil page."
      : cited
        ? `We will look for G.R. No. ${cited.number} where Lawphil files that month, and check that the number is right.`
        : "Copy its address from lawphil.net, or type its G.R. number and date.";
  const chosen = extras.length;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!good) return input.current?.focus();
        router.push(`/new?${new URLSearchParams({ url: good, read: direction, length, with: extras.join(","), ...(cited && { number: cited.number }) })}`);
      }}
    >
      <label htmlFor="link" className="mb-2 block font-semibold">
        Lawphil link
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          ref={input}
          id="link"
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://lawphil.net/judjuris/…"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setTried(false);
          }}
          aria-invalid={bad}
          aria-describedby="link-hint"
          className="h-[58px] w-full min-w-0 rounded-md bg-paper px-4.5 text-lg text-ink sm:flex-1"
        />
        <button className="btn btn-light min-h-[58px] px-7 text-lg">Make the digest</button>
      </div>
      <p id="link-hint" role="status" className="mt-2.5 min-h-[26px] text-base text-pale">
        {hint}
      </p>
      <fieldset className="mt-3 flex flex-wrap items-center gap-x-7">
        <legend className="font-semibold leading-11 sm:float-left sm:mr-7">Read the case</legend>
        {(
          [
            ["forward", "Top to bottom"],
            ["backward", "Bottom to top"],
          ] as const
        ).map(([value, name]) => (
          <label key={value} className="flex min-h-11 items-center gap-2.5">
            <input type="radio" name="read" checked={direction === value} onChange={() => setMine({ ...mine, direction: value })} className="accent-[#8f7ae0]" />
            {name}
          </label>
        ))}
      </fieldset>
      <details className="group/more">
        <summary className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
          {length === "short" ? "Short" : "Full"} digest{chosen ? `, with ${chosen} more ${chosen === 1 ? "part" : "parts"}` : ""}. Change this
        </summary>
        <div className="grid gap-x-9 gap-y-3 pb-2 pt-1 sm:grid-cols-[auto_1fr]">
          <fieldset>
            <legend className="font-semibold">Length</legend>
            {(["full", "short"] as const).map((v) => (
              <label key={v} className="flex min-h-11 items-center gap-2.5">
                <input type="radio" name="length" checked={length === v} onChange={() => setMine({ ...mine, length: v })} className="accent-[#8f7ae0]" />
                {v === "full" ? "Full" : "Short"}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend className="font-semibold">Also write</legend>
            {EXTRAS.map((k) => (
              <label key={k} className="flex min-h-11 items-center gap-2.5" title={EXTRA_NOTES[k]}>
                <input
                  type="checkbox"
                  checked={extras.includes(k)}
                  onChange={(e) => setMine({ ...mine, extras: EXTRAS.filter((x) => (x === k ? e.target.checked : extras.includes(x))) })}
                  className="accent-[#8f7ae0]"
                />
                {PART_NAMES[k]}
              </label>
            ))}
          </fieldset>
        </div>
      </details>
      <div className="mt-1 text-base text-pale">
        <LeftNote />
        <Link href="/several" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-3">
          Make several at once
        </Link>
      </div>
    </form>
  );
}
