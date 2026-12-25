import { badRequest, hashToken, joinBody, limited, newToken, reply, withStore } from "@/lib/server/http";
import { DOCTOR } from "@/lib/session-types";

export async function POST(request: Request) {
  if (limited(request, "join")) return reply({ status: "unavailable" }); // not "ended": the patient would drop a valid invite
  const body = await joinBody(request);
  if (!body) return badRequest();
  return withStore(async (store) => {
    const patientToken = body.patientToken ?? newToken();
    const hash = hashToken(patientToken);
    // No unused invite left: this may be a repeat of a join that already worked.
    const row = (await store.join(hashToken(body.invite), hash)) ?? (await store.find("patient_hash", hash));
    if (!row) return { status: "ended" };
    return { status: "ok", patientToken, doctor: DOCTOR, expiresAt: new Date(row.expires_at).toISOString() };
  });
}
