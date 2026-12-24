"use client";
import Link from "next/link";
import CaseTitle from "./CaseTitle";
import { useDigests } from "@/lib/store";

export default function RecentDigests() {
  const digests = useDigests();
  return (
    <section aria-labelledby="yours">
      <h2 id="yours" className="text-[1.1875rem] font-bold text-violet">
        Your digests
      </h2>
      {digests?.length ? (
        <>
          <ul className="mt-2">
            {digests.slice(0, 4).map((d) => (
              <li key={d.id}>
                <Link href={`/digest/${d.id}`} className="-mx-3 block rounded-lg px-3 py-4 hover:bg-tint">
                  <span className="block text-[0.9375rem] text-muted">{d.meta.number}</span>
                  <span className="mt-0.5 block font-serif text-lg leading-snug">
                    <CaseTitle meta={d.meta} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/digests" className="link inline-flex min-h-11 items-center font-semibold">
            See all of them
          </Link>
        </>
      ) : (
        <p className="mt-4 text-muted">{digests ? "None yet. The ones you make are saved in this browser, and open right away." : "\u00a0"}</p>
      )}
    </section>
  );
}
