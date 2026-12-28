"use client";

// The only place where the patient side talks to the doctor side.
import { useSyncExternalStore } from "react";
import { INBOX_KEY, LINK_KEY, MAX_LOGS, PENDING_KEY, TOKEN, type JoinReply, type SaveReply } from "./session-types";
import type { AppState, Log } from "./state";
import { getState, getStored, resetState, setStored, subscribe, update } from "./store";

/** `invite`: a mark of the code this connection was made with, so opening it again here is not an error. */
export type Link = { token: string; doctor: string; expiresAt: string; rev: number; invite?: string };

/** Sessions left but not yet deleted on the server. Kept so a reload does not forget them. */
const LEAVING_KEY = "kumusta:leaving:v1";
/** Joins whose outcome is not known yet. Saved before sending, so a lost reply can be repeated or cleaned up. */
const JOINING_KEY = "kumusta:joining:v1";
const FIRST_RETRY = 2000;
const LAST_RETRY = 30_000;
const TIMEOUT = 8000;
/** How often a visible page with sent notes asks whether the doctor still has them. */
const CHECK_EVERY = 10_000;
/** Kept, so a reload after the session ended does not read as if the patient took the notes back. */
const ENDED_KEY = "kumusta:ended:v1";

/** The connection to a doctor was lost. Only a new connection or a fresh start clears it, never a new approval. */
export const LOST_KEY = "kumusta:lost:v1";

export const clearLost = () => setStored(LOST_KEY, null);

/** A short mark of a text, to compare it later without keeping it. */
export function mark(text: string) {
  let hash = 0;
  for (const char of text) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
  return hash.toString(36);
}

export function parseLink(raw: string | null | undefined): Link | null {
  try {
    const link = JSON.parse(raw ?? "null");
    return typeof link?.token === "string" ? link : null;
  } catch {
    return null;
  }
}

const readLink = () => parseLink(getStored(LINK_KEY));
/** Changes when the patient accepts, joins, leaves or deletes, so a slow approval can tell it must not be saved any more. */
export const connectionId = () => JSON.stringify([getState().consentAt, getStored(PENDING_KEY), readLink()?.token]);
const writeLink = (link: Link | null) => setStored(LINK_KEY, link && JSON.stringify(link));

/**
 * `waiting`: a copy or a join failed and will be retried. `failed`: the accepted invite no longer works.
 * `ended`: a connection that worked is gone, or the consult was finished in this browser. Kept across reloads.
 * `unsaved`: the server has not yet confirmed the latest copy, so the doctor page may still show the one before.
 */
export type SyncStatus = { waiting: boolean; failed: boolean; ended?: true; unsaved?: true };
let status: SyncStatus = { waiting: false, failed: false };
const statusListeners = new Set<() => void>();
const noStatus = status;
let snapshot = status;

const tellStatus = () => statusListeners.forEach((l) => l());

function setStatus(next: Partial<SyncStatus>) {
  const merged = { ...status, ...next };
  if (merged.waiting === status.waiting && merged.failed === status.failed) return;
  status = merged;
  tellStatus();
}

function setEnded(on: boolean) {
  if ((getStored(ENDED_KEY) === "1") === on) return;
  setStored(ENDED_KEY, on ? "1" : null, true);
  tellStatus();
}

export const markEnded = () => setEnded(true);

/** Something new is approved, so a later absence is the patient's doing. */
const settleEnded = () => {
  if (getState().approval) setEnded(false);
};

export function getSyncStatus(): SyncStatus {
  const ended = getStored(ENDED_KEY) === "1";
  // The same object until something changes, as React needs.
  const link = started ? readLink() : null;
  const unsaved = link !== null && keyFor(link) !== sent;
  if (snapshot.waiting !== status.waiting || snapshot.failed !== status.failed || Boolean(snapshot.ended) !== ended || Boolean(snapshot.unsaved) !== unsaved)
    snapshot = { ...status, ...(ended && { ended }), ...(unsaved && { unsaved }) };
  return snapshot;
}

export function useSyncStatus() {
  return useSyncExternalStore(
    (l) => {
      statusListeners.add(l);
      // Also hears another tab, and an approval made with no doctor connected.
      const stop = subscribe(() => {
        settleEnded();
        l();
      });
      settleEnded();
      return () => {
        stop();
        statusListeners.delete(l);
      };
    },
    getSyncStatus,
    () => noStatus,
  );
}

/** How far "delete my data" is, for the screens. Only in memory: a reload forgets it, never the pending delete itself. */
export type Deletion = "none" | "deleting" | "waiting" | "done";
let deletion: Deletion = "none";
const deletionListeners = new Set<() => void>();

function setDeletion(next: Deletion) {
  if (next === deletion) return;
  deletion = next;
  deletionListeners.forEach((l) => l());
}

export const getDeletion = () => deletion;
/** "Start again". A server delete that is still waiting carries on. */
export const clearDeletion = () => setDeletion("none");

