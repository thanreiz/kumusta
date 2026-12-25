import { badRequest, hashToken, inviteBody, limited, newToken, reply, withStore } from "@/lib/server/http";
import { DOCTOR } from "@/lib/session-types";

export async function POST(request: Request) {
  if (limited(request, "join")) return reply({ status: "unavailable" }); // not "ended": the patient would drop a valid invite
  const invite = await inviteBody(request);
  if (!invite) return badRequest();
  return withStore(async (store) => {
    const patientToken = newToken();
    const row = await store.join(hashToken(invite), hashToken(patientToken));
    if (!row) return { status: "ended" };
    return { status: "ok", patientToken, doctor: DOCTOR, expiresAt: new Date(row.expires_at).toISOString() };
  });
}
