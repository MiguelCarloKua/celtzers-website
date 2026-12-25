export type Direction = "forward" | "backward";
export type Length = "full" | "short";
export type Mark = "facts" | "issue" | "ruling" | "skip";
/** Parts a reader can ask for on top of the five that every digest has. */
export type ExtraKey = "doctrine" | "petitioner" | "respondent" | "opinions";
export type PartKey = "issue" | "ruling" | "reasons" | "facts" | "history" | ExtraKey;

/** How we know where a line came from. */
export type SourceKind =
  | "cited" // the AI named the paragraph and the words agree
  | "matched" // the AI's paragraph did not fit, so we found the closest one
  | "none"; // nothing in the decision is close enough

export type Highlight = "yellow" | "coral" | "green";

export interface Line {
  id: string;
  text: string;
  /** The text before the reader edited it. */
  original?: string;
  date?: string;
  sources: number[];
  how: SourceKind;
  checked?: boolean;
  /** The reader's own note beside the line. */
  note?: string;
  highlight?: Highlight;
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

/** A separate opinion that Lawphil lists with the decision. Its paragraphs are numbered on from the decision's. */
export interface Opinion {
  name: string;
  url: string;
  from: number;
  to: number;
}

export interface Cite {
  kind: "case" | "law";
  name: string;
  number?: string;
  date?: string;
  /** Paragraphs that mention it. Empty when only a footnote does. */
  at: number[];
  /** Only when the decision itself links to it. */
  url?: string;
}

export interface Digest {
  id: string;
  url: string;
  direction: Direction;
  length?: Length;
  madeAt: string;
  meta: CaseMeta;
  parts: Parts;
  /** Only the paragraphs that a line points to, by their number in the decision. */
  paras: Record<number, string>;
  /** Every paragraph, then those of the separate opinions. Digests made before this existed do not have it. */
  full?: string[];
  opinions?: Opinion[];
  cites?: Cite[];
  /** Parts that were asked for but are not in the decision, or could not be written. */
  missing?: Partial<Record<ExtraKey, "absent" | "failed">>;
  /** Opened from a file that someone else may have changed. */
  fromFile?: boolean;

  // What the reader adds.
  folder?: string;
  order?: number;
  tags?: string[];
  favorite?: boolean;
}

export interface Folder {
  id: string;
  name: string;
  order: number;
}

export interface Reviewer {
  id: string;
  name: string;
  madeAt: string;
  digests: string[];
  parts: PartKey[];
}

/** How well the reader knows one card. */
export interface CardState {
  /** 0 is new or missed. Each time it is known, it moves up one. */
  box: number;
  /** The day it comes back, as YYYY-MM-DD. */
  due: string;
  seen: number;
  missed: number;
}
export type StudyState = Record<string, CardState>;

export type ProblemKind = "link" | "down" | "half" | "busy" | "setup" | "limit" | "key" | "number";

export type StepKey = "open" | "sort" | "facts" | "issue" | "ruling" | "doctrine" | "arguments" | "opinions";

/** One line of the stream that /api/digest sends back. */
export type DigestEvent =
  | { type: "step"; step: StepKey; note?: string; done: boolean }
  | { type: "meta"; meta: CaseMeta }
  | { type: "sort"; paras: string[]; marks: (Mark | null)[] }
  | { type: "part"; parts: Partial<Parts> }
  | { type: "done"; digest: Digest }
  | { type: "problem"; kind: ProblemKind; wait?: number };

export const PART_NAMES: Record<PartKey, string> = {
  issue: "Issue",
  ruling: "Ruling",
  doctrine: "Doctrine",
  reasons: "Reasons",
  petitioner: "Petitioner’s arguments",
  respondent: "Respondent’s arguments",
  facts: "Facts",
  history: "What happened in the lower courts",
  opinions: "Separate opinions",
};
export const PART_ORDER: PartKey[] = ["issue", "ruling", "doctrine", "reasons", "petitioner", "respondent", "facts", "history", "opinions"];
export const EXTRAS: ExtraKey[] = ["doctrine", "petitioner", "respondent", "opinions"];
