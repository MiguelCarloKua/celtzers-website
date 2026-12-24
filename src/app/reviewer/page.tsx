import type { Metadata } from "next";
import ReviewerList from "@/components/ReviewerList";

export const metadata: Metadata = { title: "Reviewer" };
export default function Page() {
  return <ReviewerList />;
}
