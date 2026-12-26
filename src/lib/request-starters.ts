import type { Shared } from "./payload";
import { LINK_KEY } from "./session-types";
import { makeStarters, type Starter } from "./starters";
import { getStored } from "./store";
import { parseLink } from "./sync";

function valid(starters: unknown, entries: Shared[], topicId: string | null): starters is Starter[] {
  if (!Array.isArray(starters)) return false;
  if (starters.length === 0) return makeStarters(entries, topicId).length === 0;
  const known = new Set<unknown>(entries.map((e) => e.id));
  return starters.every((s) => typeof s?.text === "string" && s.text.trim() && Array.isArray(s.sourceIds) && s.sourceIds.every((id: unknown) => known.has(id)));
}

/** Called only after the patient taps OK. Falls back to fixed rules when the server is unreachable. */
export async function requestStarters(entries: Shared[], topicId: string | null): Promise<Starter[]> {
  const token = parseLink(getStored(LINK_KEY))?.token;
  try {
    const res = await fetch("/api/starters", {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ entries, topicId }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const { starters } = await res.json();
    if (!valid(starters, entries, topicId)) throw new Error("Bad reply");
    return starters;
  } catch {
    return makeStarters(entries, topicId);
  }
}
