// Parsing for check-ins sent to the server. Names and places are swapped again here.
import { clip, swapped } from "@/lib/deidentify";
import type { Shared } from "@/lib/payload";
import { MAX_SHARED_LINE, MAX_TITLE } from "@/lib/session-types";

export const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;

// The browser has already swapped names once, which lengthens text. Input up to this many times the stored length is shortened, not refused.
export const RAW = 3;
export const swappedWithin = (text: string, max: number) => clip(swapped(text), max);

export function parseEntry(v: unknown): Shared | null {
  const e = v as Partial<Shared> | null;
  if (!e || !isText(e.id, 40) || !isText(e.title, MAX_TITLE * RAW) || !isText(e.line, MAX_SHARED_LINE * RAW) || !isText(e.at, 40)) return null;
  if (e.tap !== "good" && e.tap !== "okay" && e.tap !== "hard") return null;
  return { id: e.id, tap: e.tap, at: e.at, title: swappedWithin(e.title, MAX_TITLE), line: swappedWithin(e.line, MAX_SHARED_LINE) };
}
