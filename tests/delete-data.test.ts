import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { DOCTOR_KEY, INBOX_KEY, LINK_KEY, PENDING_KEY } from "@/lib/session-types";
import { initialState } from "@/lib/state";

const PATIENT = "p".repeat(32);
const LEAVING = "kumusta:leaving:v1";
const link = JSON.stringify({ token: PATIENT, doctor: "Dr. Lim", expiresAt: "2030-01-01T00:00:00Z", rev: 1 });
let saved: Map<string, string>;
let sent: { url: string; method: string; auth?: string }[];
let online: boolean;
/** Tokens whose delete the server refuses. */
let broken: string[];

const fill = () => {
  saved.set("kumusta:v3", JSON.stringify({ ...initialState(), consentAt: "x", about: "private" }));
  saved.set("kumusta:v2", "old");
  saved.set(LINK_KEY, link);
  saved.set(PENDING_KEY, "i".repeat(32));
  saved.set(INBOX_KEY, "i".repeat(32));
  saved.set(DOCTOR_KEY, "doctor session");
};
const load = async () => ({ ...(await import("@/lib/store")), ...(await import("@/lib/sync")), ...(await import("@/lib/request-starters")) });
const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  saved = new Map();
  sent = [];
  online = true;
  broken = [];
  vi.stubGlobal(
    "window",
    Object.assign(new EventTarget(), {
      localStorage: {
        getItem: (k: string) => saved.get(k) ?? null,
        setItem: (k: string, v: string) => void saved.set(k, v),
        removeItem: (k: string) => void saved.delete(k),
      },
    }),
  );
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    sent.push({ url, method: init.method!, auth: (init.headers as Record<string, string>).authorization });
    if (!online || broken.some((t) => (init.headers as Record<string, string>).authorization === `Bearer ${t}`)) throw new Error("offline");
    return Response.json(url === "/api/starters" ? { starters: [] } : { status: init.method === "PUT" ? "saved" : "ended" });
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("delete my data", () => {
  test("deletes the server row and every patient key, keeps the doctor's", async () => {
    fill();
    const { deleteMyData, getState } = await load();
    expect(await deleteMyData()).toBe(true);
    expect(sent).toEqual([{ url: "/api/session", method: "DELETE", auth: `Bearer ${PATIENT}` }]);
    expect([...saved.keys()]).toEqual([DOCTOR_KEY]);
    expect(getState()).toEqual(initialState());
  });

  test("offline: local data goes at once, the delete is retried, also after a reload", async () => {
    fill();
    online = false;
    const first = await load();
    const done = first.deleteMyData();
    expect([...saved.keys()].sort()).toEqual([DOCTOR_KEY, LEAVING]);
    expect(await done).toBe(false);
    vi.clearAllTimers();
    vi.resetModules();
    online = true;
    const { startSync } = await load();
    startSync();
    await tick();
    expect(sent.map((s) => s.method)).toEqual(["DELETE", "DELETE"]);
    expect([...saved.keys()]).toEqual([DOCTOR_KEY]);
  });

  test("retries without a reload, and keeps older pending deletes", async () => {
    fill();
    saved.set(LEAVING, JSON.stringify(["o".repeat(32)]));
    online = false;
    const { deleteMyData } = await load();
    await deleteMyData();
    expect(JSON.parse(saved.get(LEAVING)!)).toEqual(["o".repeat(32), PATIENT]);
    online = true;
    await tick(2000);
    expect([...saved.keys()]).toEqual([DOCTOR_KEY]);
  });

  test("with sync running, a pending invite is not used on the way out", async () => {
    fill();
    saved.delete(PENDING_KEY);
    const { startSync, deleteMyData } = await load();
    startSync();
    await tick();
    saved.set(PENDING_KEY, "i".repeat(32)); // written straight to storage, so nothing has woken the sync yet
    sent = [];
    await deleteMyData();
    await tick(60_000);
    expect(sent.map((x) => x.method)).toEqual(["DELETE"]);
    expect([...saved.keys()]).toEqual([DOCTOR_KEY]);
  });

  test("with sync running, an unsent change is not copied on the way out", async () => {
    fill();
    saved.delete(PENDING_KEY);
    online = false;
    const { startSync, deleteMyData } = await load();
    startSync();
    await tick();
    online = true;
    sent = [];
    await deleteMyData();
    await tick(60_000);
    expect(sent.map((s) => s.method)).toEqual(["DELETE"]);
    expect([...saved.keys()]).toEqual([DOCTOR_KEY]);
  });

  test("the starters request carries the token only when linked", async () => {
    const { requestStarters, setStored } = await load();
    await requestStarters([], null);
    setStored(LINK_KEY, link);
    await requestStarters([], null);
    expect(sent.map((s) => s.auth)).toEqual([undefined, `Bearer ${PATIENT}`]);
  });
});

