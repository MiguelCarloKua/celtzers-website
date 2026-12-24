import type { Metadata } from "next";
import ReviewerPage from "@/components/ReviewerPage";

export const metadata: Metadata = { title: "Your reviewer" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ReviewerPage id={(await params).id} />;
}
