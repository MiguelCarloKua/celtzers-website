import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Maker from "@/components/Maker";
import { lawphilUrl } from "@/lib/link";

export const metadata: Metadata = { title: "Making your digest", robots: { index: false } };

export default async function NewPage({ searchParams }: { searchParams: Promise<{ url?: string; read?: string }> }) {
  const { url, read } = await searchParams;
  const good = typeof url === "string" ? lawphilUrl(url) : null;
  if (!good) redirect("/");
  const direction = read === "backward" ? "backward" : "forward";
  return <Maker key={good + direction} url={good} direction={direction} />;
}
