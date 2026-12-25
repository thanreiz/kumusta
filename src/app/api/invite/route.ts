import { badRequest, bearer, hashToken, limited, newToken, reply, withStore } from "@/lib/server/http";
import { SESSION_HOURS } from "@/lib/session-types";

export async function POST(request: Request) {
  if (limited(request, "invite")) return reply({ status: "busy" });
  return withStore(async (store) => {
    const doctorToken = newToken();
    const inviteToken = newToken();
    const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000).toISOString();
    await store.create({
      doctor_hash: hashToken(doctorToken),
      invite_hash: hashToken(inviteToken),
      patient_hash: null,
      rev: 0,
      approval: null,
      alerts: [],
      requests: [],
      expires_at: expiresAt,
    });
    return { status: "ok", doctorToken, inviteToken, expiresAt };
  });
}

export async function DELETE(request: Request) {
  const token = bearer(request);
  if (!token) return badRequest();
  return withStore(async (store) => {
    await store.remove("doctor_hash", hashToken(token));
    return { status: "ended" };
  });
}
