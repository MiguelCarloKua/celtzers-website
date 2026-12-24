import Link from "next/link";
import { LongRead } from "@/components/art/Scenes";
import CaseTitle from "@/components/CaseTitle";
import LinkForm from "@/components/LinkForm";
import RecentDigests from "@/components/RecentDigests";
import { example } from "@/lib/example";

export default function Home() {
  const rows = [
    ["Issue", example.parts.issue[0].text],
    ["Ruling", example.parts.ruling[0].text],
    ["Reason", example.parts.reasons.at(-1)!.text],
  ];
  return (
    <>
      <div className="bg-band text-white">
        <div className="wrap grid items-start gap-6 pb-9 pt-7 lg:grid-cols-[1fr_1.18fr] lg:gap-18 lg:pb-9 lg:pt-14">
          <h1 className="font-serif text-[2.125rem] leading-[1.15] tracking-[-.015em] lg:text-[3.5rem]">Get the issue and the ruling from a long decision</h1>
          <div className="lg:pt-2">
            <p className="mb-6 max-w-[52ch] text-pale lg:text-[1.1875rem]">
              Paste a Philippine case from Lawphil. Lawlite writes a digest, and you can check each line against the decision.
            </p>
            <LinkForm />
          </div>
        </div>
        <div className="wrap">
          <LongRead />
        </div>
      </div>
      <main className="wrap grid items-start gap-12 pb-12 pt-9 lg:grid-cols-[1.62fr_1fr] lg:gap-20 lg:pb-19 lg:pt-15">
        <section aria-labelledby="finished">
          <h2 id="finished" className="text-[1.1875rem] font-bold text-violet">
            A finished digest
          </h2>
          <p className="mt-5 text-[0.9375rem] text-muted">{example.meta.number}</p>
          <h3 className="mb-6 mt-1 font-serif text-[1.5625rem] leading-[1.28] lg:text-[1.9375rem]">
            <CaseTitle meta={example.meta} />
          </h3>
          <dl className="grid gap-x-5 border-t border-line pt-5.5 sm:grid-cols-[88px_1fr] sm:gap-y-4.5">
            {rows.map(([name, text]) => (
              <div key={name} className="mb-4 sm:contents">
                <dt className="font-bold">{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/digest/example" className="btn btn-main">
              Read the full digest
            </Link>
            <Link href="/demo" className="btn">
              See how it gets shorter
            </Link>
          </div>
        </section>
        <RecentDigests />
      </main>
    </>
  );
}
