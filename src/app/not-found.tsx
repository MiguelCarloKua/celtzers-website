import type { Metadata } from "next";
import Link from "next/link";
import { LostPage } from "@/components/art/Scenes";

export const metadata: Metadata = { title: "Page not found" };
export default function NotFound() {
  return (
    <main className="wrap grid items-center gap-10 py-14 lg:grid-cols-[1.3fr_1fr] lg:py-18">
      <div>
        <h1 className="font-serif text-4xl leading-tight">There is no page here</h1>
        <p className="mb-7 mt-4 max-w-[54ch] text-lg">The link may be old or mistyped. Your saved digests are not affected.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/digests" className="btn btn-main">
            See your digests
          </Link>
          <Link href="/" className="btn">
            Make a new digest
          </Link>
        </div>
      </div>
      <LostPage />
    </main>
  );
}
