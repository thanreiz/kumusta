// Strict check of what the patient side sends. Only known fields are copied into the result.
import type { Total } from "@/lib/phq";
import { MAX_LOGS, MAX_SHARED_LINE, MAX_STARTER_TEXT, type Snapshot } from "@/lib/session-types";
import type { Starter } from "@/lib/starters";
import type { Approval, Log } from "@/lib/state";
import { clip } from "@/lib/deidentify";
import { isText, parseEntry, RAW, swappedWithin } from "./entry";

const MAX_BODY = 200_000;
const MAX_ENTRIES = 100;
const MAX_STARTERS = 10;
const MAX_SCORES = 10;
const MAX_REV = 2_147_483_647; // the rev column is a Postgres integer

// Ids and times are not swapped, so they must not be able to carry free text.
const isId = (v: unknown): v is string => typeof v === "string" && /^[\w-]{1,40}$/.test(v);
const isTime = (v: unknown): v is string => isText(v, 40) && /^\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:\d\d)$/.test(v) && !Number.isNaN(Date.parse(v));
const isCount = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;

function list<T>(v: unknown, max: number, parse: (item: unknown) => T | null): T[] | null {
  if (!Array.isArray(v) || v.length > max) return null;
  const out = v.map(parse);
  return out.every((x) => x !== null) ? (out as T[]) : null;
}

function parseLog(v: unknown): Log | null {
  const l = v as Partial<Log> | null;
  return l && isTime(l.at) && isId(l.eventId) ? { at: l.at, eventId: l.eventId } : null;
}

function parseScore(v: unknown): Total | null {
  const s = v as Partial<Total> | null;
  if (!s || !isId(s.id) || !isTime(s.at) || (s.form !== 2 && s.form !== 9) || !isCount(s.total, s.form * 3)) return null;
  return { id: s.id, at: s.at, form: s.form, total: s.total };
}

function parseApproval(v: unknown): Approval | null {
  const a = v as Partial<Approval> | null;
  if (!a || !isTime(a.at) || !isCount(a.removedCount, 10_000)) return null;
  const entries = list(a.entries, MAX_ENTRIES, (item) => {
    const e = parseEntry(item);
    return e && isId(e.id) && isTime(e.at) ? e : null;
  });
  if (!entries) return null;
  const known = new Set(entries.map((e) => e.id));
  const isKnown = (id: unknown) => (typeof id === "string" && known.has(id) ? id : null);
  // Starters are kept as the patient confirmed them. Only one saved too long by an earlier version is shortened.
  const starters = list(a.starters, MAX_STARTERS, (item): Starter | null => {
    const s = item as Partial<Starter> | null;
    if (!s || !isText(s.text, MAX_STARTER_TEXT * RAW)) return null;
    const sourceIds = list(s.sourceIds, MAX_ENTRIES, isKnown);
    return sourceIds && { text: clip(s.text, MAX_STARTER_TEXT), sourceIds };
  });
  const about = a.about ?? ""; // missing in notes approved before this field existed
  if (!isText(about, MAX_SHARED_LINE * RAW)) return null;
  const scores = list(a.scores, MAX_SCORES, parseScore);
  const topicId = a.topicId === null ? null : isKnown(a.topicId);
  if (!starters || !scores || (a.topicId !== null && topicId === null)) return null;
  return { at: a.at, entries, starters, scores, topicId, removedCount: a.removedCount, about: swappedWithin(about, MAX_SHARED_LINE) };
}

export function parseSnapshot(raw: string): Snapshot | null {
  if (raw.length > MAX_BODY) return null;
  try {
    const body = JSON.parse(raw);
    if (!body || !isCount(body.rev, MAX_REV) || body.rev === 0) return null;
    const approval = body.approval === null ? null : parseApproval(body.approval);
    const alerts = list(body.alerts, MAX_LOGS, parseLog);
    const requests = list(body.requests, MAX_LOGS, parseLog);
    if ((body.approval !== null && !approval) || !alerts || !requests) return null;
    return { rev: body.rev, approval, alerts, requests };
  } catch {
    return null;
  }
}
