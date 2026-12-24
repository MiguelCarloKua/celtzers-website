import type { Direction, ExtraKey, Length } from "./types.ts";
import { EXTRAS } from "./types.ts";

export interface Settings {
  // Reading
  direction: Direction;
  length: Length;
  extras: ExtraKey[];
  keys: boolean;
  // Look
  theme: "device" | "light" | "dark";
  size: "normal" | "large" | "larger";
  font: "mixed" | "serif" | "sans";
  motion: "device" | "less";
  // Citations
  cite: "court" | "bluebook" | "apa";
  // Printing and Word
  student: string;
  section: string;
  professor: string;
  paper: "a4" | "letter" | "folio";
  sourceNumbers: boolean;
  notes: boolean;
  cites: boolean;
  // Study
  cards: number;
  order: "hard" | "due" | "mixed";
  timer: number;
}

export const DEFAULTS: Settings = {
  direction: "forward",
  length: "full",
  extras: [],
  keys: true,
  theme: "device",
  size: "normal",
  font: "mixed",
  motion: "device",
  cite: "court",
  student: "",
  section: "",
  professor: "",
  paper: "a4",
  sourceNumbers: false,
  notes: false,
  cites: false,
  cards: 10,
  order: "hard",
  timer: 0,
};

export const CARDS = [5, 10, 20, 40];
export const TIMERS = [0, 1, 2, 3, 5];
const CHOICES: { [K in keyof Settings]?: readonly Settings[K][] } = {
  direction: ["forward", "backward"],
  length: ["full", "short"],
  theme: ["device", "light", "dark"],
  size: ["normal", "large", "larger"],
  font: ["mixed", "serif", "sans"],
  motion: ["device", "less"],
  cite: ["court", "bluebook", "apa"],
  paper: ["a4", "letter", "folio"],
  cards: CARDS,
  order: ["hard", "due", "mixed"],
  timer: TIMERS,
};

/** Takes what was saved, or came in a file, and swaps anything we do not know for the default. */
export function mendSettings(x: unknown): Settings {
  const out: Record<string, unknown> = { ...DEFAULTS };
  if (typeof x !== "object" || x === null) return { ...DEFAULTS };
  const from = x as Record<string, unknown>;
  for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    if (!Object.hasOwn(from, key)) continue;
    const value = from[key];
    if (key === "extras") out.extras = EXTRAS.filter((e) => Array.isArray(value) && value.includes(e));
    else if (CHOICES[key]) {
      if ((CHOICES[key] as readonly unknown[]).includes(value)) out[key] = value;
    } else if (typeof DEFAULTS[key] === "boolean") {
      if (typeof value === "boolean") out[key] = value;
    } else if (typeof value === "string") out[key] = value.replace(/[\p{Cc}\p{Cf}]/gu, "").slice(0, 80);
  }
  return out as unknown as Settings;
}

export const EXTRA_NOTES: Record<ExtraKey, string> = {
  doctrine: "The rule the case stands for.",
  petitioner: "Only what the decision reports.",
  respondent: "Only what the decision reports.",
  opinions: "Concurring and dissenting opinions, when Lawphil lists them with the decision.",
};
