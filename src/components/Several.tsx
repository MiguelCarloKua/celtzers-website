"use client";
import Link from "next/link";
import { useState } from "react";
import { Cart } from "./art/Scenes";
import { CheckIcon } from "./icons";
import LeftNote from "./LeftNote";
import { lawphilUrl } from "@/lib/link";
import { useSettings } from "@/lib/prefs";
import { addToQueue, clearDone, MOST, pauseQueue, removeItem, retryItem, startQueue, useQueue } from "@/lib/queue";
import { PART_NAMES, type StepKey } from "@/lib/types";

const DOING: Record<StepKey, string> = {
  open: "Opening it on Lawphil",
  sort: "Finding its sections",
  facts: "Writing the facts",
  issue: "Writing the issue",
  ruling: "Writing the ruling",
  doctrine: "Writing the doctrine",
  arguments: "Writing each side’s arguments",
  opinions: "Reading the separate opinions",
};

export default function Several() {
  const { items, running, stopping, why, step } = useQueue();
  const s = useSettings();
  const [text, setText] = useState("");
  const [bad, setBad] = useState("");
  const waiting = items.filter((i) => i.state === "waiting").length;
  const open = items.filter((i) => i.state !== "done").length;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const words = text.split(/[\s,]+/).filter(Boolean);
    const good = words.flatMap((w) => lawphilUrl(w) ?? []);
    const wrong = words.filter((w) => !lawphilUrl(w));
    const room = MOST - open;
    if (!words.length) return setBad("Paste at least one link. Put each one on its own line.");
    const fits = good.slice(0, room);
    if (fits.length) addToQueue(fits);
    const rest = [...good.slice(room), ...wrong];
    setText(rest.join("\n"));
    setBad(
      [good.length > room && `The list holds ${MOST} cases at a time. ${room > 0 ? "The rest are" : "Your links are"} still in the box.`, wrong.length && `${wrong.length === 1 ? "One of these is" : `${wrong.length} of these are`} not a Lawphil case page. Links should start with https://lawphil.net/`]
        .filter(Boolean)
        .join(" ")
    );
    if (fits.length) void startQueue();
  };

  return (
    <main className="wrap grid items-start gap-x-20 gap-y-10 pb-16 pt-9 lg:grid-cols-[400px_1fr] lg:pb-22 lg:pt-14">
      <section>
        <h1 className="font-serif text-4xl leading-[1.15] lg:text-5xl">Make several at once</h1>
        <p className="mb-6 mt-3">Paste up to {MOST} Lawphil links. Lawlite makes them one after another, and you can keep using the site while it works.</p>
        <form onSubmit={add} noValidate>
          <label htmlFor="links" className="mb-2 block font-semibold">
            Lawphil links, one on each line
          </label>
          <textarea id="links" rows={5} spellCheck={false} className="field text-base" value={text} aria-invalid={!!bad} aria-describedby="links-hint" onChange={(e) => (setText(e.target.value), setBad(""))} />
          <p id="links-hint" role="status" className="mb-2 mt-1.5 min-h-6 text-base text-bad">
            {bad}
          </p>
          <button className="btn btn-main">Add and start</button>
        </form>
        <p className="mt-6 text-base text-muted">
          Each one is {s.length === "short" ? "short" : "full"} and read {s.direction === "forward" ? "top to bottom" : "bottom to top"}
          {s.extras.length ? `, with ${s.extras.map((k) => PART_NAMES[k].toLowerCase()).join(", ")}` : ""}.{" "}
          <Link href="/settings#reading" className="link">
            Change this
          </Link>
        </p>
        <LeftNote className="mt-2 text-base text-muted" again={items.filter((i) => i.state === "done").length} />
      </section>

      <section aria-labelledby="list-name">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
          <h2 id="list-name" className="head2">
            Your list
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {items.some((i) => i.state === "done") && (
              <button type="button" className="btn btn-quiet" onClick={clearDone}>
                Clear finished
              </button>
            )}
            {running && !stopping && (
              <button type="button" className="btn" onClick={pauseQueue}>
                Pause
              </button>
            )}
            {((!running && waiting > 0) || stopping) && (
              <button type="button" className="btn btn-main" onClick={() => void startQueue()}>
                {stopping ? "Keep going" : "Start"}
              </button>
            )}
          </div>
        </div>
        <p role="status" className="mt-1 text-base">
          {stopping ? "It will stop after the case it is on now." : why ? <strong>{why}</strong> : !running && waiting > 0 ? "Paused." : ""}
        </p>
        {items.length ? (
          <ol className="mt-3 border-b border-line">
            {items.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line py-4">
                <span className={`flex size-6 flex-none items-center justify-center rounded-full border-2 text-on-act ${i.state === "done" ? "border-act bg-act" : i.state === "making" ? "border-act" : i.state === "problem" ? "border-bad" : "border-edge"}`}>
                  {i.state === "done" && <CheckIcon size={14} />}
                  {i.state === "making" && <span className="dot size-2.5 rounded-full bg-act" />}
                </span>
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-medium [overflow-wrap:anywhere]">{i.name ?? i.url.replace("https://", "")}</p>
                  <p className={`text-base ${i.state === "problem" ? "text-bad" : "text-muted"}`}>
                    {i.state === "waiting" && "Waiting for its turn"}
                    {i.state === "making" && `${step ? DOING[step as StepKey] : "Starting"}.`}
                    {i.state === "done" && "Ready"}
                    {i.state === "sort" && "Its sections have no clear headings, so it needs you to check them."}
                    {i.state === "problem" && i.problem}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {i.state === "done" && i.digest && (
                    <Link href={`/digest/${i.digest}`} className="btn btn-main" aria-label={`Open ${i.name ?? "the digest"}`}>
                      Open
                    </Link>
                  )}
                  {i.state === "sort" && (
                    <Link href={`/new?${new URLSearchParams({ url: i.url })}`} className="btn btn-main">
                      Check the sections
                    </Link>
                  )}
                  {i.state === "problem" && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        retryItem(i.id);
                        void startQueue();
                      }}
                    >
                      Try again
                    </button>
                  )}
                  <button type="button" className="btn btn-quiet" aria-label={`Remove ${i.name ?? i.url} from the list`} onClick={() => removeItem(i.id)}>
                    {i.state === "making" ? "Stop" : "Remove"}
                  </button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="mt-3 flex flex-col items-center gap-4 border-y border-line py-10 text-center">
            <Cart className="w-full max-w-72" />
            <p className="font-serif text-[1.5625rem]">Nothing is waiting</p>
            <p className="max-w-[44ch] text-muted">The cases you add show up here, and you can open each one as soon as it is ready.</p>
          </div>
        )}
        <p className="mt-4 max-w-[60ch] text-base text-muted">Keep this browser tab open while it works. If you close it, the list is kept and starts again when you ask it to.</p>
      </section>
    </main>
  );
}
