import type { Settings } from "./settings.ts";
import type { CaseMeta } from "./types.ts";

export const CITE_NAMES: Record<Settings["cite"], string> = { court: "Philippine courts", bluebook: "Bluebook", apa: "APA, 7th edition" };

const SHORT_MONTHS: Record<string, string> = { January: "Jan.", February: "Feb.", August: "Aug.", September: "Sept.", October: "Oct.", November: "Nov.", December: "Dec.", March: "Mar.", April: "Apr." };

/** The title is apart from the rest, because every format sets it in italics. */
export function citation(m: CaseMeta, style: Settings["cite"]): { title: string; rest: string } {
  const title = m.title.first && m.title.second ? `${m.title.first} v. ${m.title.second}` : m.title.first || "";
  const lead = title ? ", " : "";
  const number = m.number;
  if (style === "bluebook") {
    const date = m.date.replace(/^\w+/, (w) => SHORT_MONTHS[w] ?? w);
    return { title, rest: `${lead}${number} (S.C.${date ? `, ${date}` : ""}) (Phil.)` };
  }
  if (style === "apa") return { title, rest: `${lead}${number} (Supreme Court of the Philippines${m.date ? `, ${m.date}` : ""})` };
  return { title, rest: `${lead}${number}${m.date ? `, ${m.date}` : ""}` };
}
export const citationText = (m: CaseMeta, style: Settings["cite"]) => {
  const c = citation(m, style);
  return `${c.title}${c.rest}.`;
};
