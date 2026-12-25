import type { Metadata } from "next";
import Offline from "@/components/Offline";

export const metadata: Metadata = { title: "Saved in this browser", robots: { index: false } };
export default function Page() {
  return <Offline />;
}