describe("deletion status, which the patient screens follow", () => {
  const OLDER = "o".repeat(32);

  test("never connected: done at once, never deleting, and nothing is sent", async () => {
    const { deleteMyData, getDeletion } = await load();
    expect(getDeletion()).toBe("none");
    const result = deleteMyData();
    expect(getDeletion()).toBe("done");
    expect(await result).toBe(true);
    expect(sent).toEqual([]);
  });

  test("connected: deleting while the server is asked, then done", async () => {
    fill();
    const { deleteMyData, getDeletion } = await load();
    const result = deleteMyData();
    expect(getDeletion()).toBe("deleting");
    await result;
    expect(getDeletion()).toBe("done");
  });

  test("an older delete still waiting counts, also with no connection now", async () => {
    saved.set(LEAVING, JSON.stringify([OLDER]));
    const { deleteMyData, getDeletion } = await load();
    const result = deleteMyData();
    expect(getDeletion()).toBe("deleting");
    await result;
    expect(sent.map((s) => s.auth)).toEqual([`Bearer ${OLDER}`]);
  });

  test("server failing: waiting, and done only after the background retry succeeds", async () => {
    fill();
    broken = [PATIENT];
    const { deleteMyData, getDeletion } = await load();
    expect(await deleteMyData()).toBe(false);
    expect(getDeletion()).toBe("waiting");
    await tick(2000);
    expect(getDeletion()).toBe("waiting");
    broken = [];
    await tick(30_000);
    expect(getDeletion()).toBe("done");
  });

  test("two copies: waiting until both are gone", async () => {
    fill();
    saved.set(LEAVING, JSON.stringify([OLDER]));
    broken = [OLDER];
    const { deleteMyData, getDeletion } = await load();
    await deleteMyData();
    await tick(2000);
    expect(getDeletion()).toBe("waiting");
    broken = [];
    await tick(30_000);
    expect(getDeletion()).toBe("done");
  });

  test("offline: waiting with no request, then done when the connection returns", async () => {
    fill();
    vi.stubGlobal("navigator", { onLine: false });
    const { startSync, deleteMyData, getDeletion } = await load();
    startSync();
    await deleteMyData();
    expect(getDeletion()).toBe("waiting");
    expect(sent).toEqual([]);
    vi.stubGlobal("navigator", { onLine: true });
    window.dispatchEvent(new Event("online"));
    await tick();
    expect(getDeletion()).toBe("done");
  });

  test("another tab finishing the delete counts", async () => {
    fill();
    saved.delete(PENDING_KEY);
    broken = [PATIENT];
    const { startSync, deleteMyData, getDeletion } = await load();
    startSync();
    await deleteMyData();
    expect(getDeletion()).toBe("waiting");
    saved.delete(LEAVING);
    window.dispatchEvent(Object.assign(new Event("storage"), { key: LEAVING }));
    expect(getDeletion()).toBe("done");
  });

  test("Start again while waiting clears the status, and the delete still finishes", async () => {
    fill();
    broken = [PATIENT];
    const { deleteMyData, clearDeletion, getDeletion } = await load();
    await deleteMyData();
    clearDeletion();
    expect(getDeletion()).toBe("none");
    expect(JSON.parse(saved.get(LEAVING)!)).toEqual([PATIENT]);
    broken = [];
    sent = [];
    await tick(30_000);
    expect(sent.map((s) => s.method)).toEqual(["DELETE"]);
    expect(saved.has(LEAVING)).toBe(false);
    expect(getDeletion()).toBe("none");
  });

  test("an approval still being prepared can tell the data was deleted, with no doctor either", async () => {
    saved.set("kumusta:v3", JSON.stringify({ ...initialState(), consentAt: "x" }));
    const { connectionId, deleteMyData } = await load();
    const before = connectionId();
    await deleteMyData();
    expect(connectionId()).not.toBe(before);
  });

  test("a second call while the first is running changes nothing", async () => {
    fill();
    const { deleteMyData, getDeletion } = await load();
    const first = deleteMyData();
    const second = deleteMyData();
    expect(getDeletion()).toBe("deleting");
    expect(await Promise.all([first, second])).toEqual([true, true]);
    expect(sent.map((s) => s.method)).toEqual(["DELETE"]);
    expect(second).toBe(first);
  });
});
