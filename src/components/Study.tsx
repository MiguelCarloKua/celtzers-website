"use client";
import Link from "next/link";
import { CardTable, OpenBook } from "./art/Scenes";
import Cards from "./study/Cards";
import Quiz from "./study/Quiz";
import Recite from "./study/Recite";
import { today } from "@/lib/files";
import { useData } from "@/lib/store";
import { cardsOf, DAYS, progress } from "@/lib/study";
import type { Digest } from "@/lib/types";

export type Mode = "cards" | "quiz" | "recite";
export const WRONG = "A digest can be wrong. If an answer looks off, open the paragraph it came from.";
const dayName = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" });

export default function Study({ subject, mode, all, only }: { subject: string; mode?: Mode; all: boolean; only?: string }) {
  const { ready, digests, folders, study } = useData();
  if (!ready) return <p className="wrap py-18 text-muted">Opening your digests.</p>;
  const folder = folders.find((f) => f.id === subject);
  const here = folder ? digests.filter((d) => d.folder === folder.id) : digests;
  const link = (id: string, to?: Mode, extra = "") => `/study?${new URLSearchParams({ ...(id && { subject: id }), ...(to && { do: to }) })}${extra}`;
  const back = link(folder?.id ?? "");
  const key = `${subject}${mode}${all}${only}`;

  if (!digests.length)
    return (
      <main className="wrap grid items-center gap-12 py-12 lg:grid-cols-[1.2fr_1fr] lg:py-18">
        <div>
          <h1 className="font-serif text-4xl leading-[1.15] lg:text-5xl">Study</h1>
          <p className="mb-7 mt-4 max-w-[50ch] text-lg">Cards, quizzes and recitation practice are made from the digests you save. You have none yet.</p>
          <Link href="/" className="btn btn-main">
            Make your first digest
          </Link>
        </div>
        <div className="mx-auto">
          <OpenBook />
        </div>
      </main>
    );
  if (mode === "cards") return <Cards key={key} digests={here} back={back} all={all} again={link(folder?.id ?? "", "cards", "&all=1")} />;
  if (mode === "quiz") return <Quiz key={key} digests={here} back={back} />;
  if (mode === "recite") return <Recite key={key} digests={here} back={back} only={only} />;

  const day = today();
  const rows: [string, string, Digest[]][] = [["", "All digests", digests], ...folders.map((f): [string, string, Digest[]] => [f.id, f.name, digests.filter((d) => d.folder === f.id)])];
  const now = progress(here.flatMap(cardsOf), study, day);

  return (
    <main className="wrap pb-16 pt-9 lg:pb-22 lg:pt-14">
      <div className="grid items-center gap-x-16 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 className="font-serif text-4xl leading-[1.15] lg:text-5xl">Study {folder ? folder.name : "your cases"}</h1>
          <p className="mt-3 max-w-[52ch] text-lg">
            {!now.all ? "There are no digests in this subject yet." : now.due ? `${now.due} of ${now.all} cards are ready to go over.` : `You are done for now. The next cards come back on ${now.next ? dayName(now.next) : "another day"}.`}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={link(folder?.id ?? "", "cards")} className="btn btn-main min-h-[54px] px-6 text-lg" aria-disabled={!now.all}>
              Go over cards
            </Link>
            <Link href={link(folder?.id ?? "", "quiz")} className="btn min-h-[54px] px-6 text-lg">
              Take a quiz
            </Link>
            <Link href={link(folder?.id ?? "", "recite")} className="btn min-h-[54px] px-6 text-lg">
              Practice recitation
            </Link>
          </div>
          <p className="mt-5 max-w-[52ch] text-base text-muted">{WRONG}</p>
        </div>
        <CardTable className="mx-auto w-full max-w-md" />
      </div>

      <section className="mt-11" aria-labelledby="by-subject">
        <h2 id="by-subject" className="head2">
          By subject
        </h2>
        <ul className="mt-3 border-b border-line">
          {rows.map(([id, name, list]) => {
            const p = progress(list.flatMap(cardsOf), study, day);
            const part = (n: number) => `${p.all ? (n / p.all) * 100 : 0}%`;
            const learning = p.all - p.fresh - p.known;
            return (
              <li key={id} className="border-t border-line">
                <Link href={link(id)} scroll aria-current={id === subject ? "true" : undefined} className="-mx-3 grid items-center gap-x-8 gap-y-2 rounded-lg px-3 py-4 hover:bg-wash md:grid-cols-[1fr_1.2fr_9rem]">
                  <span className={`font-serif text-xl ${id === subject ? "underline decoration-[#ef7d63] decoration-2 underline-offset-[6px]" : ""}`}>{name}</span>
                  <span>
                    <span aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-track">
                      <span className="bg-act" style={{ width: part(p.known) }} />
                      <span className="bg-[#ef7d63]" style={{ width: part(learning) }} />
                    </span>
                    <span className="mt-1.5 block text-[0.9375rem] text-muted">{p.all ? `${p.known} known well, ${learning} on the way, ${p.fresh} not seen` : "No digests in it yet"}</span>
                  </span>
                  <span className="md:text-right">{p.due ? `${p.due} to go over` : p.all ? "Done for now" : ""}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <details className="mt-8 max-w-[62ch]">
        <summary className="link inline-flex min-h-11 items-center font-semibold">When does a card come back?</summary>
        <p className="mt-2">
          A card you knew waits longer each time: {DAYS.slice(1).join(", ")} days. One you partly knew comes back tomorrow. One you missed starts over, and comes back later in the same sitting. After four times in a row it counts as known well. In a quiz, a wrong answer brings its card back today, and a right one changes nothing, because picking from a list is easier than remembering.
        </p>
        <p className="mt-3">
          You can change how many cards you get and their order in{" "}
          <Link href="/settings#study" className="link">
            Settings
          </Link>
          .
        </p>
      </details>
    </main>
  );
}
