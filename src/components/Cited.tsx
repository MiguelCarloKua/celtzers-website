"use client";
import Link from "next/link";
import { useState } from "react";
import { GetDecision } from "./Decision";
import { OutIcon } from "./icons";
import { numberKeys } from "@/lib/cites";
import { useDigests } from "@/lib/store";
import type { Cite, Digest } from "@/lib/types";

const FEW = 6;

export default function Cited({ digest, onLoad, onGo }: { digest: Digest; onLoad: (full: string[], cites: Cite[]) => boolean; onGo: (paragraph: number) => void }) {
  const digests = useDigests() ?? [];
  const [all, setAll] = useState<Record<string, boolean>>({});
  const mine = (c: Cite) => {
    const keys = c.kind === "case" ? numberKeys(c.number?.startsWith("G.R.") ? c.number : "") : [];
    return keys.length ? digests.find((d) => d.id !== digest.id && numberKeys(d.meta.number).some((k) => keys.includes(k))) : undefined;
  };
  const list = (kind: Cite["kind"], name: string) => {
    const rows = (digest.cites ?? []).filter((c) => c.kind === kind);
    if (!rows.length) return null;
    return (
      <div className="min-w-0">
        <h3 className="mb-1 font-semibold">{name}</h3>
        <ul>
          {rows.slice(0, all[kind] ? undefined : FEW).map((c) => {
            const have = mine(c);
            return (
              <li key={`${c.name}${c.number}`} className="border-t border-line py-2.5">
                <p className={kind === "case" ? "font-serif text-lg leading-snug" : ""}>{c.name}</p>
                <p className="flex flex-wrap items-center gap-x-3 text-[0.9375rem] text-muted">
                  {[c.number, c.date].filter(Boolean).join(", ")}
                  {digest.full && c.at.length ? (
                    <button type="button" className="link min-h-8" onClick={() => onGo(c.at[0])}>
                      {c.at.length === 1 ? `Paragraph ${c.at[0]}` : `Paragraph ${c.at[0]}, and ${c.at.length - 1} more`}
                    </button>
                  ) : (
                    !c.at.length && <span>In a footnote</span>
                  )}
                  {have && (
                    <Link href={`/digest/${have.id}`} className="link inline-flex min-h-8 items-center font-semibold">
                      Your digest of it
                    </Link>
                  )}
                  {c.url && (
                    <a href={c.url} target="_blank" rel="noopener" className="link inline-flex min-h-8 items-center gap-1.5">
                      On Lawphil
                      <OutIcon />
                    </a>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
        {rows.length > FEW && (
          <button type="button" className="link min-h-11 font-semibold" onClick={() => setAll({ ...all, [kind]: !all[kind] })}>
            {all[kind] ? "Show fewer" : `Show all ${rows.length}`}
          </button>
        )}
      </div>
    );
  };

  return (
    <section id="cites" aria-labelledby="cites-name" className="border-t border-line pt-5">
      <h2 id="cites-name" className="head2">
        Cases and laws cited
      </h2>
      <p className="mb-4 mt-2 max-w-[62ch]">Found in the decision and its footnotes by the way they are written, so a few may be missing. A link shows up when you have a digest of the case, or when the decision itself links to it.</p>
      {!digest.cites ? <div className="-m-5"><GetDecision digest={digest} onLoad={onLoad} /></div> : digest.cites.length ? <div className="grid gap-x-10 gap-y-6 xl:grid-cols-2">{list("case", "Cases")}{list("law", "Laws and rules")}</div> : <p className="text-muted">None were found.</p>}
    </section>
  );
}
