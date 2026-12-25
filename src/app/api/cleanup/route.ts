import { reply, withStore } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Run daily by Vercel (vercel.json). Safe to call by anyone: it only deletes what has already expired. */
export async function GET() {
  const response = await withStore(async (store) => {
    await store.removeExpired();
    // Until the AI limits migration is applied there is no usage table, and sessions must still be cleaned.
    await store.removeOldUsage().catch(() => {});
    return { status: "ok" };
  });
  // An error status, so a failing daily job shows up in the logs.
  const { status } = await response.clone().json();
  return status === "ok" ? response : reply({ status }, 503);
}
