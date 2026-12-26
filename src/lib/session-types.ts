// Shared contract between the server routes, the patient side and the doctor side.
import type { Approval, Log } from "./state";

export const DOCTOR = "Dr. Lim";
export const PATIENT = "Ana";
export const PATIENT_EMAIL = "ana@example.com";

export const SESSION_HOURS = 24;
export const POLL_MS = 3000;
export const MAX_LOGS = 50;
/** Stored lengths of shared text. Longer text is shortened after names are swapped. */
export const MAX_TITLE = 200;
export const MAX_SHARED_LINE = 840;
export const MAX_STARTER_TEXT = 1000;

/** Browser storage keys. The inbox holds the newest invite token, so both sides also work in one browser. */
export const LINK_KEY = "kumusta:link:v1"; // patient
export const PENDING_KEY = "kumusta:pending:v1"; // patient: invite accepted, consent not given yet
export const INBOX_KEY = "kumusta:inbox:v1"; // patient demo inbox
export const DOCTOR_KEY = "kumusta:doctor:v1"; // doctor

/** 24 random bytes, base64url. Sent as `Authorization: Bearer <token>`, or after `#i=` in invite links. */
export const TOKEN = /^[A-Za-z0-9_-]{32}$/;
export const inviteFromHash = (hash: string) => {
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("i") ?? "";
  return TOKEN.test(token) ? token : null;
};

/** `ended` covers wrong, used, cancelled, left and expired alike. `unavailable`: no store, or it failed. */
export type Gone = { status: "ended" } | { status: "unavailable" };

/** What the patient side copies to the server. Nothing else ever leaves it. */
export type Snapshot = { rev: number; approval: Approval | null; alerts: Log[]; requests: Log[] };

export type InviteReply = { status: "ok"; doctorToken: string; inviteToken: string; expiresAt: string } | { status: "unavailable" } | { status: "busy" }; // POST /api/invite
export type PreviewReply = { status: "ok"; doctor: string; patient: string } | Gone; // POST /api/join/preview { invite }
export type JoinReply = { status: "ok"; patientToken: string; doctor: string; expiresAt: string } | Gone; // POST /api/join { invite, patientToken? }
export type SaveReply = { status: "saved" | "stale"; rev: number } | Gone; // PUT /api/session, patient token, Snapshot
export type CareReply = ({ status: "invited" | "connected" | "ready"; expiresAt: string } & Omit<Snapshot, "rev">) | Gone; // GET /api/care, doctor token
// DELETE /api/invite (doctor token) and DELETE /api/session (patient token) reply with Gone.