export function useDeletion() {
  return useSyncExternalStore(
    (l) => {
      deletionListeners.add(l);
      return () => deletionListeners.delete(l);
    },
    getDeletion,
    (): Deletion => "none",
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

/** The server copy is gone once nothing is left to delete, whichever request or tab did it. */
function settle() {
  if ((deletion === "deleting" || deletion === "waiting") && !leaving().length) setDeletion("done");
}

/** `switching`: the patient was connected to someone when this join began. */
type Attempt = { invite: string; token: string; switching: boolean };

function attempts(): Attempt[] {
  try {
    const list = JSON.parse(getStored(JOINING_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((a) => typeof a?.invite === "string" && TOKEN.test(a?.token)) : [];
  } catch {
    return [];
  }
}

const setAttempts = (list: Attempt[]) => setStored(JOINING_KEY, list.length ? JSON.stringify(list) : null, true);
const forget = (token: string) => setAttempts(attempts().filter((a) => a.token !== token));

/** Same form as the server's tokens: 24 random bytes, base64url. */
const newToken = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, "-").replace(/\//g, "_");

const sendJoin = ({ invite, token }: Attempt) => call<JoinReply>("/api/join", "POST", undefined, { invite, patientToken: token });

const removing = new Map<string, Promise<void>>();

function remove(token: string) {
  let request = removing.get(token);
  if (!request) {
    const erase = () => call("/api/session", "DELETE", token);
    // A join that may still be on its way is repeated first. That uses up the invite, so it cannot arrive after the delete.
    const attempt = attempts().find((a) => a.token === token);
    request = (attempt ? sendJoin(attempt).then(erase) : erase())
      .then(() => {
        forget(token);
        setLeaving(leaving().filter((t) => t !== token));
        settle();
      })
      .finally(() => removing.delete(token));
    removing.set(token, request);
  }
  return request;
}

const removeAll = () => Promise.all(leaving().map(remove));

/** Saved for retry. Quiet, so the running sync does not act before the caller has cleared the invite and link. */
const queue = (tokens: string[]) => setLeaving([...leaving().filter((t) => !tokens.includes(t)), ...tokens], true);

function drop(token: string) {
  setLeaving([...leaving().filter((t) => t !== token), token]);
  return remove(token);
}

/** A join the patient no longer waits for may still have reached the server, so its session is deleted. */
function abandon() {
  const pending = getStored(PENDING_KEY);
  const live = readLink()?.token;
  for (const { invite, token } of attempts()) {
    if (invite === pending) continue;
    if (token === live) forget(token);
    else if (!leaving().includes(token)) queue([token]);
  }
}

/** The invite codes work once, so two tabs must not use one at the same moment. */
function alone(task: () => Promise<void>) {
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request("kumusta:join", task) : task();
}

/** An approval is for the connection it was made for. The patient approves again for a new one. */
const withdraw = () => {
  if (getState().approval) update((s) => ({ ...s, approval: null }));
};

function begin(invite: string): Attempt {
  const attempt = { invite, token: newToken(), switching: readLink() !== null };
  // Approved before connecting to anyone. When switching, the current doctor keeps it until the new join works.
  if (!attempt.switching) withdraw();
  setAttempts([...attempts(), attempt]);
  return attempt;
}

/** The invite waiting to be joined, once consent is given. */
const toJoin = () => (getState().consentAt ? getStored(PENDING_KEY) : null);

async function join() {
  const invite = toJoin();
  if (!invite) return;
  const attempt = attempts().find((a) => a.invite === invite && !leaving().includes(a.token)) ?? begin(invite);
  const reply = await sendJoin(attempt);
  const token = reply.status === "ok" ? reply.patientToken : attempt.token;
  const old = readLink();
  // Left, started over or accepted another invite while waiting. The same invite may have been accepted again since.
  const current = getStored(PENDING_KEY) === invite && attempts().some((a) => a.token === attempt.token) && !leaving().includes(attempt.token);
  if (!current) {
    if (reply.status === "ok" && old?.token !== token) await drop(token);
    return;
  }
  if (reply.status === "ok") {
    // Another tab may have finished this same join already.
    if (old?.token !== token) {
      if (old || attempt.switching) withdraw();
      writeLink({ token, doctor: reply.doctor, expiresAt: reply.expiresAt, rev: 0, invite: mark(invite) });
    }
    setStored(PENDING_KEY, null);
    forget(attempt.token);
    setStatus({ failed: false });
    setEnded(false);
    clearLost();
    if (old && old.token !== token) void drop(old.token).catch(retryLater);
  } else {
    setStored(PENDING_KEY, null);
    forget(attempt.token);
    setStored(LOST_KEY, "1");
    setStatus({ failed: true });
  }
}

const bare = (logs: Log[]) => logs.slice(-MAX_LOGS).map(({ at, eventId }) => ({ at, eventId }));
const content = (s: AppState) => ({ approval: s.approval, alerts: bare(s.alerts), requests: bare(s.requests) });

/** What the server last saved from this tab. */
let sent: string | null = null;
const keyFor = (link: Link) => link.token + JSON.stringify(content(getState()));
/** Send once more even though nothing changed, to hear whether the session is still there. */
let checking = false;

async function copy() {
  for (;;) {
    const link = readLink();
    if (!link) return;
    const body = content(getState());
    const key = link.token + JSON.stringify(body);
    const repeat = key === sent;
    if (repeat && !checking) return;
    checking = false;
    const rev = link.rev + 1;
    writeLink({ ...link, rev });
    // If the reply is lost the server may or may not have this copy, so the next one is sent whatever it holds.
    if (!repeat) sent = null;
    let reply: SaveReply;
    try {
      reply = await call<SaveReply>("/api/session", "PUT", link.token, { rev, ...body });
    } catch (error) {
      if (repeat) return; // The server already has this. The next check asks again.
      throw error;
    }
    const now = readLink();
    if (now?.token !== link.token) continue; // left while waiting: do not bring the link back
    if (reply.status === "saved") {
      sent = key;
      tellStatus();
    } else if (reply.status === "stale") writeLink({ ...now, rev: Math.max(now.rev, reply.rev) });
    else {
      // Before the link goes, so the approval never reads as sent in between.
      setStored(LOST_KEY, "1", true);
      writeLink(null);
      // What was approved is no longer with anyone, and the patient did not take it back.
      update((s) => ({ ...s, approval: null, everSent: false }));
      setEnded(true);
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
  let failed = false;
  /** The invite that just failed to join. It waits for the retry, so it cannot skip the backoff. */
  let refused: string | null = null;
  const attempt = async (step: () => Promise<unknown>) => {
    try {
      await step();
      return true;
    } catch {
      failed = true;
      return false;
    }
  };
  try {
    do {
      again = false;
      abandon();
      // First, so a slow join never holds up an alert for the current doctor.
      await attempt(copy);
      const invite = toJoin();
      if (invite && invite !== refused) {
        const before = readLink()?.token;
        if (!(await attempt(() => alone(join)))) refused = invite;
        if (readLink()?.token !== before) await attempt(copy);
      }
      // Last, so a delete that keeps failing never holds up a new doctor's copy.
      await attempt(removeAll);
    } while (again && hasWork(refused));
    if (failed) {
      setStatus({ waiting: Boolean(readLink() || getStored(PENDING_KEY)) });
      retryLater();
    } else {
      delay = FIRST_RETRY;
      setStatus({ waiting: false });
    }
  } finally {
    busy = false;
  }
}

/** Our own storage writes also wake `run`, so only go round again when something is left to do. */
function hasWork(refused: string | null) {
  const link = readLink();
  const invite = toJoin();
  if (leaving().length || (invite && invite !== refused) || attempts().some((a) => a.invite !== getStored(PENDING_KEY))) return true;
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
    settle();
    settleEnded();
    const key = wakeKey();
    if (key === seen) return;
    seen = key;
    void run();
  });
  window.addEventListener("online", () => {
    delay = FIRST_RETRY;
    void run();
  });
  const check = () => {
    // A failure already has its own retry, and a run in progress is asking now.
    if (busy || status.waiting || globalThis.document?.visibilityState === "hidden" || !readLink() || !getState().approval) return;
    checking = true;
    void run();
  };
  setInterval(check, CHECK_EVERY);
  globalThis.document?.addEventListener("visibilitychange", check);
  void run();
  tellStatus();
}

/** Every session the server may hold for this browser's patient. */
const sessionTokens = () => {
  const link = readLink();
  return [...attempts().map((a) => a.token), ...(link ? [link.token] : [])];
};

/** Clears the link at once. The server copy is deleted now, or as soon as it can be reached. */
export function leave() {
  const tokens = sessionTokens();
  queue(tokens);
  setStored(PENDING_KEY, null, true);
  if (readLink()) setStored(LOST_KEY, "1", true);
  writeLink(null);
  sent = null;
  setStatus({ waiting: false, failed: false });
  setEnded(false);
  for (const token of tokens) void remove(token).catch(retryLater);
}

let erasing: Promise<boolean> | null = null;

/**
 * Deletes everything the patient has: at once in this browser, and on the server now or as soon as it can be reached.
 * The doctor's own session in the same browser is left alone. Resolves to false while a server delete is still waiting.
 */
export function deleteMyData(): Promise<boolean> {
  return (erasing ??= deleteEverything().finally(() => (erasing = null)));
}

async function deleteEverything() {
  // Saved for retry before anything is cleared, so a closed tab cannot lose it.
  queue(sessionTokens());
  setStored(PENDING_KEY, null, true);
  setStored(INBOX_KEY, null, true);
  setStored(LOST_KEY, null, true);
  writeLink(null);
  sent = null;
  resetState();
  setStatus({ waiting: false, failed: false });
  setEnded(false);
  // Set before the first wait, so the opener is never shown in between.
  setDeletion(leaving().length ? "deleting" : "done");
  try {
    await removeAll();
    return true;
  } catch {
    settle();
    if (deletion === "deleting") setDeletion("waiting");
    retryLater();
    return false;
  }
}
