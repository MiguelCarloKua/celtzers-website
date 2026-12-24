import type { Metadata } from "next";
import Several from "@/components/Several";

export const metadata: Metadata = { title: "Make several at once" };
export default function Page() {
  return <Several />;
}
