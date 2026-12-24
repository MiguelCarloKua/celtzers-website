"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueue } from "@/lib/queue";

const PAGES = [
  ["/", "New digest"],
  ["/digests", "Your digests"],
  ["/study", "Study"],
  ["/reviewer", "Reviewer"],
  ["/settings", "Settings"],
];

export default function Nav() {
  const path = usePathname();
  const { items, running } = useQueue();
  const left = items.filter((i) => i.state === "waiting" || i.state === "making").length;
  return (
    <header className="bg-band text-white print:hidden">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-2 md:py-3.5">
        <Link href="/" className="inline-flex min-h-11 items-center font-serif text-[1.5625rem]">
          Lawlite
        </Link>
        {running && path !== "/several" && (
          <Link href="/several" className="order-1 inline-flex min-h-11 items-center gap-2.5 text-[0.9375rem] text-pale hover:underline md:order-none md:ml-auto">
            <span className="dot size-2.5 rounded-full bg-[#ef7d63]" />
            Making digests, {left} left
          </Link>
        )}
        <nav aria-label="Main" className="order-2 -mx-1.5 flex w-full justify-between text-[0.8125rem] min-[360px]:text-[0.9375rem] font-medium md:order-none md:mx-0 md:w-auto md:gap-8 md:text-[1.0625rem]">
          {PAGES.map(([href, name]) => {
            const here = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={here ? "page" : undefined} className={`inline-flex min-h-11 items-center px-1.5 underline-offset-[6px] hover:underline md:px-0 ${here ? "underline decoration-[#ef7d63] decoration-2" : ""}`}>
                {name.startsWith("Your") ? (
                  <>
                    <span className="sr-only md:not-sr-only">Your&nbsp;</span>
                    <span className="first-letter:uppercase md:first-letter:normal-case">digests</span>
                  </>
                ) : name.startsWith("New") ? (
                  <>
                    New<span className="sr-only md:not-sr-only">&nbsp;digest</span>
                  </>
                ) : (
                  name
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
