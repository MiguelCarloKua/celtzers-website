"use client";
import Link from "next/link";
import { use, useState } from "react";
import DigestView from "@/components/DigestView";
import { example } from "@/lib/example";
import { updateDigest, useDigests } from "@/lib/store";

export default function DigestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const digests = useDigests();
  const [sample, setSample] = useState(example);

  if (id === "example")
    return (
      <DigestView
        digest={sample}
        onChange={(d) => {
          setSample(d);
          return true;
        }}
      />
    );
  if (!digests) return <p className="wrap py-18 text-muted">Opening your digest.</p>;
  const digest = digests.find((d) => d.id === id);
  if (digest) return <DigestView key={id} digest={digest} onChange={updateDigest} />;
  return (
    <main className="wrap py-14 lg:py-18">
      <h1 className="font-serif text-4xl leading-tight">This digest is not saved here</h1>
      <p className="mb-7 mt-4 max-w-[54ch] text-lg">Digests are kept in the browser that made them. It may have been removed, or made on another device.</p>
      <Link href="/" className="btn btn-main">
        Make a new digest
      </Link>
    </main>
  );
}
