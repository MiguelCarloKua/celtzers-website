"use client";
import Link from "next/link";
import { useState } from "react";
import { OpenBook } from "./art/Scenes";
import CaseTitle from "./CaseTitle";
import { DownloadIcon } from "./icons";
import { caseName } from "@/lib/format";
import { putBack, removeDigest, useDigests } from "@/lib/store";
import type { Digest } from "@/lib/types";
import { downloadWord } from "@/lib/word";

export default function Library() {
  const digests = useDigests();
  const [find, setFind] = useState("");
  const [gone, setGone] = useState<{ digest: Digest; at: number } | null>(null);
  const q = find.trim().toLowerCase();
  const rows = (digests ?? []).filter((d) => `${d.meta.number} ${caseName(d.meta)}`.toLowerCase().includes(q));

  return (
    <main className="wrap pb-16 pt-9 lg:pb-22 lg:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <h1 className="font-serif text-4xl leading-[1.15] lg:text-5xl">Your digests</h1>
          <p className="mt-2.5 text-muted">Saved in this browser. They open right away, with your edits.</p>
        </div>
        <div className="w-full sm:w-[400px]">
          <label htmlFor="find" className="mb-2 block font-semibold">
            Find a case
          </label>
          <input id="find" type="search" className="field h-[50px]" placeholder="Name or G.R. number" value={find} onChange={(e) => setFind(e.target.value)} />
        </div>
      </div>
      <div className="mt-9 border-b border-line">
        {rows.map((d) => (
          <article key={d.id} className="grid items-start gap-x-10 gap-y-4 border-t border-line py-6.5 lg:grid-cols-[190px_1fr_auto]">
            <div className="text-base text-muted">
              <p className="font-semibold text-ink">{d.meta.number}</p>
              <p>{d.meta.date}</p>
              <p>{d.meta.division}</p>
              <p>Read {d.direction === "forward" ? "top to bottom" : "bottom to top"}</p>
            </div>
            <div>
              <h2 className="font-serif text-[25px] leading-[1.32]">
                <CaseTitle meta={d.meta} />
              </h2>
              <p className="mt-3 max-w-[66ch]">
                <strong>Ruling:</strong> {d.parts.ruling[0]?.text}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link href={`/digest/${d.id}`} className="btn btn-main" aria-label={`Open ${d.meta.number}`}>
                Open
              </Link>
              <button type="button" className="btn" aria-label={`Download Word file for ${d.meta.number}`} onClick={() => downloadWord(d)}>
                <DownloadIcon />
                Word
              </button>
              <button
                type="button"
                className="btn btn-quiet"
                aria-label={`Remove ${d.meta.number}`}
                onClick={() => {
                  setGone({ digest: d, at: digests!.indexOf(d) });
                  removeDigest(d.id);
                }}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
        {digests && !rows.length && (
          <p className="border-t border-line py-8.5">
            {digests.length ? (
              "No saved digest matches that. Try the G.R. number."
            ) : (
              <span className="flex flex-col items-center gap-6 py-4 text-center">
                <OpenBook />
                <span className="font-serif text-[25px]">No saved digests yet</span>
                <Link href="/" className="btn btn-main">Make one from a Lawphil link</Link>
              </span>
            )}
          </p>
        )}
      </div>
      <div role="status" className="flex min-h-14 items-center gap-3.5 pt-3">
        {gone && (
          <>
            <p>{gone.digest.meta.number} was removed.</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                putBack(gone.digest, gone.at);
                setGone(null);
              }}
            >
              Put it back
            </button>
          </>
        )}
      </div>
    </main>
  );
}
