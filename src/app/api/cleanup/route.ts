import { withStore } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Run daily by Vercel (vercel.json). Safe to call by anyone: it only deletes what has already expired. */
export async function GET() {
  return withStore(async (store) => {
    await store.removeExpired();
    return { status: "ok" };
  });
}
