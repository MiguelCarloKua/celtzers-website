import type { Metadata } from "next";
import Library from "@/components/Library";

export const metadata: Metadata = { title: "Your digests" };
export default function DigestsPage() {
  return <Library />;
}
