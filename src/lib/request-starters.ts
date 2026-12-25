import type { Shared } from "./payload";
import { makeStarters, type Starter } from "./starters";

/** Called only after the patient taps OK. Falls back to fixed rules when the server is unreachable. */
export async function requestStarters(entries: Shared[], topicId: string | null): Promise<Starter[]> {
  try {
    const res = await fetch("/api/starters", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ entries, topicId }),
    });
    if (!res.ok) throw new Error(String(res.status));
    return ((await res.json()) as { starters: Starter[] }).starters;
  } catch {
    return makeStarters(entries, topicId);
  }
}
