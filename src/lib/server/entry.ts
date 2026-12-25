// Parsing for check-ins sent to the server. Names and places are swapped again here.
import { MAX_LINE } from "@/lib/checkin";
import { swapped } from "@/lib/deidentify";
import type { Shared } from "@/lib/payload";

export const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;

export function parseEntry(v: unknown): Shared | null {
  const e = v as Partial<Shared> | null;
  if (!e || !isText(e.id, 40) || !isText(e.title, 200) || !isText(e.line, MAX_LINE * 3) || !isText(e.at, 40)) return null;
  if (e.tap !== "good" && e.tap !== "okay" && e.tap !== "hard") return null;
  return { id: e.id, tap: e.tap, at: e.at, title: swapped(e.title), line: swapped(e.line) };
}
