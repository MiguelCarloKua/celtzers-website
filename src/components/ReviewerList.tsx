"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Binder } from "./art/Scenes";
import { Text } from "./ui";
import { caseName } from "@/lib/format";
import { addReviewer, removeReviewer, useData } from "@/lib/store";
import { say } from "@/lib/toast";
import type { Digest } from "@/lib/types";

export default function ReviewerList() {
  const router = useRouter();
  const { ready, digests, folders, reviewers } = useData();
  const [name, setName] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const groups: [string, Digest[]][] = [
    ...folders.map((f): [string, Digest[]] => [f.name, digests.filter((d) => d.folder === f.id).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))]),
    [folders.length ? "No subject" : "Your digests", digests.filter((d) => !folders.some((f) => f.id === d.folder))] as [string, Digest[]],
  ].filter(([, list]) => list.length) as [string, Digest[]][];
  const picked = chosen.filter((id) => digests.some((d) => d.id === id));

  return (
    <main className="wrap pb-16 pt-9 lg:pb-22 lg:pt-14">
      <div className="grid items-center gap-x-16 gap-y-6 lg:grid-cols-[1fr_300px]">
        <div>
          <h1 className="font-serif text-4xl leading-[1.15] lg:text-5xl">Reviewer</h1>
          <p className="mt-3 max-w-[56ch] text-lg">Put several digests in one document, with a list of cases in front, to print or open in Word. A digest can be wrong, so check its lines before you study from it.</p>
        </div>
        <Binder className="mx-auto w-full max-w-72" />
      </div>
      {ready && !digests.length ? (
        <div className="mt-8 border-t border-line pt-6">
          <p className="mb-5 max-w-[56ch]">You need at least one saved digest to make a reviewer.</p>
          <Link href="/" className="btn btn-main">
            Make a digest
          </Link>
        </div>
      ) : (
        <div className="mt-9 grid items-start gap-x-20 gap-y-12 lg:grid-cols-[1.4fr_1fr]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!picked.length) return say("Tick at least one digest first.");
              const only = groups.find(([, list]) => list.length === picked.length && list.every((d) => picked.includes(d.id)));
              router.push(`/reviewer/${addReviewer({ name: name.trim() || (only && folders.length ? only[0] : "My reviewer"), digests: picked, parts: ["issue", "ruling", "doctrine", "reasons", "facts"] })}`);
            }}
          >
            <h2 className="head2 mb-4">Make a new one</h2>
            <Text name="Name" value={name} onChange={setName} placeholder="Civil Law midterms" max={120} />
            {groups.map(([title, list]) => {
              const all = list.every((d) => chosen.includes(d.id));
              const ids = list.map((d) => d.id);
              return (
                <fieldset key={title} className="mt-6">
                  <legend className="float-left font-semibold leading-11">{title}</legend>
                  <button type="button" className="link float-right min-h-11" onClick={() => setChosen(all ? chosen.filter((id) => !ids.includes(id)) : [...chosen.filter((id) => !ids.includes(id)), ...ids])}>
                    {all ? "Choose none" : "Choose all"}
                  </button>
                  <div className="clear-both border-t border-line">
                    {list.map((d) => (
                      <label key={d.id} className="flex cursor-pointer items-start gap-3 border-b border-line py-3">
                        <input type="checkbox" className="mt-1" checked={chosen.includes(d.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, d.id] : chosen.filter((x) => x !== d.id))} />
                        <span>
                          <span className="block font-serif text-lg leading-snug">{caseName(d.meta)}</span>
                          <span className="text-[0.9375rem] text-muted">{d.meta.number}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
            <button className="btn btn-main mt-6">{picked.length ? `Make it with ${picked.length} ${picked.length === 1 ? "case" : "cases"}` : "Make the reviewer"}</button>
          </form>
          <section aria-labelledby="mine">
            <h2 id="mine" className="head2">
              Your reviewers
            </h2>
            {reviewers.length ? (
              <ul className="mt-3 border-b border-line">
                {reviewers.map((r) => {
                  const n = r.digests.filter((id) => digests.some((d) => d.id === id)).length;
                  return (
                    <li key={r.id} className="flex items-center justify-between gap-4 border-t border-line py-4">
                      <div className="min-w-0">
                        <Link href={`/reviewer/${r.id}`} className="font-serif text-xl leading-snug hover:underline hover:underline-offset-4">
                          {r.name}
                        </Link>
                        <p className="text-[0.9375rem] text-muted">
                          {n} {n === 1 ? "case" : "cases"}
                        </p>
                      </div>
                      <button type="button" className="btn btn-quiet px-3" aria-label={`Remove ${r.name}`} onClick={() => say(`${r.name} was removed. Its digests are still here.`, removeReviewer(r.id))}>
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-muted">{ready ? "None yet. The ones you make are saved here, and follow the changes you make in your digests." : "\u00a0"}</p>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
