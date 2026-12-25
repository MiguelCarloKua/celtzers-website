import type { Metadata } from "next";

import { StudyTable } from "@/components/art/Scenes";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <main className="wrap grid items-center gap-x-18 gap-y-10 py-12 lg:grid-cols-[1.25fr_1fr] lg:py-18">
      <div>
      <h1 className="font-serif text-4xl leading-tight lg:text-5xl">About Lawlite</h1>
      <div className="mt-6 flex max-w-[66ch] flex-col gap-4 text-lg">
        <p>
          Lawlite is a case digest tool developed by Pierre Genric Cabinbin, Jordan Chester Chong, Miguel Carlo Kua, and Rommel Kendrick Salen. The group created it as
          an aid for students who are interested in knowing the context of any Philippine court case from Lawphil, a jurisprudence repository by the Arellano University
          School of Law in the Philippines.
        </p>
        <p>
          Google&apos;s Gemini writes each digest. Lawlite then compares every line with the decision, and shows you the paragraph it came from. If it cannot find one, it
          tells you.
        </p>
        <p>
          There are no accounts. Your digests, notes and study progress stay in your browser, and are not kept on our server. To make a digest, Lawlite sends the text of the
          decision to Google.
        </p>
        <p>Please use it only as a supplement. It may generate incorrect information, so do not make it your only basis for understanding a case.</p>
      </div>
      </div>
      <StudyTable />
    </main>
  );
}
