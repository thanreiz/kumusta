import { beforeEach, describe, expect, test, vi } from "vitest";
import { DOCTOR_KEY, INBOX_KEY } from "@/lib/session-types";
import { initialState } from "@/lib/state";

const doctorToken = "d".repeat(32);
const inviteToken = "i".repeat(32);
const made = { status: "ok", doctorToken, inviteToken, expiresAt: "2026-01-02T00:00:00.000Z" };
const connected = { status: "connected", expiresAt: made.expiresAt, approval: null, alerts: [], requests: [] };

let saved: Map<string, string>;
const fetch = vi.fn();
const answer = (body: unknown) => fetch.mockResolvedValueOnce(Response.json(body));
const load = () => import("@/lib/care");

beforeEach(() => {
  vi.resetModules();
  fetch.mockReset();
  saved = new Map();
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("window", {
    addEventListener() {},
    removeEventListener() {},
    localStorage: {
      getItem: (k: string) => saved.get(k) ?? null,
      setItem: (k: string, v: string) => void saved.set(k, v),
      removeItem: (k: string) => void saved.delete(k),
    },
  });
});

describe("doctor client", () => {
  test("no session means no request", async () => {
    const c = await load();
    await c.poll();
    expect(fetch).not.toHaveBeenCalled();
  });

  test("an invite is kept, put in the demo inbox and sends no patient data", async () => {
    const c = await load();
    answer(made);
    expect(await c.createInvite()).toBe("ok");
    expect(JSON.parse(saved.get(DOCTOR_KEY)!)).toEqual({ doctorToken, inviteToken, expiresAt: made.expiresAt });
    expect(saved.get(INBOX_KEY)).toBe(inviteToken);
    expect(c.getCare().reply?.status).toBe("invited");
    expect(fetch.mock.calls[0][1].body).toBeUndefined();
  });

  test.each(["busy", "unavailable"])("invite %s keeps nothing", async (status) => {
    const c = await load();
    answer({ status });
    expect(await c.createInvite()).toBe(status);
    expect(saved.size).toBe(0);
  });

  test("a failure keeps the last good reply as stale, and ended stops polling", async () => {
    saved.set(DOCTOR_KEY, JSON.stringify({ doctorToken, inviteToken, expiresAt: made.expiresAt }));
    const c = await load();
    answer(connected);
    await c.poll();
    answer({ status: "unavailable" });
    await c.poll();
    expect(c.getCare()).toMatchObject({ reply: connected, stale: true });
    fetch.mockRejectedValueOnce(new Error("offline"));
    await c.poll();
    expect(c.getCare()).toMatchObject({ reply: connected, stale: true });
    answer({ status: "ended" });
    await c.poll();
    expect(c.getCare()).toMatchObject({ reply: null, ended: true, stale: false });
    await c.poll();
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  test("one request at a time, and a late reply for a cancelled invite is dropped", async () => {
    const c = await load();
    answer(made);
    await c.createInvite();
    let finish: (r: Response) => void = () => {};
    fetch.mockReturnValueOnce(new Promise<Response>((r) => (finish = r)));
    const slow = c.poll();
    await c.poll();
    expect(fetch).toHaveBeenCalledTimes(2);
    answer({ status: "ended" });
    expect(await c.cancelInvite()).toBe(true);
    finish(Response.json(connected));
    await slow;
    expect(c.getCare()).toMatchObject({ session: null, reply: null });
    expect(saved.size).toBe(0);
  });

  test("a failed cancel keeps the session", async () => {
    const c = await load();
    answer(made);
    await c.createInvite();
    answer({ status: "unavailable" });
    expect(await c.cancelInvite()).toBe(false);
    expect(c.getCare().session?.doctorToken).toBe(doctorToken);
  });

  test("blocked storage still works for this visit", async () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new Error("blocked");
      },
    });
    const c = await load();
    answer(made);
    expect(await c.createInvite()).toBe("ok");
    expect(c.getCare().session?.inviteToken).toBe(inviteToken);
    // leaving the doctor page and coming back must not lose it
    vi.stubGlobal("document", { visibilityState: "hidden", addEventListener() {}, removeEventListener() {} });
    Object.assign(window, { addEventListener() {}, removeEventListener() {} });
    c.subscribe(() => {})();
    c.subscribe(() => {})();
    expect(c.getCare().session?.inviteToken).toBe(inviteToken);
  });

  const approval = { at: "2026-01-01T00:00:00Z", entries: [], starters: [], scores: [], topicId: null, removedCount: 0, about: "" };
  const entries = [{ eventId: "e1", tap: "okay", at: "2026-01-01T00:00:00Z" }];
  const patient = () => saved.set("kumusta:v3", JSON.stringify({ ...initialState(), consentAt: "2026-01-01T00:00:00Z", entries, approval }));

  test("notes that were ready and are gone are told apart from notes never sent", async () => {
    const c = await load();
    answer(made);
    await c.createInvite();
    answer(connected);
    await c.poll();
    expect(c.getCare().session?.ready).toBeUndefined();
    answer({ ...connected, status: "ready", approval });
    await c.poll();
    answer(connected);
    await c.poll();
    expect(c.getCare().session?.ready).toBe(true);
    expect(JSON.parse(saved.get(DOCTOR_KEY)!).ready).toBe(true); // also after a reload
  });

  test("finishing deletes the session, this browser's approval and the marks, and keeps the check-ins", async () => {
    patient();
    saved.set("kumusta:talked:v1", "x");
    const c = await load();
    const { getState } = await import("@/lib/store");
    answer(made);
    await c.createInvite();
    answer({ status: "ended" });
    expect(await c.finishConsult()).toBe(true);
    expect(fetch.mock.calls.at(-1)![1].method).toBe("DELETE");
    expect(c.getCare()).toMatchObject({ session: null, reply: null, finished: true });
    expect(saved.has(DOCTOR_KEY)).toBe(false);
    expect(saved.has("kumusta:talked:v1")).toBe(false);
    expect(getState().approval).toBeNull();
    expect(getState().entries).toHaveLength(1);
    answer(made);
    await c.createInvite();
    expect(c.getCare().finished).toBe(false);
  });

  test("a finish the server never got deletes nothing", async () => {
    patient();
    const c = await load();
    const { getState } = await import("@/lib/store");
    answer(made);
    await c.createInvite();
    fetch.mockRejectedValueOnce(new Error("offline"));
    expect(await c.finishConsult()).toBe(false);
    expect(c.getCare()).toMatchObject({ finished: false });
    expect(c.getCare().session?.doctorToken).toBe(doctorToken);
    expect(getState().approval).not.toBeNull();
  });

  test("on one device with no session, finishing only clears the approval", async () => {
    patient();
    const c = await load();
    const { getState } = await import("@/lib/store");
    expect(await c.finishConsult()).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    expect(getState().approval).toBeNull();
    expect(c.getCare().finished).toBe(true);
    // My notes must not say Ana took it back.
    const { getSyncStatus } = await import("@/lib/sync");
    expect(getSyncStatus().ended).toBe(true);
    const { update } = await import("@/lib/store");
    update((s) => ({ ...s, approval }));
    expect(c.getCare().finished).toBe(false);
  });

  test("finishing on a browser that holds no approval marks nothing", async () => {
    const c = await load();
    expect(await c.finishConsult()).toBe(true);
    const { getSyncStatus } = await import("@/lib/sync");
    expect(getSyncStatus().ended).toBeUndefined();
  });

  test("after finishing, nothing reads as taken back, even if the notes were already changed", async () => {
    saved.set("kumusta:v3", JSON.stringify({ ...initialState(), consentAt: "2026-01-01T00:00:00Z", entries, approval: null, everSent: true }));
    const c = await load();
    const { getState } = await import("@/lib/store");
    expect(await c.finishConsult()).toBe(true);
    expect(getState().everSent).toBe(false);
    const { getSyncStatus } = await import("@/lib/sync");
    expect(getSyncStatus().ended).toBe(true);
  });
});
