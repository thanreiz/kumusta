import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { GET as cleanup } from "@/app/api/cleanup/route";
import { POST as invite } from "@/app/api/invite/route";
import { POST as join } from "@/app/api/join/route";
import { POST } from "@/app/api/starters/route";
import { shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import { initialState } from "@/lib/state";

const entries = toShared(shareable(initialState()));
const three = [1, 2, 3].map((n) => ({ text: `From the model ${n}`, source_ids: [entries[0].id] }));
const modelReply = () =>
  new Response(
    JSON.stringify({ id: "m", type: "message", role: "assistant", model: "test", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ starters: three }) }], usage: { input_tokens: 1, output_tokens: 1 } }),
    { headers: { "content-type": "application/json" } },
  );

const req = (token?: string, body?: unknown) =>
  new Request("http://localhost/api/x", {
    method: "POST",
    // One address per patient, so the per-address limit stays out of the way.
    headers: { "x-real-ip": token ?? "local", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const ask = async (token?: string, body: unknown = { entries, topicId: null }) => (await (await POST(req(token, body))).json()) as { mode: string };
const connect = async () => {
  const made = await (await invite(req())).json();
  const joined = await (await join(req(undefined, { invite: made.inviteToken }))).json();
  return { doctor: made.doctorToken as string, patient: joined.patientToken as string };
};
const usage = () => (globalThis as { kumustaAiUsage?: Map<string, number> }).kumustaAiUsage;

const fetch = vi.fn<(url: unknown, init?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  usage()?.clear();
  vi.stubEnv("KUMUSTA_STORE", "memory");
  vi.stubEnv("KUMUSTA_LIVE_AI", "on");
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key-not-real");
  fetch.mockReset().mockImplementation(async () => modelReply());
  vi.stubGlobal("fetch", fetch);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("who may use the AI", () => {
  test("a connected patient", async () => {
    const c = await connect();
    expect((await ask(c.patient)).mode).toBe("ai");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("nobody else, and nothing is claimed", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const c = await connect();
    for (const token of [undefined, "short", "x".repeat(32), c.doctor]) expect((await ask(token)).mode).toBe("mock");
    for (const value of ["", "true", "off"]) {
      vi.stubEnv("KUMUSTA_LIVE_AI", value);
      expect((await ask(c.patient)).mode).toBe("mock");
    }
    vi.stubEnv("KUMUSTA_LIVE_AI", "on");
    vi.stubEnv("KUMUSTA_STORE", "");
    vi.stubEnv("SUPABASE_URL", "");
    expect((await ask(c.patient)).mode).toBe("mock");
    vi.stubEnv("KUMUSTA_STORE", "memory");
    vi.setSystemTime(Date.now() + 25 * 60 * 60 * 1000);
    expect((await ask(c.patient)).mode).toBe("mock");
    expect(fetch).not.toHaveBeenCalled();
    expect([...(usage()?.values() ?? [])]).toEqual([]);
  });
});

describe("limits", () => {
  test("five a session, even at the same moment", async () => {
    const c = await connect();
    const modes = (await Promise.all(Array.from({ length: 8 }, () => ask(c.patient)))).map((x) => x.mode);
    expect(modes.filter((m) => m === "ai")).toHaveLength(5);
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  test("a failed call still counts", async () => {
    const c = await connect();
    fetch.mockImplementation(async () => new Response("{}", { status: 500 }));
    for (let i = 0; i < 6; i++) expect((await ask(c.patient)).mode).toBe("mock");
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  test("a hundred a day across sessions, reset at Manila midnight, old days cleaned up", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2030-01-01T15:59:00Z")); // 23:59 in Manila
    for (let s = 0; s < 20; s++) {
      const c = await connect();
      for (let i = 0; i < 5; i++) expect((await ask(c.patient)).mode).toBe("ai");
    }
    const c = await connect();
    expect((await ask(c.patient)).mode).toBe("mock");
    expect(fetch).toHaveBeenCalledTimes(100);
    vi.setSystemTime(new Date("2030-01-01T16:01:00Z"));
    expect((await ask(c.patient)).mode).toBe("ai");
    await cleanup();
    expect([...usage()!.keys()]).toEqual(["2030-01-02"]);
  });
});

describe("Supabase", () => {
  const useSupabase = (answer: (url: string) => Response) => {
    vi.stubEnv("KUMUSTA_STORE", "");
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-key-not-real");
    fetch.mockImplementation(async (url) => (String(url).includes("supabase") ? answer(String(url)) : modelReply()));
  };
  const token = "t".repeat(32);

  test.each([
    ["a granted claim", () => Response.json(true), "ai"],
    ["a refused claim", () => Response.json(false), "mock"],
    ["a missing function", () => new Response("{}", { status: 404 }), "mock"],
  ])("%s", async (_name, answer, mode) => {
    useSupabase(answer);
    expect((await ask(token)).mode).toBe(mode);
    expect(String(fetch.mock.calls[0][0])).toContain("/rest/v1/rpc/claim_ai_call");
    expect(String(fetch.mock.calls[0][1]?.body)).not.toContain(token);
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toMatchObject({ p_session_limit: 5, p_day_limit: 100 });
  });

  test("a slow claim leaves the model only what is left of the time budget", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    useSupabase(() => {
      vi.setSystemTime(Date.now() + 11_500);
      return Response.json(true);
    });
    expect((await ask(token)).mode).toBe("mock");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("cleanup still removes sessions when the usage table is missing", async () => {
    useSupabase((url) => new Response(null, { status: url.includes("ai_usage") ? 404 : 204 }));
    expect(await (await cleanup()).json()).toEqual({ status: "ok" });
    expect(fetch.mock.calls.map((c) => String(c[0])).join()).toMatch(/sessions\?expires_at.*ai_usage\?day=lt/);
  });
});

describe("what the model gets", () => {
  const body = () => JSON.parse(String(fetch.mock.calls[0][1]?.body));

  test("capped, known fields only, marked topic kept", async () => {
    const c = await connect();
    const many = Array.from({ length: 100 }, (_, i) => ({ ...entries[0], id: `n${i}`, at: new Date(Date.UTC(2030, 0, 1, 0, i)).toISOString(), line: "tired ".repeat(100), about: "private" }));
    await ask(c.patient, { entries: many, topicId: "n0", about: "private words" });
    const text: string = body().messages[0].content;
    const content = JSON.parse(text);
    expect(content.check_ins.length).toBeLessThanOrEqual(30);
    expect(text.length).toBeLessThanOrEqual(8100);
    expect(content.check_ins.map((e: { id: string }) => e.id).slice(0, 2)).toEqual(["n0", "n99"]);
    expect(content.marked_topic_id).toBe("n0");
    expect(text).not.toContain("private");
    expect(body().max_tokens).toBe(2000);
  });

  test("ids and times cannot carry free text", async () => {
    const c = await connect();
    await ask(c.patient, { entries: [{ ...entries[0], id: "Zyrelle Kapitolyo" }, { ...entries[1], at: "with Zyrelle" }, entries[2]], topicId: "Zyrelle Kapitolyo" });
    expect(String(fetch.mock.calls[0][1]?.body)).not.toContain("Zyrelle");
  });
});
