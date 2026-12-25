import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { GET as care } from "@/app/api/care/route";
import { GET as cleanup } from "@/app/api/cleanup/route";
import { DELETE as cancel, POST as invite } from "@/app/api/invite/route";
import { POST as preview } from "@/app/api/join/preview/route";
import { POST as join } from "@/app/api/join/route";
import { DELETE as leave, PUT as save } from "@/app/api/session/route";
import { swapped } from "@/lib/deidentify";
import { approve, shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import { TOKEN, type Snapshot } from "@/lib/session-types";
import { makeStarters } from "@/lib/starters";
import { initialState } from "@/lib/state";

const req = (method: string, token?: string, body?: unknown) =>
  new Request("http://localhost/api/x", {
    method,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
const json = async (r: Response | Promise<Response>) => (await r).json();

const state = initialState();
const shared = toShared(shareable(state));
const approval = approve(state, makeStarters(shared, null)).approval!;
const snap = (over: Partial<Snapshot> = {}): Snapshot => ({ rev: 1, approval, alerts: [], requests: [], ...over });

const connect = async () => {
  const made = await json(invite(req("POST")));
  const joined = await json(join(req("POST", undefined, { invite: made.inviteToken })));
  return { doctor: made.doctorToken as string, invite: made.inviteToken as string, patient: joined.patientToken as string };
};

beforeEach(() => vi.stubEnv("KUMUSTA_STORE", "memory"));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("connecting", () => {
  test("invite, preview, join, connected", async () => {
    const made = await json(invite(req("POST")));
    expect(made.doctorToken).toMatch(TOKEN);
    expect(made.inviteToken).toMatch(TOKEN);
    expect(await json(care(req("GET", made.doctorToken)))).toMatchObject({ status: "invited", approval: null });
    expect(await json(preview(req("POST", undefined, { invite: made.inviteToken })))).toEqual({ status: "ok", doctor: "Dr. Lim", patient: "Ana" });
    const joined = await json(join(req("POST", undefined, { invite: made.inviteToken })));
    expect(joined).toMatchObject({ status: "ok", doctor: "Dr. Lim" });
    expect(await json(care(req("GET", made.doctorToken)))).toMatchObject({ status: "connected", approval: null });
  });

  test("an invite works once, even when used twice at the same moment", async () => {
    const made = await json(invite(req("POST")));
    const both = await Promise.all([1, 2].map(() => json(join(req("POST", undefined, { invite: made.inviteToken })))));
    expect(both.map((x) => x.status).sort()).toEqual(["ended", "ok"]);
    expect(await json(preview(req("POST", undefined, { invite: made.inviteToken })))).toEqual({ status: "ended" });
  });

  test("cancelled and unknown invites are ended", async () => {
    const made = await json(invite(req("POST")));
    await cancel(req("DELETE", made.doctorToken));
    expect(await json(join(req("POST", undefined, { invite: made.inviteToken })))).toEqual({ status: "ended" });
    expect(await json(join(req("POST", undefined, { invite: "x".repeat(32) })))).toEqual({ status: "ended" });
  });

  test("everything ends after 24 hours of real time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const c = await connect();
    vi.setSystemTime(Date.now() + 24 * 60 * 60 * 1000 + 1000);
    expect(await json(care(req("GET", c.doctor)))).toEqual({ status: "ended" });
    expect(await json(save(req("PUT", c.patient, snap())))).toEqual({ status: "ended" });
  });
});

describe("limits and cleanup", () => {
  test("too many joins is a retry, so a valid invite is not thrown away", async () => {
    const made = await json(invite(req("POST")));
    const from = () => new Request("http://localhost/api/x", { method: "POST", headers: { "x-real-ip": "10.0.0.9" }, body: JSON.stringify({ invite: made.inviteToken }) });
    for (let i = 0; i < 120; i++) await preview(from());
    expect(await json(preview(from()))).toEqual({ status: "unavailable" });
    expect(await json(join(from()))).toEqual({ status: "unavailable" });
  });

  test("cleanup deletes expired sessions and keeps live ones", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const old = await connect();
    const start = Date.now();
    vi.setSystemTime(start + 24 * 60 * 60 * 1000 + 1000);
    const live = await connect();
    expect(await json(cleanup())).toEqual({ status: "ok" });
    vi.setSystemTime(start); // the old one would be readable again if it still existed
    expect(await json(care(req("GET", old.doctor)))).toEqual({ status: "ended" });
    expect(await json(care(req("GET", live.doctor)))).toMatchObject({ status: "connected" });
  });
});

describe("what the doctor sees", () => {
  test("questionnaire totals are sent, never single answers", async () => {
    const c = await connect();
    expect(approval.scores.length).toBeGreaterThan(0);
    const raw = { ...approval, scores: approval.scores.map((s) => ({ ...s, answers: [1, 1] })) };
    await save(req("PUT", c.patient, snap({ approval: raw as never })));
    const seen = await json(care(req("GET", c.doctor)));
    expect(seen.approval.scores).toEqual(approval.scores);
    expect(JSON.stringify([seen, approval])).not.toContain("answers");
  });

  test("approved notes appear, a withdrawal closes them, a late copy cannot reopen them", async () => {
    const c = await connect();
    expect(await json(save(req("PUT", c.patient, snap({ rev: 1 }))))).toEqual({ status: "saved", rev: 1 });
    expect(await json(care(req("GET", c.doctor)))).toMatchObject({ status: "ready", approval });
    expect(await json(save(req("PUT", c.patient, snap({ rev: 3, approval: null }))))).toEqual({ status: "saved", rev: 3 });
    expect(await json(save(req("PUT", c.patient, snap({ rev: 2 }))))).toEqual({ status: "stale", rev: 3 });
    expect(await json(care(req("GET", c.doctor)))).toMatchObject({ status: "connected", approval: null });
  });

  test("alerts carry event and time only", async () => {
    const c = await connect();
    const log = { at: state.now, eventId: "e07", line: "secret words" };
    await save(req("PUT", c.patient, snap({ approval: null, alerts: [log] })));
    const seen = await json(care(req("GET", c.doctor)));
    expect(seen.alerts).toEqual([{ at: state.now, eventId: "e07" }]);
  });

  test("names in raw input are swapped again, unknown fields are dropped", async () => {
    const c = await connect();
    const raw = { ...approval, secret: "x", entries: approval.entries.map((e, i) => (i ? e : { ...e, line: "kasama si Zyrelle sa Kapitolyo", raw: "x" })) };
    await save(req("PUT", c.patient, snap({ approval: raw as never })));
    const text = JSON.stringify(await json(care(req("GET", c.doctor))));
    expect(text).not.toMatch(/Zyrelle|Kapitolyo|"secret"|"raw"/);
  });

  test("own words are swapped again, and notes approved before the field existed still work", async () => {
    const c = await connect();
    await save(req("PUT", c.patient, snap({ approval: { ...approval, about: "Mahirap kasama si Zyrelle" } })));
    expect((await json(care(req("GET", c.doctor)))).approval.about).not.toContain("Zyrelle");
    const old: Partial<typeof approval> = { ...approval };
    delete old.about;
    expect(await json(save(req("PUT", c.patient, snap({ rev: 2, approval: old as never }))))).toEqual({ status: "saved", rev: 2 });
    expect((await save(req("PUT", c.patient, snap({ rev: 3, approval: { ...approval, about: 5 } as never })))).status).toBe(400);
  });

  test("swapping twice changes nothing, so the doctor sees what was approved", () => {
    for (const e of shared) {
      expect(swapped(e.line)).toBe(e.line);
      expect(swapped(e.title)).toBe(e.title);
    }
  });

  test("leaving ends the doctor's view", async () => {
    const c = await connect();
    await leave(req("DELETE", c.patient));
    expect(await json(care(req("GET", c.doctor)))).toEqual({ status: "ended" });
  });
});

describe("tokens and bad input", () => {
  test("the doctor and invite tokens cannot write, the patient token cannot read or cancel", async () => {
    const c = await connect();
    for (const t of [c.doctor, c.invite]) expect(await json(save(req("PUT", t, snap())))).toEqual({ status: "ended" });
    await leave(req("DELETE", c.doctor));
    await cancel(req("DELETE", c.patient));
    expect(await json(care(req("GET", c.patient)))).toEqual({ status: "ended" });
    expect(await json(care(req("GET", c.doctor)))).toMatchObject({ status: "connected" });
  });

  test("missing or malformed tokens and bodies get 400", async () => {
    const c = await connect();
    for (const r of [care(req("GET")), care(req("GET", "short")), leave(req("DELETE")), cancel(req("DELETE")), save(req("PUT", undefined, snap()))]) expect((await r).status).toBe(400);
    for (const bad of ["{", {}, { invite: 5 }, { invite: "short" }]) {
      expect((await join(req("POST", undefined, bad))).status).toBe(400);
      expect((await preview(req("POST", undefined, bad))).status).toBe(400);
    }
    const entry = approval.entries[0];
    const badSnaps = [
      "{", "null", [], snap({ rev: -1 }), snap({ rev: 1.5 }), { ...snap(), approval: undefined },
      snap({ approval: { ...approval, entries: [{ ...entry, tap: "bad" }] } as never }),
      snap({ approval: { ...approval, entries: Array(101).fill(entry) } }),
      snap({ approval: { ...approval, starters: [{ text: "x", sourceIds: ["nope"] }] } }),
      snap({ approval: { ...approval, scores: [{ id: "a", at: state.now, form: 2, total: 7 }] } }),
      snap({ alerts: Array(51).fill({ at: state.now, eventId: "e07" }) }), snap({ alerts: [{ at: 1 }] as never }), "x".repeat(200_001),
    ];
    for (const bad of badSnaps) expect((await save(req("PUT", c.patient, bad))).status).toBe(400);
  });

  test("no store configured: unavailable, never a silent memory fallback", async () => {
    vi.stubEnv("KUMUSTA_STORE", "");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(await json(invite(req("POST")))).toEqual({ status: "unavailable" });
    expect(await json(care(req("GET", "x".repeat(32))))).toEqual({ status: "unavailable" });
  });

  test("a failing Supabase is unavailable, and tokens reach it only as hashes", async () => {
    vi.stubEnv("KUMUSTA_STORE", "");
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-key-not-real");
    const fetch = vi.fn(async (...args: unknown[]) => (void args, new Response("{}", { status: 500 })));
    vi.stubGlobal("fetch", fetch);
    const token = "t".repeat(32);
    const res = await care(req("GET", token));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "unavailable" });
    expect(fetch).toHaveBeenCalled();
    expect(JSON.stringify(fetch.mock.calls)).not.toContain(token);
  });
});
