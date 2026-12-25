// Sessions live in Supabase. The memory store is for tests and CI, and only when asked for.
import type { Snapshot } from "@/lib/session-types";

export type Row = Snapshot & {
  doctor_hash: string;
  invite_hash: string | null;
  patient_hash: string | null;
  expires_at: string;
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
}

const live = (row: Row) => Date.parse(row.expires_at) > Date.now();

function memoryStore(): SessionStore {
  const holder = globalThis as { kumustaSessions?: Set<Row> };
  const rows = (holder.kumustaSessions ??= new Set<Row>());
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
  };
}

function supabaseStore(url: string, secret: string): SessionStore {
  async function call(method: string, filters: Record<string, string>, body?: unknown, returning = false): Promise<Row[]> {
    const response = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/sessions?${new URLSearchParams(filters)}`, {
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
  };
}

export function getStore(): SessionStore | null {
  if (process.env.KUMUSTA_STORE === "memory") return memoryStore();
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: secret } = process.env;
  return url && secret ? supabaseStore(url, secret) : null;
}
