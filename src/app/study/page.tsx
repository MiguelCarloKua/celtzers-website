import type { Metadata } from "next";
import Study, { type Mode } from "@/components/Study";

export const metadata: Metadata = { title: "Study" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const one = (k: string) => (typeof q[k] === "string" ? q[k] : "");
  const mode = (["cards", "quiz", "recite"] as Mode[]).find((m) => m === one("do"));
  return <Study subject={one("subject")} mode={mode} all={one("all") === "1"} only={one("case") || undefined} />;
}
