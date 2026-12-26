import { afterEach, describe, expect, test, vi } from "vitest";
import { shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import { requestStarters } from "@/lib/request-starters";
import { makeStarters } from "@/lib/starters";
import { initialState } from "@/lib/state";

const entries = toShared(shareable(initialState()));
const fixed = makeStarters(entries, null);
const good = { text: "From the server", sourceIds: [entries[0].id] };
const answer = (make: () => Response) => vi.stubGlobal("fetch", async () => make());
const starters = (value: unknown) => () => Response.json({ starters: value });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("requestStarters", () => {
  test("a well-formed reply is used", async () => {
    answer(starters([good]));
    expect(await requestStarters(entries, null)).toEqual([good]);
  });

  test.each([
    ["over the limit", () => Response.json({ error: "Too many requests" }, { status: 429 })],
    ["not JSON", () => new Response("<html>")],
    ["null", () => Response.json(null)],
    ["no starters", () => Response.json({})],
    ["starters not an array", starters("x")],
    ["a null starter", starters([good, null])],
    ["blank text", starters([{ ...good, text: "  " }])],
    ["text that is not a string", starters([{ ...good, text: 1 }])],
    ["no source ids", starters([{ text: "x" }])],
    ["a source id that is not a string", starters([{ ...good, sourceIds: [1] }])],
    ["an unknown source id", starters([{ ...good, sourceIds: ["nope"] }])],
    ["an empty list for real check-ins", starters([])],
  ])("%s falls back to fixed rules", async (_name, make) => {
    answer(make);
    expect(await requestStarters(entries, null)).toEqual(fixed);
  });

  test("an empty list is right when there is nothing to say", async () => {
    answer(starters([]));
    expect(await requestStarters([], null)).toEqual([]);
  });

  test.each([
    ["no reply", (signal: AbortSignal) => aborted(signal)],
    ["a reply body that stalls", async (signal: AbortSignal) => ({ ok: true, json: () => aborted(signal) })],
  ])("%s is given up after 15 seconds", async (_name, serve) => {
    const clock = new AbortController();
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(clock.signal);
    vi.stubGlobal("fetch", (_url: string, init: RequestInit) => serve(init.signal!));
    const result = requestStarters(entries, null);
    clock.abort();
    expect(await result).toEqual(fixed);
    expect(timeout).toHaveBeenCalledWith(15_000);
  });
});

function aborted(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    if (signal.aborted) return reject(signal.reason);
    signal.addEventListener("abort", () => reject(signal.reason));
  });
}
