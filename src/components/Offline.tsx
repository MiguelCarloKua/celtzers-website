"use client";
import { useSyncExternalStore } from "react";
import Library from "./Library";
import OpenDigest from "./OpenDigest";
import { LostPage } from "./art/Scenes";
import ReviewerList from "./ReviewerList";
import ReviewerPage from "./ReviewerPage";
import SettingsPage from "./SettingsPage";
import Study, { type Mode } from "./Study";

const none = () => () => {};

/**
 * What public/sw.js shows for any page when there is no connection. The address is still the one the reader
 * asked for, so this works out which saved thing that is.
 */
export default function Offline() {
  const href = useSyncExternalStore(none, () => location.href, () => "");
  if (!href) return <p className="wrap py-18 text-muted">Opening what is saved in this browser.</p>;
  const { pathname, searchParams: q } = new URL(href);
  const [, first, id, more] = pathname.split("/");
  const page =
    first === "digests" ? <Library /> :
    first === "digest" && id ? <OpenDigest id={decodeURIComponent(id)} print={more === "print"} one={q.get("one") === "1"} /> :
    first === "reviewer" ? (id ? <ReviewerPage id={id} /> : <ReviewerList />) :
    first === "settings" ? <SettingsPage /> :
    first === "study" ? <Study subject={q.get("subject") ?? ""} mode={(["cards", "quiz", "recite"] as Mode[]).find((m) => m === q.get("do"))} all={q.get("all") === "1"} only={q.get("case") ?? undefined} /> :
    null;
  return (
    <>
      <p className="border-b border-line bg-tint py-2.5 text-center text-base print:hidden">You are not connected. What you saved here still opens.</p>
      {page ?? (
        <main className="wrap grid items-center gap-10 py-12 lg:grid-cols-[1.3fr_1fr] lg:py-18">
          <div>
            <h1 className="font-serif text-4xl leading-tight">This page needs a connection</h1>
            <p className="mb-7 mt-4 max-w-[52ch] text-lg">Making a digest opens the decision on Lawphil, so it has to wait until you are connected. You can read and study the digests you already saved.</p>
            <a href="/digests" className="btn btn-main">
              See your digests
            </a>
          </div>
          <LostPage />
        </main>
      )}
    </>
  );
}
