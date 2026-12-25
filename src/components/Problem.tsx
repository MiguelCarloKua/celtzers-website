"use client";
import Link from "next/link";
import { useState } from "react";
import { LostPage } from "./art/Scenes";
import { AlertIcon, OutIcon } from "./icons";
import { lawphilUrl } from "@/lib/link";
import { howLong } from "@/lib/run";
import type { ProblemKind } from "@/lib/types";

const LOOK = ["Open the case on Lawphil and copy the address from the top of the browser.", "Check that the address ends with .html.", "Paste it into the link box and try again."];
const TEXT: Record<ProblemKind, { head: string; body: string; tips: string[] }> = {
  link: {
    head: "There is no decision at this link",
    body: "We could not find a court decision on that page. Your link is still below, so you can fix it.",
    tips: LOOK,
  },
  down: {
    head: "Lawphil is not answering",
    body: "We could not open the page. The link may be fine. Nothing you had saved is lost.",
    tips: ["Open the link in a new tab to see if Lawphil loads for you.", "If it does not load, wait and try again later.", "You can still read the digests you already saved."],
  },
  half: {
    head: "The writing stopped partway",
    body: "We could not finish the digest. No half-written digest was saved.",
    tips: ["Try again. The link is still here.", "If it stops again, go back and choose the other reading direction.", "You can still read the digests you already saved."],
  },
  busy: {
    head: "Too many digests are being made right now",
    body: "The AI that writes the digests has reached its limit for the moment. Your link is fine.",
    tips: ["Wait a minute, then try again.", "If it keeps happening, the limit for today may be used up. Try again tomorrow.", "You can still read the digests you already saved."],
  },
  limit: {
    head: "You have used up your digests for now",
    body: "Each visitor can make a set number of digests at a time, because every one of them costs the site money. Your link is fine.",
    tips: ["Wait, then try again. The link is still here.", "You can still read and study the digests you already saved."],
  },
  number: {
    head: "We could not find that case by its number",
    body: "Lawphil has no page for that G.R. number and date where we looked, so we did not guess. The link we tried is below.",
    tips: ["Check the number and the date of the decision.", ...LOOK.slice(0, 1), "Paste it into the link box and try again."],
  },
  key: {
    head: "Google did not accept your Gemini key",
    body: "The digest was not made, and nothing was charged by this site. Your link is fine.",
    tips: ["Check the key in Settings, under Your own AI key.", "Check in Google AI Studio that the key still works.", "Or remove it, and Lawlite will use its own."],
  },
  setup: {
    head: "Lawlite can’t reach its AI",
    body: "This is a problem with how the site is set up, not with your link. Trying again will not help until it is fixed.",
    tips: ["If you run this site, check the Gemini key and model name in its settings.", "If you have your own Gemini key, you can use it instead. Add it in Settings.", "You can still read the digests you already saved."],
  },
};

export default function Problem({ kind, wait, url, onRetry }: { kind: ProblemKind; wait?: number; url: string; onRetry: (url: string) => void }) {
  const [value, setValue] = useState(url);
  const [bad, setBad] = useState(false);
  const { head, body, tips } = TEXT[kind];
  return (
    <main className="wrap grid items-start gap-10 pb-18 pt-9 lg:grid-cols-[1.3fr_1fr] lg:gap-22 lg:pt-18">
      <section>
        <div role="alert">
          <p className="flex items-center gap-2.5 font-bold text-bad">
            <AlertIcon />
            The digest was not made
          </p>
          <h1 className="mb-4 mt-3.5 font-serif text-[2.125rem] leading-[1.2] lg:text-[2.75rem]">{head}</h1>
          <p className="max-w-[54ch] text-lg">{body}</p>
          {kind === "limit" && <p className="mt-3 max-w-[54ch] text-lg font-semibold">You can make one more in {howLong(wait || 600)}.</p>}
        </div>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const good = lawphilUrl(value);
            setBad(!good);
            if (good) onRetry(good);
          }}
        >
          <label htmlFor="again" className="mb-2 mt-7.5 block font-semibold">
            The link you used
          </label>
          <input id="again" type="url" className="field h-[54px]" value={value} aria-invalid={bad} aria-describedby="again-hint" onChange={(e) => { setValue(e.target.value); setBad(false); }} />
          <p id="again-hint" role="status" className="min-h-7 pt-1.5 text-base text-bad">
            {bad && "That is not a Lawphil case page. The link should start with https://lawphil.net/"}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <button className="btn btn-main">Try again</button>
            <a className="btn" href={lawphilUrl(value) ?? "https://lawphil.net"} target="_blank" rel="noopener">
              Look on Lawphil
              <OutIcon />
            </a>
            {(kind === "key" || kind === "setup") && (
              <Link href="/settings#key" className="btn">
                {kind === "key" ? "Go to your key" : "Use your own key"}
              </Link>
            )}
            <Link href="/digests" className="btn btn-quiet">
              Your digests
            </Link>
          </div>
        </form>
      </section>
      <section className="rounded-[10px] bg-tint px-7.5 py-7">
        <LostPage />
        <h2 className="mt-6 text-[1.1875rem] font-bold">What you can do</h2>
        <ol className="mt-3.5 flex list-decimal flex-col gap-3 pl-5.5">
          {tips.map((t) => (
            <li key={t} className="pl-1">
              {t}
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
