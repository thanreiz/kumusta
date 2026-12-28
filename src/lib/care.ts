"use client";

// The doctor's client: one session in browser storage, the replies only in memory.
import { useSyncExternalStore } from "react";
import { DOCTOR_KEY, INBOX_KEY, POLL_MS, TOKEN, type CareReply, type Gone, type InviteReply } from "./session-types";
import { initialState, type AppState, type Approval } from "./state";
import { getState, setStored, subscribe as onPatientChange, update } from "./store";
import { clearLost, leave, mark, markEnded } from "./sync";

/** `ready`: notes have arrived at least once, so their absence now means the patient changed them. */
export type Session = { doctorToken: string; inviteToken: string; expiresAt: string; ready?: boolean };
export type Seen = Extract<CareReply, { expiresAt: string }>;
/** `stale`: the last request failed, so `reply` (if any) is the last good one. */
/** `finished`: the doctor has just ended the consult here. A reload forgets it. */
export type Care = { session: Session | null; reply: Seen | null; ended: boolean; stale: boolean; finished: boolean };

/** Which starters the doctor has marked as talked about. It holds a fingerprint of the approval, never its words. */
export const TALKED_KEY = "kumusta:talked:v1";
/** Set by Finish, so the approval it removed from this browser does not read as changed by the patient. */
export const CLOSED_KEY = "kumusta:closed:v1";

export const fingerprint = (approval: Approval) => mark(approval.at + approval.starters.map((s) => s.text).join("|"));

/** What the staff log holds, for the page and for the count beside its link. */
export function staffLogs({ session, reply, ended, stale }: Care, state: AppState) {
  const local = state.consentAt ? { alerts: state.alerts, requests: state.requests } : null;
  const none = { alerts: [], requests: [] };
  if (!session) return { alerts: state.alerts, requests: state.requests };
  if (ended) return local ?? none;
  if (reply) return reply.status === "invited" && local ? local : { alerts: reply.alerts, requests: reply.requests };
  return stale && local ? local : none;
}

const fresh = { reply: null, ended: false, stale: false, finished: false };
const listeners = new Set<() => void>();
let care: Care | null = null;
let inflight = false;
let unsaved = false; // storage refused the session, so memory is the only copy
let timer: ReturnType<typeof setTimeout> | undefined;

function load(): Session | null {
  try {
    const s = JSON.parse(window.localStorage.getItem(DOCTOR_KEY) ?? "null");
    return s && TOKEN.test(s.doctorToken) && TOKEN.test(s.inviteToken) && typeof s.expiresAt === "string" ? s : null;
  } catch {
    return null;
  }
}

function keep(fn: (storage: Storage) => void) {
  try {
    fn(window.localStorage);
    return true;
  } catch {
    return false; // storage full or blocked: the session stays for this visit
  }
}

export function getCare(): Care {
  return (care ??= { session: load(), ...fresh });
}

function set(next: Partial<Care>) {
  const merged = { ...getCare(), ...next };
  if (JSON.stringify(merged) === JSON.stringify(care)) return;
  care = merged;
  listeners.forEach((l) => l());
}

