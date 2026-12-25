"use client";

import { useEffect, useState } from "react";
import type { Shared } from "./payload";
import { makeStarters, type Starter } from "./starters";

/** Starters for the approved-to-be entries. Falls back to fixed rules when the server is unreachable. */
export function useStarters(entries: Shared[], topicId: string | null) {
  const key = JSON.stringify({ entries, topicId });
  const [result, setResult] = useState<{ key: string; starters: Starter[] } | null>(null);

  useEffect(() => {
    let stale = false;
    const input = JSON.parse(key) as { entries: Shared[]; topicId: string | null };
    fetch("/api/starters", { method: "POST", headers: { "content-type": "application/json" }, body: key })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { starters: Starter[] }) => data.starters)
      .catch(() => makeStarters(input.entries, input.topicId))
      .then((starters) => {
        if (!stale) setResult({ key, starters });
      });
    return () => {
      stale = true;
    };
  }, [key]);

  return result?.key === key ? result.starters : null;
}
