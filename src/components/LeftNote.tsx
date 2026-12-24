"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useKey } from "@/lib/prefs";
import { askLeft, howLong, type Left } from "@/lib/run";

/** How many digests this visitor can still make, as the server counts them. */
export default function LeftNote({ className = "", again }: { className?: string; again?: unknown }) {
  const key = useKey();
  const [left, setLeft] = useState<Left | null>(null);
  useEffect(() => {
    let on = true;
    void askLeft().then((l) => on && setLeft(l));
    return () => void (on = false);
  }, [key, again]);

  if (!left) return <p className={`min-h-[1.55em] ${className}`} />;
  if (!left.ready && !key)
    return (
      <p className={className}>
        This copy of Lawlite has no AI key, so it cannot write digests yet.{" "}
        <Link href="/settings#key" className="font-semibold underline underline-offset-3">
          Use your own key
        </Link>
      </p>
    );
  return (
    <p className={className}>
      {left.left ? `You can make ${left.left} more ${left.left === 1 ? "digest" : "digests"} right now. The limit is ${left.each} every ${left.minutes} minutes.` : `You have used up your digests for now. You can make one more in ${howLong(left.wait)}.`}
    </p>
  );
}