const api = async <T>(path: string, method: string, token?: string): Promise<T> => {
  const res = await fetch(path, {
    method,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  return res.json();
};

export async function poll() {
  const { session, ended } = getCare();
  if (!session || ended || inflight) return;
  inflight = true;
  let next: Partial<Care>;
  try {
    const data = await api<CareReply>("/api/care", "GET", session.doctorToken);
    if (data.status === "ended") next = { reply: null, ended: true, stale: false };
    else if (data.status === "invited" || data.status === "connected" || data.status === "ready") next = { reply: data, stale: false };
    else next = { stale: true };
  } catch {
    next = { stale: true };
  }
  inflight = false;
  // The invite may have been cancelled or replaced while we waited.
  if (getCare().session?.doctorToken !== session.doctorToken) return;
  if (next.reply?.status === "ready" && !session.ready) {
    next.session = { ...session, ready: true };
    keep((s) => s.setItem(DOCTOR_KEY, JSON.stringify(next.session)));
  }
  set(next);
}

async function tick() {
  clearTimeout(timer);
  if (document.visibilityState !== "visible") return;
  await poll();
  clearTimeout(timer);
  if (listeners.size) timer = setTimeout(tick, POLL_MS);
}

function reread() {
  const session = load();
  if (session?.doctorToken !== getCare().session?.doctorToken) set({ session, ...fresh });
}

function onStorage(e: StorageEvent) {
  if (e.key === DOCTOR_KEY || e.key === null) reread();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    if (!unsaved) reread();
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", tick);
    void tick();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    clearTimeout(timer);
    window.removeEventListener("storage", onStorage);
    document.removeEventListener("visibilitychange", tick);
  };
}

/** null while the page is loading, before browser storage can be read. */
export function useCare(): Care | null {
  return useSyncExternalStore(subscribe, getCare, () => null);
}

export async function createInvite(): Promise<InviteReply["status"]> {
  try {
    const data = await api<InviteReply>("/api/invite", "POST");
    if (data.status !== "ok") return data.status === "busy" ? "busy" : "unavailable";
    const { doctorToken, inviteToken, expiresAt } = data;
    const session = { doctorToken, inviteToken, expiresAt };
    unsaved = !keep((s) => s.setItem(DOCTOR_KEY, JSON.stringify(session)));
    keep((s) => s.setItem(INBOX_KEY, inviteToken));
    set({ session, reply: { status: "invited", expiresAt, approval: null, alerts: [], requests: [] }, ended: false, stale: false, finished: false });
    return "ok";
  } catch {
    return "unavailable";
  }
}

/** Deletes the session on the server and forgets it here. False when the server did not confirm. */
async function drop(): Promise<boolean> {
  const { session } = getCare();
  if (!session) return true;
  try {
    const data = await api<Gone>("/api/invite", "DELETE", session.doctorToken);
    if (data.status !== "ended") return false;
  } catch {
    return false;
  }
  forget(session);
  return true;
}

function forget(session: Session) {
  keep((s) => s.removeItem(DOCTOR_KEY));
  keep((s) => {
    if (s.getItem(INBOX_KEY) === session.inviteToken) s.removeItem(INBOX_KEY);
  });
  unsaved = false;
}

/** A clean run in this browser, for the patient and the doctor. It never waits for the server, which deletes a session it missed within a day. */
export function restartDemo() {
  if (!unsaved) reread(); // another tab may have made the invite
  const { session } = getCare();
  if (session) {
    void api("/api/invite", "DELETE", session.doctorToken).catch(() => {});
    forget(session);
  }
  setStored(TALKED_KEY, null);
  setStored(CLOSED_KEY, null);
  set({ session: null, ...fresh });
  leave();
  clearLost();
  update(() => initialState());
}

export async function cancelInvite(): Promise<boolean> {
  if (!(await drop())) return false;
  set({ session: null, ...fresh });
  return true;
}

/** Ends the consult. On one device the approval is in this browser too, so it goes as well. Check-ins stay. */
export async function finishConsult(): Promise<boolean> {
  if (!(await drop())) return false;
  const { approval, everSent } = getState();
  if (approval || everSent) {
    // My notes must not say the patient took anything back.
    update((s) => ({ ...s, approval: null, everSent: false }));
    markEnded();
  }
  setStored(TALKED_KEY, null);
  setStored(CLOSED_KEY, "1");
  set({ session: null, ...fresh, finished: true });
  // On one device the next approval happens here too, and ends the finished screen.
  const stop = onPatientChange(() => {
    if (!getState().approval) return;
    stop();
    setStored(CLOSED_KEY, null);
    set({ finished: false });
  });
  return true;
}
