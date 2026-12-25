"use client";

// The only place where the patient side talks to the doctor side.
import { useSyncExternalStore } from "react";
import { INBOX_KEY, LINK_KEY, MAX_LOGS, PENDING_KEY, type JoinReply, type SaveReply } from "./session-types";
import type { AppState, Log } from "./state";
import { getState, getStored, resetState, setStored, subscribe } from "./store";

export type Link = { token: string; doctor: string; expiresAt: string; rev: number };

/** Sessions left but not yet deleted on the server. Kept so a reload does not forget them. */
const LEAVING_KEY = "kumusta:leaving:v1";
const FIRST_RETRY = 2000;
const LAST_RETRY = 30_000;
const TIMEOUT = 8000;

export function parseLink(raw: string | null | undefined): Link | null {
  try {
    const link = JSON.parse(raw ?? "null");
    return typeof link?.token === "string" ? link : null;
  } catch {
    return null;
  }
}

const readLink = () => parseLink(getStored(LINK_KEY));
const writeLink = (link: Link | null) => setStored(LINK_KEY, link && JSON.stringify(link));

/** `waiting`: a copy or a join failed and will be retried. `failed`: the accepted invite or the connection no longer works. */
let status = { waiting: false, failed: false };
const statusListeners = new Set<() => void>();
const noStatus = status;

function setStatus(next: Partial<typeof status>) {
  const merged = { ...status, ...next };
  if (merged.waiting === status.waiting && merged.failed === status.failed) return;
  status = merged;
  statusListeners.forEach((l) => l());
}

export const getSyncStatus = () => status;

export function useSyncStatus() {
  return useSyncExternalStore(
    (l) => {
      statusListeners.add(l);
      return () => statusListeners.delete(l);
    },
    getSyncStatus,
    () => noStatus,
  );
}

async function call<T>(url: string, method: string, token?: string, body?: unknown): Promise<T> {
  if (globalThis.navigator?.onLine === false) throw new Error("offline");
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    keepalive: method === "DELETE",
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) throw new Error("failed");
  const reply = await res.json();
  if (reply.status === "unavailable" || reply.status === "busy") throw new Error(reply.status);
  return reply;
}

