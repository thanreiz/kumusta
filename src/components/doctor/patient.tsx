import { isMismatch } from "@/lib/mismatch";
import type { Shared } from "@/lib/payload";
import type { Approval } from "@/lib/state";

/** The sleep and alone words are the ones in lib/learned.ts. */
const themes: [string, (e: Shared) => boolean][] = [
  ["sleep", (e) => /tulog|puyat|sleep|slept|insomnia/i.test(e.line)],
  ["being alone", (e) => /mag-?isa|alone|lonely/i.test(e.line)],
  ["tap and words differ", isMismatch],
];

/** The words of the themes the approved entries already show. Nothing is rated. */
export const cameUp = (approval: Approval) => themes.filter(([, has]) => approval.entries.some(has)).map(([name]) => name);
