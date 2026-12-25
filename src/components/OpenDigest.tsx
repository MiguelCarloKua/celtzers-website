"use client";
import Link from "next/link";
import { useState } from "react";
import { LostPage } from "./art/Scenes";
import DigestView from "./DigestView";
import PrintDigest from "./PrintDigest";
import { example } from "@/lib/example";
import { updateDigest, useDigests } from "@/lib/store";

/** Finds a saved digest and shows it, on the screen or as it would print. */
export default function OpenDigest({ id, print, one = false }: { id: string; print?: boolean; one?: boolean }) {
  const digests = useDigests();
  const [sample, setSample] = useState(example);

  if (id === "example") return print ? <PrintDigest digest={example} one={one} /> : <DigestView digest={sample} onChange={setSample} sample />;
  if (!digests) return <p className="wrap py-18 text-muted">Opening your digest.</p>;
  const digest = digests.find((d) => d.id === id);
  if (digest) return print ? <PrintDigest digest={digest} one={one} /> : <DigestView key={id} digest={digest} onChange={updateDigest} />;
  return (
    <main className="wrap grid items-center gap-10 py-14 lg:grid-cols-[1.3fr_1fr] lg:py-18">
      <div>
        <h1 className="font-serif text-4xl leading-tight">This digest is not saved here</h1>
        <p className="mb-7 mt-4 max-w-[54ch] text-lg">Digests are kept in the browser that made them. It may have been removed, or made on another device.</p>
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
