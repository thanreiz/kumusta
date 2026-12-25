// Sessions live in Supabase. The memory store is for tests and CI, and only when asked for.
import type { Snapshot } from "@/lib/session-types";
import { dayKey } from "@/lib/time";

export const AI_CALLS_PER_SESSION = 5;
export const AI_CALLS_PER_DAY = 100;

export type Row = Snapshot & {
  doctor_hash: string;
  invite_hash: string | null;
  patient_hash: string | null;
  expires_at: string;
  ai_calls?: number; // the database defaults it to 0
};

type Key = "doctor_hash" | "invite_hash" | "patient_hash";

/** Every read and update ignores expired rows. join and save are single conditional updates. */
export interface SessionStore {
  create(row: Row): Promise<void>; // also deletes expired rows
  removeExpired(): Promise<void>;
  find(key: Key, hash: string): Promise<Row | null>;
  join(inviteHash: string, patientHash: string): Promise<Row | null>;
  save(patientHash: string, snapshot: Snapshot): Promise<boolean>; // false: no live row, or rev not newer
  remove(key: Key, hash: string): Promise<void>;
  claimAiCall(patientHash: string): Promise<boolean>; // atomic: counts one call, or refuses
  removeOldUsage(): Promise<void>; // AI call counts from before today
}

const live = (row: Row) => Date.parse(row.expires_at) > Date.now();

function memoryStore(): SessionStore {
  const holder = globalThis as { kumustaSessions?: Set<Row> };
  const rows = (holder.kumustaSessions ??= new Set<Row>());
  const counts = holder as { kumustaAiUsage?: Map<string, number> };
  const usage = (counts.kumustaAiUsage ??= new Map<string, number>());
  const today = () => dayKey(new Date().toISOString());
  const get = (key: Key, hash: string) => [...rows].find((r) => r[key] === hash && live(r)) ?? null;
  const removeExpired = async () => {
    for (const r of rows) if (!live(r)) rows.delete(r);
  };
  return {
    removeExpired,
    async create(row) {
      await removeExpired();
      rows.add({ ...row });
    },
    async find(key, hash) {
      return get(key, hash);
    },
    async join(inviteHash, patientHash) {
      const row = get("invite_hash", inviteHash);
      if (row) Object.assign(row, { patient_hash: patientHash, invite_hash: null });
      return row;
    },
    async save(patientHash, snapshot) {
      const row = get("patient_hash", patientHash);
      if (!row || row.rev >= snapshot.rev) return false;
      Object.assign(row, snapshot);
      return true;
    },
    async remove(key, hash) {
      for (const r of rows) if (r[key] === hash) rows.delete(r);
    },
    // No await between the reads and writes, so simultaneous claims cannot interleave.
    async claimAiCall(patientHash) {
      const row = get("patient_hash", patientHash);
      const day = today();
      const used = usage.get(day) ?? 0;
      if (!row || (row.ai_calls ?? 0) >= AI_CALLS_PER_SESSION || used >= AI_CALLS_PER_DAY) return false;
      row.ai_calls = (row.ai_calls ?? 0) + 1;
      usage.set(day, used + 1);
      return true;
    },
    async removeOldUsage() {
      for (const day of usage.keys()) if (day < today()) usage.delete(day);
    },
  };
}

function supabaseStore(url: string, secret: string): SessionStore {
  async function send(method: string, path: string, body?: unknown, returning = false): Promise<unknown> {
    const response = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/${path}`, {
      method,
      headers: {
        apikey: secret,
        authorization: `Bearer ${secret}`,
        "content-type": "application/json",
        prefer: returning ? "return=representation" : "return=minimal",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("store failed");
    return method === "GET" || returning ? response.json() : [];
  }
  const call = (method: string, filters: Record<string, string>, body?: unknown, returning = false) =>
    send(method, `sessions?${new URLSearchParams(filters)}`, body, returning) as Promise<Row[]>;
  const match = (key: Key, hash: string) => ({ [key]: `eq.${hash}`, expires_at: `gt.${new Date().toISOString()}` });
  const removeExpired = async () => void (await call("DELETE", { expires_at: `lte.${new Date().toISOString()}` }));
  return {
    removeExpired,
    async create(row) {
      await removeExpired();
      await call("POST", {}, row);
    },
    async find(key, hash) {
      return (await call("GET", match(key, hash)))[0] ?? null;
    },
    async join(inviteHash, patientHash) {
      const rows = await call("PATCH", match("invite_hash", inviteHash), { patient_hash: patientHash, invite_hash: null }, true);
      return rows[0] ?? null;
    },
    async save(patientHash, snapshot) {
      const filters = { ...match("patient_hash", patientHash), rev: `lt.${snapshot.rev}` };
      return (await call("PATCH", filters, snapshot, true)).length > 0;
    },
    async remove(key, hash) {
      await call("DELETE", { [key]: `eq.${hash}` });
    },
    async claimAiCall(patientHash) {
      const args = { p_patient_hash: patientHash, p_session_limit: AI_CALLS_PER_SESSION, p_day_limit: AI_CALLS_PER_DAY };
      return (await send("POST", "rpc/claim_ai_call", args, true)) === true;
    },
    async removeOldUsage() {
      await send("DELETE", `ai_usage?${new URLSearchParams({ day: `lt.${dayKey(new Date().toISOString())}` })}`);
    },
  };
}

export function getStore(): SessionStore | null {
  if (process.env.KUMUSTA_STORE === "memory") return memoryStore();
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: secret } = process.env;
  return url && secret ? supabaseStore(url, secret) : null;
}
