import type { Shared } from "./payload";
import { LINK_KEY } from "./session-types";
import { makeStarters, type Starter } from "./starters";
import { getStored } from "./store";
import { parseLink } from "./sync";

/** Called only after the patient taps OK. Falls back to fixed rules when the server is unreachable. */
export async function requestStarters(entries: Shared[], topicId: string | null): Promise<Starter[]> {
  const token = parseLink(getStored(LINK_KEY))?.token;
  try {
    const res = await fetch("/api/starters", {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ entries, topicId }),
    });
    if (!res.ok) throw new Error(String(res.status));
    return ((await res.json()) as { starters: Starter[] }).starters;
  } catch {
    return makeStarters(entries, topicId);
  }
}
