// The patient client against the real routes, with faults injected into the network between them.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { GET as care } from "@/app/api/care/route";
import { GET as cleanup } from "@/app/api/cleanup/route";
import { DELETE as cancel, POST as invite } from "@/app/api/invite/route";
import { POST as join } from "@/app/api/join/route";
import { DELETE as leaveRoute, PUT as save } from "@/app/api/session/route";
import { approve, removeEntry, setAbout, shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import { raise } from "@/lib/safety";
import { LINK_KEY, PENDING_KEY, TOKEN } from "@/lib/session-types";
import { makeStarters } from "@/lib/starters";
import { initialState, type AppState } from "@/lib/state";
import { clip } from "@/lib/deidentify";

type Net = (url: string, method: string, real: () => Promise<Response>) => Promise<Response>;

let saved: Map<string, string>;
let net: Net;
let joins: { invite: string; patientToken: string }[];

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.stubEnv("KUMUSTA_STORE", "memory");
  (globalThis as { kumustaSessions?: unknown }).kumustaSessions = undefined;
  saved = new Map();
  joins = [];
  net = (_url, _method, real) => real();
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
    const real = () => {
      const request = new Request(`http://x${url}`, { method: init.method, headers: init.headers, body: init.body });
      if (url === "/api/join") return join(request);
      return init.method === "PUT" ? save(request) : leaveRoute(request);
    };
    if (url === "/api/join") joins.push(JSON.parse(init.body as string));
    return net(url, init.method!, real);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const settle = async () => {
  for (let i = 0; i < 100; i++) {
    await new Promise((r) => setImmediate(r));
    await tick();
  }
};
const wait = async (ms: number) => {
  await tick(ms);
  await settle();
};

const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
const made = async () => (await invite(new Request("http://x", { method: "POST" }))).json() as Promise<{ doctorToken: string; inviteToken: string }>;
const seen = async (token: string) => (await care(new Request("http://x", { headers: bearer(token) }))).json();
const rawJoin = async (body: unknown) => join(new Request("http://x", { method: "POST", body: JSON.stringify(body) }));
const joined = async (body: unknown) => (await rawJoin(body)).json();

async function load(state: Partial<AppState> = {}) {
  if (!saved.has("kumusta:v3")) saved.set("kumusta:v3", JSON.stringify({ ...initialState(), consentAt: "x", quiet: "nothing", about: "", ...state }));
  return { ...(await import("@/lib/store")), ...(await import("@/lib/sync")) };
}
type Client = Awaited<ReturnType<typeof load>>;

const approveNow = (s: AppState) => approve(s, makeStarters(toShared(shareable(s)), s.topicId));
const alert = (s: AppState) => raise(s, "serious", "phq");
const link = () => JSON.parse(saved.get(LINK_KEY) ?? "null");

async function connected() {
  const doctor = await made();
  saved.set(PENDING_KEY, doctor.inviteToken);
  const app = await load();
  app.startSync();
  await settle();
  return { app, doctor };
}

/** The request reaches the server, its reply does not reach the browser. */
function loseReply(url: string, method: string, times = 1) {
  net = async (u, m, real) => {
    const response = await real();
    if (u === url && m === method && times-- > 0) throw new Error("timeout");
    return response;
  };
}
const offline = () => void (net = () => Promise.reject(new Error("offline")));
const online = () => void (net = (_u, _m, real) => real());

/** Holds the next join before it reaches the server. */
function holdJoin() {
  let release = () => {};
  let held = false;
  net = async (u, _m, real) => {
    if (u !== "/api/join" || held) return real();
    held = true;
    await new Promise<void>((r) => (release = r));
    return real();
  };
  return () => release();
}

describe("a save whose reply is lost", () => {
  test("a removed note is still taken back from the doctor", async () => {
    const { app, doctor } = await connected();
    loseReply("/api/session", "PUT");
    app.update(approveNow);
    await settle();
    expect((await seen(doctor.doctorToken)).status).toBe("ready");
    const id = app.getState().approval!.entries[0].id;
    app.update((s) => removeEntry(s, id));
    await settle();
    await wait(60_000);
    expect(await seen(doctor.doctorToken)).toMatchObject({ status: "connected", approval: null });
  });
});

describe("joining again after a lost reply", () => {
  test("the retry connects with the same token", async () => {
    const doctor = await made();
    saved.set(PENDING_KEY, doctor.inviteToken);
    loseReply("/api/join", "POST");
    const app = await load();
    app.startSync();
    await settle();
    expect(app.getSyncStatus()).toEqual({ waiting: true, failed: false });
    await wait(2000);
    expect(joins).toHaveLength(2);
    expect(joins[0].patientToken).toMatch(TOKEN);
    expect(joins[1]).toEqual(joins[0]);
    expect(link().token).toBe(joins[0].patientToken);
    expect(saved.has(PENDING_KEY)).toBe(false);
    expect(app.getSyncStatus()).toEqual({ waiting: false, failed: false });
    expect((await seen(doctor.doctorToken)).status).toBe("connected");
    expect([...saved.values()].join()).not.toContain(doctor.inviteToken);
  });

  test("after a reload too", async () => {
    const doctor = await made();
    saved.set(PENDING_KEY, doctor.inviteToken);
    loseReply("/api/join", "POST");
    (await load()).startSync();
    await settle();
    vi.clearAllTimers();
    vi.resetModules();
    (await load()).startSync();
    await settle();
    expect(link().token).toBe(joins[0].patientToken);
  });

  test("only the same token may repeat a join, and two different ones give one winner", async () => {
    const doctor = await made();
    const [a, b] = ["a".repeat(32), "b".repeat(32)];
    const body = (patientToken: string) => ({ invite: doctor.inviteToken, patientToken });
    const both = await Promise.all([joined(body(a)), joined(body(b))]);
    expect(both.map((x) => x.status).sort()).toEqual(["ended", "ok"]);
    const winner = both[0].status === "ok" ? a : b;
    expect(await joined(body(winner))).toMatchObject({ status: "ok", patientToken: winner });
    expect(await joined(body("c".repeat(32)))).toEqual({ status: "ended" });
    expect(await joined({ invite: doctor.inviteToken })).toEqual({ status: "ended" });
  });

  test("the same join sent twice at once succeeds twice", async () => {
    const doctor = await made();
    const body = { invite: doctor.inviteToken, patientToken: "a".repeat(32) };
    const both = await Promise.all([joined(body), joined(body)]);
    expect(both.map((x) => x.status)).toEqual(["ok", "ok"]);
  });

  test("a repeat after the doctor cancels or the day ends is ended", async () => {
    const first = await made();
    const second = await made();
    const a = { invite: first.inviteToken, patientToken: "a".repeat(32) };
    const b = { invite: second.inviteToken, patientToken: "b".repeat(32) };
    await joined(a);
    await joined(b);
    await cancel(new Request("http://x", { method: "DELETE", headers: bearer(first.doctorToken) }));
    expect(await joined(a)).toEqual({ status: "ended" });
    vi.setSystemTime(Date.now() + 24 * 60 * 60 * 1000 + 1000);
    expect(await joined(b)).toEqual({ status: "ended" });
  });

  test("a badly formed patient token is refused and the invite stays unused", async () => {
    const doctor = await made();
    for (const patientToken of [5, null, "", "short", "a".repeat(33), `${"a".repeat(31)}!`, ["a".repeat(32)], doctor.inviteToken]) {
      expect((await rawJoin({ invite: doctor.inviteToken, patientToken })).status).toBe(400);
    }
    expect((await seen(doctor.doctorToken)).status).toBe("invited");
  });

  const exits: [string, (app: Client) => unknown][] = [
    ["leaving", (app) => app.leave()],
    ["deleting my data", (app) => app.deleteMyData()],
    ["declining", (app) => app.setStored(PENDING_KEY, null)],
  ];

  test.each(exits)("%s after a lost reply deletes the server row", async (_name, exit) => {
    const doctor = await made();
    saved.set(PENDING_KEY, doctor.inviteToken);
    loseReply("/api/join", "POST");
    const app = await load();
    app.startSync();
    await settle();
    exit(app);
    await settle();
    await wait(60_000);
    expect(await seen(doctor.doctorToken)).toEqual({ status: "ended" });
    expect(link()).toBeNull();
    expect([...saved.values()].join()).not.toContain(joins[0].patientToken);
  });

  test.each(exits)("%s while the join is still on its way deletes the server row", async (_name, exit) => {
    const doctor = await made();
    saved.set(PENDING_KEY, doctor.inviteToken);
    const release = holdJoin();
    const app = await load();
    app.startSync();
    await settle();
    exit(app);
    await settle();
    release();
    await settle();
    await wait(60_000);
    expect(await seen(doctor.doctorToken)).toEqual({ status: "ended" });
    expect(link()).toBeNull();
  });

  test.each(exits.slice(0, 2))("a late reply cannot bring back a session ended by %s, even with the invite accepted again", async (_name, exit) => {
    const doctor = await made();
    saved.set(PENDING_KEY, doctor.inviteToken);
    let release = () => {};
    let held = false;
    const puts: string[] = [];
    net = async (u, m, real) => {
      if (m === "PUT") puts.push(u);
      const response = await real();
      if (u === "/api/join" && !held) {
        held = true;
        await new Promise<void>((r) => (release = r));
      }
      return response;
    };
    const app = await load();
    app.startSync();
    await settle();
    exit(app);
    await settle();
    app.setStored(PENDING_KEY, doctor.inviteToken);
    app.update((s) => ({ ...s, consentAt: s.now }));
    await settle();
    release();
    await settle();
    await wait(60_000);
    expect(link()).toBeNull();
    expect(puts).toEqual([]);
    expect(await seen(doctor.doctorToken)).toEqual({ status: "ended" });
  });

  test("deleting offline is finished after a reload", async () => {
    const doctor = await made();
    saved.set(PENDING_KEY, doctor.inviteToken);
    loseReply("/api/join", "POST");
    const app = await load();
    app.startSync();
    await settle();
    offline();
    expect(await app.deleteMyData()).toBe(false);
    vi.clearAllTimers();
    vi.resetModules();
    online();
    (await load()).startSync();
    await settle();
    expect(await seen(doctor.doctorToken)).toEqual({ status: "ended" });
  });

  test("a newer invite deletes the session the older one may have made", async () => {
    const older = await made();
    const newer = await made();
    saved.set(PENDING_KEY, older.inviteToken);
    loseReply("/api/join", "POST");
    const app = await load();
    app.startSync();
    await settle();
    app.setStored(PENDING_KEY, newer.inviteToken);
    await settle();
    await wait(60_000);
    expect(await seen(older.doctorToken)).toEqual({ status: "ended" });
    expect((await seen(newer.doctorToken)).status).toBe("connected");
    expect(link().token).toBe(joins.find((j) => j.invite === newer.inviteToken)!.patientToken);
  });

  test("a second tab finishing the same join does not delete the connection", async () => {
    const doctor = await made();
    saved.set(PENDING_KEY, doctor.inviteToken);
    const release = holdJoin();
    const first = await load();
    first.startSync();
    await settle();
    vi.resetModules();
    const second = await load();
    second.startSync();
    await settle();
    release();
    await settle();
    await wait(60_000);
    expect((await seen(doctor.doctorToken)).status).toBe("connected");
    expect(link().token).toBe(joins[0].patientToken);
  });
});

describe("an approval belongs to one connection", () => {
  test("notes approved before connecting are not sent on accept", async () => {
    const app = await load();
    app.update(approveNow);
    app.startSync();
    const doctor = await made();
    app.setStored(PENDING_KEY, doctor.inviteToken);
    await settle();
    expect(app.getState().approval).toBeNull();
    expect(await seen(doctor.doctorToken)).toMatchObject({ status: "connected", approval: null });
  });

  test("notes approved for one doctor are not sent to the next", async () => {
    const { app } = await connected();
    app.update(approveNow);
    await settle();
    const next = await made();
    app.setStored(PENDING_KEY, next.inviteToken);
    await settle();
    expect(app.getState().approval).toBeNull();
    expect(await seen(next.doctorToken)).toMatchObject({ status: "connected", approval: null });
  });

  test("approved for the old doctor while the new join waits: still not sent to the new one", async () => {
    const { app } = await connected();
    const next = await made();
    net = async (u, _m, real) => (u === "/api/join" ? Response.json({ status: "unavailable" }) : real());
    app.setStored(PENDING_KEY, next.inviteToken);
    await settle();
    app.update(approveNow);
    await settle();
    online();
    await wait(60_000);
    expect(await seen(next.doctorToken)).toMatchObject({ status: "connected", approval: null });
  });

  test("approved after accepting, while offline, is sent once connected", async () => {
    const doctor = await made();
    saved.set(PENDING_KEY, doctor.inviteToken);
    offline();
    const app = await load();
    app.startSync();
    await settle();
    app.update(approveNow);
    await settle();
    online();
    await wait(60_000);
    expect((await seen(doctor.doctorToken)).status).toBe("ready");
  });
});

describe("text that grows when names are swapped", () => {
  const about = ("x" + ",B".repeat(200)).slice(0, 280);

  test("is shortened, so later alerts still arrive", async () => {
    const { app, doctor } = await connected();
    app.update((s) => approveNow(setAbout(s, about)));
    await settle();
    app.update(alert);
    await settle();
    const reply = await seen(doctor.doctorToken);
    expect(reply.status).toBe("ready");
    expect(reply.alerts).toHaveLength(1);
    expect(reply.approval.about).toBe(app.getState().approval!.about);
    expect(reply.approval.about.length).toBeLessThanOrEqual(840);
    expect(reply.approval.about).not.toMatch(/B/);
  });

  test("an approval saved too long by an earlier version is shortened by the server", async () => {
    const { app, doctor } = await connected();
    const long = "a friend, ".repeat(130);
    app.update((s) => {
      const approved = approveNow(s);
      const [first, ...rest] = approved.approval!.entries;
      const approval = { ...approved.approval!, about: long, entries: [{ ...first, line: long }, ...rest], starters: [{ text: long, sourceIds: [first.id] }] };
      return { ...approved, approval };
    });
    await settle();
    const { approval } = await seen(doctor.doctorToken);
    expect(approval.about.length).toBeLessThanOrEqual(840);
    expect(approval.entries[0].line.length).toBeLessThanOrEqual(840);
    expect(approval.starters[0].text.length).toBeLessThanOrEqual(1000);
  });

  test("starters built from long lines stay within the server's limit", () => {
    const line = "word ".repeat(168);
    const starters = makeStarters([{ id: "e01", title: "t".repeat(200), tap: "hard", line, at: initialState().now }], "e01");
    for (const s of starters) expect(s.text.length).toBeLessThanOrEqual(1000);
  });

  test("oversized raw input is still refused", async () => {
    const doctor = await made();
    const patientToken = "a".repeat(32);
    await joined({ invite: doctor.inviteToken, patientToken });
    const approval = approveNow(initialState()).approval!;
    const put = (over: object) =>
      save(new Request("http://x", { method: "PUT", headers: bearer(patientToken), body: JSON.stringify({ rev: 1, alerts: [], requests: [], approval: { ...approval, ...over } }) }));
    expect((await put({ about: "a".repeat(2521) })).status).toBe(400);
    expect((await put({ entries: [{ ...approval.entries[0], line: "a".repeat(2521) }] })).status).toBe(400);
  });

  test("the cut falls between words and never splits an emoji", () => {
    expect(clip("short", 10)).toBe("short");
    expect(clip("one two three", 9)).toBe("one two");
    expect(clip("one two three", 7)).toBe("one two");
    expect(clip("abc😀def", 4)).toBe("abc");
    expect(clip("abc😀def", 5)).toBe("abc😀");
  });
});

describe("a new invite that keeps failing", () => {
  test("the current doctor still gets copies and alerts, pending deletes finish, and the join backs off", async () => {
    const { app, doctor } = await connected();
    const old = "o".repeat(32);
    saved.set("kumusta:leaving:v1", JSON.stringify([old]));
    const deleted: string[] = [];
    net = async (u, m, real) => {
      if (u === "/api/join") return Response.json({ status: "unavailable" });
      if (m === "DELETE") deleted.push(u);
      return real();
    };
    joins = [];
    app.setStored(PENDING_KEY, "z".repeat(32));
    await settle();
    expect(deleted).toHaveLength(1);
    expect(saved.has("kumusta:leaving:v1")).toBe(false);
    app.update(alert);
    await settle();
    expect((await seen(doctor.doctorToken)).alerts).toHaveLength(1);
    expect(app.getSyncStatus().waiting).toBe(true);
    const before = joins.length;
    await wait(120_000);
    expect(joins.length).toBeGreaterThan(before);
    expect(joins.length).toBeLessThan(before + 12);
  });

  test("a join that hangs does not hold up an alert already waiting", async () => {
    const { app, doctor } = await connected();
    offline();
    app.update(alert);
    await settle();
    net = (u, _m, real) => (u === "/api/join" ? new Promise(() => {}) : real());
    app.setStored(PENDING_KEY, "z".repeat(32));
    await settle();
    expect((await seen(doctor.doctorToken)).alerts).toHaveLength(1);
  });
});

describe("the daily cleanup", () => {
  test("says 503 when the store fails or is missing", async () => {
    expect((await cleanup()).status).toBe(200);
    vi.stubEnv("KUMUSTA_STORE", "");
    vi.stubEnv("SUPABASE_URL", "");
    expect((await cleanup()).status).toBe(503);
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-key-not-real");
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 500 }));
    const failed = await cleanup();
    expect(failed.status).toBe(503);
    expect(await failed.json()).toEqual({ status: "unavailable" });
  });
});