function leaving(): string[] {
  try {
    const list = JSON.parse(getStored(LEAVING_KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const setLeaving = (list: string[], quiet = false) => setStored(LEAVING_KEY, list.length ? JSON.stringify(list) : null, quiet);

const removing = new Map<string, Promise<void>>();

function remove(token: string) {
  let request = removing.get(token);
  if (!request) {
    request = call("/api/session", "DELETE", token)
      .then(() => setLeaving(leaving().filter((t) => t !== token)))
      .finally(() => removing.delete(token));
    removing.set(token, request);
  }
  return request;
}

function drop(token: string) {
  setLeaving([...leaving().filter((t) => t !== token), token]);
  return remove(token);
}

/** The invite codes work once, so two tabs must not use one at the same moment. */
function alone(task: () => Promise<void>) {
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request("kumusta:join", task) : task();
}

async function join() {
  const invite = getStored(PENDING_KEY);
  if (!invite || !getState().consentAt) return;
  const reply = await call<JoinReply>("/api/join", "POST", undefined, { invite });
  // Left, started over or accepted another invite while waiting.
  if (getStored(PENDING_KEY) !== invite) {
    if (reply.status === "ok") await drop(reply.patientToken);
    return;
  }
  if (reply.status === "ok") {
    const old = readLink();
    writeLink({ token: reply.patientToken, doctor: reply.doctor, expiresAt: reply.expiresAt, rev: 0 });
    setStored(PENDING_KEY, null);
    setStatus({ failed: false });
    if (old) void drop(old.token).catch(retryLater);
  } else {
    setStored(PENDING_KEY, null);
    setStatus({ failed: true });
  }
}

const bare = (logs: Log[]) => logs.slice(-MAX_LOGS).map(({ at, eventId }) => ({ at, eventId }));
const content = (s: AppState) => ({ approval: s.approval, alerts: bare(s.alerts), requests: bare(s.requests) });

/** What the server last saved from this tab. */
let sent: string | null = null;

async function copy() {
  for (;;) {
    const link = readLink();
    if (!link) return;
    const body = content(getState());
    const key = link.token + JSON.stringify(body);
    if (key === sent) return;
    const rev = link.rev + 1;
    writeLink({ ...link, rev });
    const reply = await call<SaveReply>("/api/session", "PUT", link.token, { rev, ...body });
    const now = readLink();
    if (now?.token !== link.token) continue; // left while waiting: do not bring the link back
    if (reply.status === "saved") sent = key;
    else if (reply.status === "stale") writeLink({ ...now, rev: Math.max(now.rev, reply.rev) });
    else {
      writeLink(null);
      setStatus({ failed: true });
    }
  }
}

let busy = false;
let again = false;
let delay = FIRST_RETRY;
let timer: ReturnType<typeof setTimeout> | undefined;

function retryLater() {
  clearTimeout(timer);
  timer = setTimeout(run, delay);
  delay = Math.min(delay * 2, LAST_RETRY);
}

/** One request at a time, always with the latest state. */
async function run() {
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  clearTimeout(timer);
  try {
    do {
      again = false;
      if (getStored(PENDING_KEY) && getState().consentAt) await alone(join);
      await copy();
      // Last, so a delete that keeps failing never holds up a new doctor's copy.
      for (const token of leaving()) await remove(token);
    } while (again && hasWork());
    delay = FIRST_RETRY;
    setStatus({ waiting: false });
  } catch {
    setStatus({ waiting: Boolean(readLink() || getStored(PENDING_KEY)) });
    retryLater();
  } finally {
    busy = false;
  }
}

/** Our own storage writes also wake `run`, so only go round again when something is left to do. */
function hasWork() {
  const link = readLink();
  if (leaving().length || (getStored(PENDING_KEY) && getState().consentAt)) return true;
  return link !== null && link.token + JSON.stringify(content(getState())) !== sent;
}

let started = false;

/** Safe to call often. It keeps running after the patient pages close, so retries are not lost. */
export function startSync() {
  if (started) return;
  started = true;
  // Wake only for changes that matter. A revision written by another tab must not skip the backoff.
  const wakeKey = () => JSON.stringify([readLink()?.token, getStored(PENDING_KEY), getState().consentAt, leaving(), content(getState())]);
  let seen = wakeKey();
  subscribe(() => {
    const key = wakeKey();
    if (key === seen) return;
    seen = key;
    void run();
  });
  window.addEventListener("online", () => {
    delay = FIRST_RETRY;
    void run();
  });
  void run();
}

/** Clears the link at once. The server copy is deleted now, or as soon as it can be reached. */
export function leave() {
  const link = readLink();
  setStored(PENDING_KEY, null, true);
  writeLink(null);
  sent = null;
  setStatus({ waiting: false, failed: false });
  if (link) void drop(link.token).catch(retryLater);
}

/**
 * Deletes everything the patient has: at once in this browser, and on the server now or as soon as it can be reached.
 * The doctor's own session in the same browser is left alone. Resolves to false while a server delete is still waiting.
 */
export async function deleteMyData(): Promise<boolean> {
  const link = readLink();
  // Saved for retry before anything is cleared, so a closed tab cannot lose it.
  // Quiet until the invite and link are gone, so the running sync cannot use them on the way out.
  if (link) setLeaving([...leaving().filter((t) => t !== link.token), link.token], true);
  setStored(PENDING_KEY, null, true);
  setStored(INBOX_KEY, null, true);
  writeLink(null);
  sent = null;
  resetState();
  setStatus({ waiting: false, failed: false });
  try {
    for (const token of leaving()) await remove(token);
    return true;
  } catch {
    retryLater();
    return false;
  }
}
