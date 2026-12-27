// A tap that sounds fine next to words that sound heavy. Shown side by side, never labelled.
// Kept apart from the risk phrases in safety.ts so it can never start the safety flow.
import type { Shared } from "./payload";

const heavy =
  /\b(pagod|napapagod|puyat|di(?:\s+ako)?\s+(?:na)?katulog|hindi\s+(?:ako\s+)?makatulog|walang\s+tulog|mag-?isa|lungkot|malungkot|iyak|umiyak|naiyak|umiiyak|stress(?:ed)?|bigat|mabigat|kaba|kinakabahan|takot|galit|sawa|nakakasawa|hirap|nahihirapan|wala\s+sa\s+sarili|wala(?:ng)?\s+gana|gusto\s+ko\s+na\s+umuwi|wanted?\s+to\s+go\s+home|not\s+(?:really\s+)?myself|barely\s+slept|couldn'?t\s+sleep|tired|exhausted|alone|lonely|sad|cried|crying|anxious|overwhelmed|numb|empty|can'?t\s+sleep)\b/i;

type Said = Pick<Shared, "tap" | "line">;

export const isMismatch = (e: Said) => e.tap !== "hard" && heavy.test(e.line.replace(/’/g, "'"));

/** The line in its sentences, with the ones that differ from the tap marked. */
export const differing = (e: Said) => (e.line.match(/[^.!?]*[.!?]*\s*/g) ?? []).filter(Boolean).map((text) => ({ text, differs: isMismatch({ ...e, line: text }) }));
