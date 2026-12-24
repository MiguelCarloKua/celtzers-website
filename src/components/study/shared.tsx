"use client";
import Link from "next/link";
import { useEffect } from "react";
import { today } from "@/lib/files";
import { getData, saveStudy } from "@/lib/store";
import { type Answer, type Card, next } from "@/lib/study";
import type { Digest, Line } from "@/lib/types";

export const ANSWERS: [Answer, string][] = [
  ["missed", "I missed it"],
  ["partly", "Partly"],
  ["knew", "I knew it"],
];

export function record(digest: string, key: Card["key"], answer: Answer) {
  const old = getData().study[digest] ?? {};
  saveStudy(digest, { ...old, [key]: next(old[key], answer, today()) });
}

/** Lines of the digest as an answer, each with the paragraph it came from. */
export function Lines({ digest, lines, big = false }: { digest: Digest; lines: Line[]; big?: boolean }) {
  return lines.map((l) => (
    <div key={l.id} className="mt-3 first:mt-0">
      <p className={big ? "read-big text-xl leading-snug lg:text-2xl lg:leading-snug" : "read-text text-lg"}>{l.text}</p>
      {l.sources.length ? (
        <details>
          <summary className="flex min-h-11 flex-wrap items-center gap-x-3 text-[0.9375rem]">
            <span className="link">See the paragraph</span>
            {!l.checked && <span className="text-muted">Not checked by you yet</span>}
          </summary>
          <div className="mb-2 max-h-72 overflow-auto rounded-md border border-line bg-paper p-4">
            {l.sources.map((n) => (
              <p key={n} className="read-big mb-3 text-base leading-relaxed last:mb-0">
                {digest.paras[n]}
              </p>
            ))}
          </div>
        </details>
      ) : (
        <p className="py-1.5 text-[0.9375rem] text-bad">No paragraph in the decision was found for this line.</p>
      )}
    </div>
  ));
}

/** The frame around one sitting: how far along it is, and the way out. */
export function Frame({ title, at, of, back, children }: { title: string; at: number; of: number; back: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[860px] px-5 pb-16 pt-6 lg:pt-10">
      <div className="mb-5 flex items-center justify-between gap-5">
        <h1 className="font-semibold">
          {title}
          <span className="font-normal text-muted" role="status">
            , {Math.min(at + 1, of)} of {of}
          </span>
        </h1>
        <Link href={back} className="btn btn-quiet px-3">
          Stop
        </Link>
      </div>
      <div className="mb-7 h-1.5 overflow-hidden rounded-full bg-track">
        <div className="h-full bg-act transition-[width] duration-300" style={{ width: `${(at / of) * 100}%` }} />
      </div>
      {children}
    </main>
  );
}

/** Number keys and space, unless the reader is typing or turned shortcuts off. */
export function useKeys(on: boolean, act: (key: string) => boolean | void) {
  useEffect(() => {
    if (!on) return;
    const keys = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select, a, summary, dialog")) return;
      if ((e.target as HTMLElement).closest("button") && (e.key === " " || e.key === "Enter")) return;
      if (act(e.key)) e.preventDefault();
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  });
}
