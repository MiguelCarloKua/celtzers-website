import type { Metadata } from "next";
import OpenDigest from "@/components/OpenDigest";

export const metadata: Metadata = { title: "Print a digest" };
export default async function PrintPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ one?: string }> }) {
  return <OpenDigest id={(await params).id} print one={(await searchParams).one === "1"} />;
}
