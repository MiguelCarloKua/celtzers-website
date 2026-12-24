import type { CaseMeta } from "./types.ts";

export const caseName = (m: CaseMeta) => (m.title.first && m.title.second ? `${m.title.first} v. ${m.title.second}` : m.title.first || m.number);
export function courtLine(m: CaseMeta) {
  const where = [m.court, m.division].filter(Boolean).join(", ");
  const who = !m.writer ? "" : m.writer.startsWith("the ") ? `Written by ${m.writer}.` : `Written by Justice ${m.writer}.`;
  return [where && `${where}.`, who].filter(Boolean).join(" ");
}
