import { badRequest, bearer, hashToken, withStore } from "@/lib/server/http";

export async function GET(request: Request) {
  const token = bearer(request);
  if (!token) return badRequest();
  return withStore(async (store) => {
    const row = await store.find("doctor_hash", hashToken(token));
    if (!row) return { status: "ended" };
    const { approval, alerts, requests } = row;
    const status = !row.patient_hash ? "invited" : approval ? "ready" : "connected";
    return { status, expiresAt: new Date(row.expires_at).toISOString(), approval, alerts, requests };
  });
}
