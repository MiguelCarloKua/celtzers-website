import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Maker from "@/components/Maker";
import { lawphilUrl } from "@/lib/link";
import { EXTRAS } from "@/lib/types";

export const metadata: Metadata = { title: "Making your digest", robots: { index: false } };

export default async function NewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const good = typeof q.url === "string" ? lawphilUrl(q.url) : null;
  if (!good) redirect("/");
  // What the link leaves out comes from the reader's settings.
  const order = {
    direction: q.read === "backward" || q.read === "forward" ? q.read : undefined,
    length: q.length === "short" || q.length === "full" ? q.length : undefined,
    extras: typeof q.with === "string" ? EXTRAS.filter((e) => (q.with as string).split(",").includes(e)) : undefined,
    expect: typeof q.number === "string" && /^\d{4,7}$/.test(q.number) ? q.number : undefined,
  } as const;
  return <Maker key={good + JSON.stringify(order)} url={good} chosen={order} />;
}
