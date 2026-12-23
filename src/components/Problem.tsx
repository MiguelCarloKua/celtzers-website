"use client";
import Link from "next/link";
import { useState } from "react";
import { LostPage } from "./art/Scenes";
import { AlertIcon, OutIcon } from "./icons";
import { lawphilUrl } from "@/lib/link";
import type { ProblemKind } from "@/lib/types";

const TEXT: Record<ProblemKind, { head: string; body: string; tips: string[] }> = {
  link: {
    head: "There is no decision at this link",
    body: "We could not find a court decision on that page. Your link is still below, so you can fix it.",
    tips: ["Open the case on Lawphil and copy the address from the top of the browser.", "Check that the address ends with .html.", "Paste it into the link box and try again."],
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
  setup: {
    head: "Lawlite can’t reach its AI",
    body: "This is a problem with how the site is set up, not with your link. Trying again will not help until it is fixed.",
    tips: ["If you run this site, check the Gemini key and model name in its settings.", "You can still read the digests you already saved."],
  },
};

export default function Problem({ kind, url, onRetry }: { kind: ProblemKind; url: string; onRetry: (url: string) => void }) {
  const [value, setValue] = useState(url);
  const [bad, setBad] = useState(false);
  const { head, body, tips } = TEXT[kind];
  return (
    <main className="wrap grid items-start gap-10 pb-18 pt-9 lg:grid-cols-[1.3fr_1fr] lg:gap-22 lg:pt-18">
      <section>
        <div role="alert">
          <p className="flex items-center gap-2.5 font-bold text-[#9b1c31]">
            <AlertIcon />
            The digest was not made
          </p>
          <h1 className="mb-4 mt-3.5 font-serif text-[34px] leading-[1.2] lg:text-[44px]">{head}</h1>
          <p className="max-w-[54ch] text-lg">{body}</p>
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
          <p id="again-hint" role="status" className="min-h-7 pt-1.5 text-base text-[#9b1c31]">
            {bad && "That is not a Lawphil case page. The link should start with https://lawphil.net/"}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <button className="btn btn-main">Try again</button>
            <a className="btn" href={lawphilUrl(value) ?? "https://lawphil.net"} target="_blank" rel="noopener">
              Look on Lawphil
              <OutIcon />
            </a>
            <Link href="/digests" className="btn btn-quiet">
              Your digests
            </Link>
          </div>
        </form>
      </section>
      <section className="rounded-[10px] bg-tint px-7.5 py-7">
        <LostPage />
        <h2 className="mt-6 text-[19px] font-bold">What you can do</h2>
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
