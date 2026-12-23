import type { Metadata } from "next";
import Shorter from "@/components/Shorter";

export const metadata: Metadata = { title: "From decision to digest" };
export default function DemoPage() {
  return <Shorter />;
}
