import type { CaseMeta } from "@/lib/types";

export default function CaseTitle({ meta, soft = "text-muted" }: { meta: CaseMeta; soft?: string }) {
  if (!meta.title.first || !meta.title.second) return <>{meta.title.first || meta.number}</>;
  return (
    <>
      {meta.title.first} <em className={soft}>v.</em> {meta.title.second}
    </>
  );
}
