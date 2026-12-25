import { badRequest, hashToken, inviteBody, limited, reply, withStore } from "@/lib/server/http";
import { DOCTOR, PATIENT } from "@/lib/session-types";

export async function POST(request: Request) {
  if (limited(request, "join")) return reply({ status: "unavailable" }); // not "ended": the patient would drop a valid invite
  const invite = await inviteBody(request);
  if (!invite) return badRequest();
  return withStore(async (store) =>
    (await store.find("invite_hash", hashToken(invite))) ? { status: "ok", doctor: DOCTOR, patient: PATIENT } : { status: "ended" },
  );
}
