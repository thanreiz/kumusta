import { afterEach, describe, expect, test, vi } from "vitest";
import { POST as invite } from "@/app/api/invite/route";
import { POST as join } from "@/app/api/join/route";
import { POST } from "@/app/api/starters/route";
import { shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import { initialState } from "@/lib/state";

const secrets = /\b(Bea|Paolo|Migs|Liza|Pasig|Kapitolyo|EDSA|BGC)\b/i;
const entries = toShared(shareable(initialState()));
let token: string | undefined;
const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/starters", {
      method: "POST",
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

/** The AI is only for a connected patient with the switch on. See ai-limits.test.ts. */
async function connect() {
  vi.stubEnv("KUMUSTA_STORE", "memory");
  vi.stubEnv("KUMUSTA_LIVE_AI", "on");
  const req = (body?: unknown) => new Request("http://localhost/api/x", { method: "POST", body: body ? JSON.stringify(body) : undefined });
  const made = await (await invite(req())).json();
  token = (await (await join(req({ invite: made.inviteToken }))).json()).patientToken;
}

const reply = (starters: unknown, stop_reason = "end_turn") =>
  new Response(
    JSON.stringify({
      id: "msg_1",
      type: "message",
      role: "assistant",
      model: "test",
      stop_reason,
      content: [{ type: "text", text: JSON.stringify({ starters }) }],
      usage: { input_tokens: 1, output_tokens: 1 },
    }),
    { headers: { "content-type": "application/json" } },
  );

const three = [1, 2, 3].map((n) => ({ text: `From the model ${n}`, source_ids: [entries[0].id] }));

async function fakeAi(response: () => Response) {
  await connect();
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key-not-real");
  const fetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
    void init;
    return response();
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => {
  token = undefined;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/starters", () => {
  test("no key: three fixed-rule starters", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const res = await post({ entries, topicId: null });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.mode).toBe("mock");
    expect(body.starters).toHaveLength(3);
  });

  test("bad input gets 400", async () => {
    for (const bad of ["{", { entries: "x" }, { entries: [{ id: 1 }] }, { entries: Array(101).fill(entries[0]) }, { entries, topicId: 5 }]) {
      expect((await post(bad)).status).toBe(400);
    }
  });

  test("no entries: no AI call", async () => {
    const fetch = await fakeAi(() => reply(three));
    expect((await (await post({ entries: [], topicId: null })).json()).starters).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("what leaves the server carries no names or places, even from raw input", async () => {
    const fetch = await fakeAi(() => reply(three));
    const raw = [{ ...entries[0], title: "Lunch with Bea", line: "kasama si Zyrelle sa Kapitolyo" }, ...entries.slice(1)];
    const body = await (await post({ entries: raw, topicId: null })).json();
    const sent = String(fetch.mock.calls[0][1]?.body);
    expect(sent).not.toMatch(secrets);
    expect(sent).not.toContain("Zyrelle");
    expect(body).toMatchObject({ mode: "ai" });
    expect(body.starters[0]).toEqual({ text: "From the model 1", sourceIds: [entries[0].id] });
  });

  test.each([
    ["two starters", () => reply(three.slice(0, 2))],
    ["an unknown source id", () => reply([three[0], three[1], { text: "x", source_ids: ["nope"] }])],
    ["no source id", () => reply([three[0], three[1], { text: "x", source_ids: [] }])],
    ["a refusal", () => reply(three, "refusal")],
    ["a server error", () => new Response("{}", { status: 500 })],
  ])("%s falls back to fixed rules", async (_name, response) => {
    await fakeAi(response);
    const body = await (await post({ entries, topicId: null })).json();
    expect(body.mode).toBe("mock");
    expect(body.starters).toHaveLength(3);
  });
});

describe("POST /api/starters limit", () => {
  const from = (ip: string) =>
    new Request("http://localhost/api/starters", { method: "POST", headers: { "x-real-ip": ip }, body: JSON.stringify({ entries, topicId: null }) });

  test("60 a minute per address, refused before the body is read", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    for (let i = 0; i < 60; i++) expect((await POST(from("203.0.113.1"))).status).toBe(200);
    const extra = from("203.0.113.1");
    const res = await POST(extra);
    expect(res.status).toBe(429);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(extra.bodyUsed).toBe(false);
    expect((await POST(from("203.0.113.2"))).status).toBe(200);
  });
});
