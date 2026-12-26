// Shared route helpers: replies, tokens and rate limits. Nothing here is logged.
import { createHash, randomBytes } from "node:crypto";
import { TOKEN } from "@/lib/session-types";
import { getStore, type SessionStore } from "./store";

export const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
export const badRequest = () => reply({ error: "Bad request" }, 400);

export const newToken = () => randomBytes(24).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function bearer(request: Request): string | null {
  const token = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? "";
  return TOKEN.test(token) ? token : null;
}

const isToken = (v: unknown): v is string => typeof v === "string" && TOKEN.test(v);

/** `patientToken` is made by the browser, so that a join can be repeated. Without one the server makes it. */
export async function joinBody(request: Request): Promise<{ invite: string; patientToken?: string } | null> {
  try {
    const raw = await request.text();
    if (raw.length > 1000) return null;
    const { invite, patientToken } = JSON.parse(raw) ?? {};
    if (!isToken(invite)) return null;
    if (patientToken === undefined) return { invite };
    return isToken(patientToken) && patientToken !== invite ? { invite, patientToken } : null;
  } catch {
    return null;
  }
}

export const inviteBody = async (request: Request) => (await joinBody(request))?.invite ?? null;

/** Runs the work against the store. No store, or a failing one, is `unavailable`. */
export async function withStore(work: (store: SessionStore) => Promise<object>): Promise<Response> {
  const store = getStore();
  if (!store) return reply({ status: "unavailable" });
  try {
    return reply(await work(store));
  } catch {
    return reply({ status: "unavailable" });
  }
}

// Per server instance only: enough to slow down guessing in a demo.
const hits = new Map<string, { count: number; resetAt: number }>();

export function limited(request: Request, bucket: "invite" | "join" | "starters"): boolean {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  let hit = hits.get(key);
  if (!hit || hit.resetAt <= now) {
    if (hits.size > 10_000) hits.clear();
    hit = { count: 0, resetAt: now + 60_000 };
    hits.set(key, hit);
  }
  return ++hit.count > (bucket === "join" ? 120 : 60);
}
