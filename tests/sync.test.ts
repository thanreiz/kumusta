import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { LINK_KEY, PENDING_KEY } from "@/lib/session-types";
import { initialState, type AppState } from "@/lib/state";

type Sent = { url: string; method: string; body?: Record<string, unknown> };

const INVITE = "i".repeat(32);
const PATIENT = "p".repeat(32);
let saved: Map<string, string>;
let sent: Sent[];
let reply: (s: Sent) => unknown;
let target: EventTarget;

const ok = (s: Sent): unknown => {
  if (s.url === "/api/join") return { status: "ok", patientToken: PATIENT, doctor: "Dr. Lim", expiresAt: "2030-01-01T00:00:00Z" };
  if (s.method === "DELETE") return { status: "ended" };
  return { status: "saved", rev: s.body?.rev };
};
const link = () => JSON.parse(saved.get(LINK_KEY) ?? "null");
const linked = () => saved.set(LINK_KEY, JSON.stringify({ token: PATIENT, doctor: "Dr. Lim", expiresAt: "2030-01-01T00:00:00Z", rev: 0 }));
const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const puts = () => sent.filter((s) => s.method === "PUT");

async function load(state: Partial<AppState> = {}) {
  saved.set("kumusta:v3", JSON.stringify({ ...initialState(), consentAt: "x", ...state }));
  const store = await import("@/lib/store");
  const sync = await import("@/lib/sync");
  return { ...store, ...sync };
}
const alert = (i: number) => ({ at: `t${i}`, eventId: `e${i}`, line: "secret" });
const addAlert = (i: number) => (s: AppState) => ({ ...s, alerts: [...s.alerts, alert(i)] });

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  saved = new Map();
  sent = [];
  reply = ok;
  target = new EventTarget();
  vi.stubGlobal(
    "window",
    Object.assign(target, {
      localStorage: {
        getItem: (k: string) => saved.get(k) ?? null,
        setItem: (k: string, v: string) => void saved.set(k, v),
        removeItem: (k: string) => void saved.delete(k),
      },
    }),
  );
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const s = { url, method: init.method!, body: init.body ? JSON.parse(init.body as string) : undefined };
    sent.push(s);
    const body = await reply(s);
    return new Response(JSON.stringify(body));
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("copying to the doctor page", () => {
  test("nothing is sent when not linked", async () => {
    const { startSync, update, leave } = await load();
    startSync();
    update(addAlert(1));
    leave();
    await tick(60_000);
    expect(sent).toEqual([]);
  });

  test("logs carry event and time only, newest 50, and only changes are sent", async () => {
    linked();
    const { startSync, update } = await load({ alerts: Array.from({ length: 55 }, (_, i) => alert(i)) });
    startSync();
    await tick();
    expect(puts()).toHaveLength(1);
    const alerts = puts()[0].body!.alerts as object[];
    expect(alerts).toHaveLength(50);
    expect(alerts[49]).toEqual({ at: "t54", eventId: "e54" });
    expect(Object.keys(puts()[0].body!).sort()).toEqual(["alerts", "approval", "requests", "rev"]);
    update((s) => ({ ...s, now: "2030-01-01T00:00:00Z" }));
    await tick();
    expect(puts()).toHaveLength(1);
  });

  test("changes made during a request are sent next, one at a time", async () => {
    linked();
    let release = () => {};
    reply = (s) => new Promise((r) => (release = () => r(ok(s))));
    const { startSync, update } = await load();
    startSync();
    update(addAlert(1));
    update(addAlert(2));
    await tick();
    expect(puts()).toHaveLength(1);
    release();
    await tick();
    expect(puts()).toHaveLength(2);
    expect(puts()[1].body).toMatchObject({ rev: 2, alerts: [{ eventId: "e1" }, { eventId: "e2" }] });
  });

  test("a stale copy is sent again above the server's revision", async () => {
    linked();
    reply = (s) => ((s.body!.rev as number) <= 7 ? { status: "stale", rev: 7 } : ok(s));
    const { startSync } = await load();
    startSync();
    await tick();
    expect(puts().map((s) => s.body!.rev)).toEqual([1, 8]);
    expect(link().rev).toBe(8);
  });

  test("failures back off, and going online retries at once", async () => {
    linked();
    reply = () => ({ status: "unavailable" });
    const { startSync } = await load();
    startSync();
    await tick();
    await tick(2000);
    await tick(3999);
    expect(puts()).toHaveLength(2);
    await tick(1);
    expect(puts()).toHaveLength(3);
    reply = ok;
    target.dispatchEvent(new Event("online"));
    await tick();
    expect(puts()).toHaveLength(4);
    await tick(60_000);
    expect(puts()).toHaveLength(4);
  });

  test("another tab's revision does not skip the backoff", async () => {
    linked();
    reply = () => ({ status: "unavailable" });
    const { startSync } = await load();
    startSync();
    await tick();
    saved.set(LINK_KEY, JSON.stringify({ ...link(), rev: 9 }));
    target.dispatchEvent(Object.assign(new Event("storage"), { key: LINK_KEY }));
    await tick(1999);
    expect(puts()).toHaveLength(1);
  });

  test("leaving while idle sends one delete and no copy", async () => {
    linked();
    const { startSync, leave } = await load();
    startSync();
    await tick();
    sent = [];
    leave();
    await tick(60_000);
    expect(sent.map((s) => s.method)).toEqual(["DELETE"]);
  });

  test("an ended session drops the link", async () => {
    linked();
    reply = () => ({ status: "ended" });
    const { startSync, getSyncStatus } = await load();
    startSync();
    await tick();
    expect(link()).toBeNull();
    expect(getSyncStatus().failed).toBe(true); // the patient is told, not left thinking it was sent
  });

  test("consent given before anything was copied to a server does not count", async () => {
    saved.set("kumusta:v2", JSON.stringify({ ...initialState(), consentAt: "x" }));
    const { getState } = await import("@/lib/store");
    expect(getState().consentAt).toBeNull();
  });

  test("leaving during a request does not bring the link back", async () => {
    linked();
    let release = () => {};
    reply = (s) => (s.method === "PUT" ? new Promise((r) => (release = () => r(ok(s)))) : ok(s));
    const { startSync, leave } = await load();
    startSync();
    await tick();
    leave();
    expect(link()).toBeNull();
    release();
    await tick();
    expect(link()).toBeNull();
    expect(sent.map((s) => s.method)).toEqual(["PUT", "DELETE"]);
  });

  test("a failed delete is retried", async () => {
    linked();
    const { startSync, leave } = await load();
    startSync();
    await tick();
    reply = () => ({ status: "unavailable" });
    leave();
    await tick();
    reply = ok;
    await tick(2000);
    await tick(60_000);
    expect(sent.filter((s) => s.method === "DELETE")).toHaveLength(2);
  });
});

