import { badRequest, bearer, hashToken, withStore } from "@/lib/server/http";
import { parseSnapshot } from "@/lib/server/snapshot";

export async function PUT(request: Request) {
  const token = bearer(request);
  if (!token) return badRequest();
  const snapshot = parseSnapshot(await request.text().catch(() => ""));
  if (!snapshot) return badRequest();
  return withStore(async (store) => {
    const hash = hashToken(token);
    if (await store.save(hash, snapshot)) return { status: "saved", rev: snapshot.rev };
    const row = await store.find("patient_hash", hash);
    return row ? { status: "stale", rev: row.rev } : { status: "ended" };
  });
}

export async function DELETE(request: Request) {
  const token = bearer(request);
  if (!token) return badRequest();
  return withStore(async (store) => {
    await store.remove("patient_hash", hashToken(token));
    return { status: "ended" };
  });
}
