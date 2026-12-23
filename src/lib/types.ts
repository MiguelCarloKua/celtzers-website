export type Direction = "forward" | "backward";
export type Mark = "facts" | "issue" | "ruling" | "skip";
export type PartKey = "issue" | "ruling" | "reasons" | "facts" | "history";

/** How we know where a line came from. */
export type SourceKind =
  | "cited" // the AI named the paragraph and the words agree
  | "matched" // the AI's paragraph did not fit, so we found the closest one
  | "none"; // nothing in the decision is close enough

export interface Line {
  id: string;
  text: string;
  /** The text before the reader edited it. */
  original?: string;
  date?: string;
  sources: number[];
  how: SourceKind;
  checked?: boolean;
}

export interface CaseMeta {
  number: string;
  title: { first: string; second: string };
  date: string;
  court: string;
  division: string;
  writer: string;
}

export type Parts = Record<PartKey, Line[]>;

export interface Digest {
  id: string;
  url: string;
  direction: Direction;
  madeAt: string;
  meta: CaseMeta;
  parts: Parts;
  /** Only the paragraphs that a line points to, by their number in the decision. */
  paras: Record<number, string>;
}

export type ProblemKind = "link" | "down" | "half" | "busy" | "setup";

export type StepKey = "open" | "sort" | "facts" | "issue" | "ruling";

/** One line of the stream that /api/digest sends back. */
export type DigestEvent =
  | { type: "step"; step: StepKey; note?: string; done: boolean }
  | { type: "meta"; meta: CaseMeta }
  | { type: "sort"; paras: string[]; marks: (Mark | null)[] }
  | { type: "part"; parts: Partial<Parts> }
  | { type: "done"; digest: Digest }
  | { type: "problem"; kind: ProblemKind };

export const PART_NAMES: Record<PartKey, string> = {
  issue: "Issue",
  ruling: "Ruling",
  reasons: "Reasons",
  facts: "Facts",
  history: "What happened in the lower courts",
};
export const PART_ORDER: PartKey[] = ["issue", "ruling", "reasons", "facts", "history"];