describe("joining", () => {
  test("waits for consent, then joins once and copies", async () => {
    saved.set(PENDING_KEY, INVITE);
    const { startSync, update } = await load({ consentAt: null });
    startSync();
    await tick();
    expect(sent).toEqual([]);
    update((s) => ({ ...s, consentAt: s.now }));
    update((s) => ({ ...s }));
    await tick();
    expect(sent.map((s) => s.url)).toEqual(["/api/join", "/api/session"]);
    expect(link()).toMatchObject({ token: PATIENT, rev: 1 });
    expect(saved.has(PENDING_KEY)).toBe(false);
  });

  test("a used invite is forgotten", async () => {
    saved.set(PENDING_KEY, INVITE);
    reply = () => ({ status: "ended" });
    const { startSync } = await load();
    startSync();
    await tick(60_000);
    expect(sent).toHaveLength(1);
    expect(saved.has(PENDING_KEY)).toBe(false);
    expect(link()).toBeNull();
  });

  test("blocked storage does not break it", async () => {
    Object.assign(window, {
      localStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("blocked");
        },
        removeItem: () => {
          throw new Error("blocked");
        },
      },
    });
    const { startSync, update, setStored } = await load();
    update((s) => ({ ...s, consentAt: s.now }));
    startSync();
    setStored(PENDING_KEY, INVITE);
    await tick();
    expect(sent.map((s) => s.url)).toEqual(["/api/join", "/api/session"]);
  });
});
