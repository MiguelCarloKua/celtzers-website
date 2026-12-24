import type { Digest } from "./types";
import data from "./example.json";

/** A real digest that Lawlite made. Its sources were matched and read against the decision. */
export const example = data as unknown as Digest;
