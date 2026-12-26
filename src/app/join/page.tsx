"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Parol } from "@/components/art";
import { BAD_INVITE } from "@/components/doctor-link";
import { HotlineBanner } from "@/components/hotline";
import { BrandBar } from "@/components/nav";
import { Button, Card, Screen } from "@/components/ui";
import { PENDING_KEY, inviteFromHash, type PreviewReply } from "@/lib/session-types";
import { setStored } from "@/lib/store";

const onHash = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

export default function Join() {
  const router = useRouter();
  const invite = useSyncExternalStore(
    onHash,
    () => inviteFromHash(window.location.hash),
    () => undefined,
  );
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; reply: PreviewReply } | null>(null);
  const [declined, setDeclined] = useState<string | null>(null);
  const key = `${invite}:${attempt}`;

  useEffect(() => {
    if (!invite) return;
    let current = true;
    fetch("/api/join/preview", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ invite }),
      signal: AbortSignal.timeout(8000),
    })
      .then((r) => (r.ok ? (r.json() as Promise<PreviewReply>) : Promise.reject(new Error("failed"))))
      .catch((): PreviewReply => ({ status: "unavailable" }))
      .then((reply) => {
        if (current) setResult({ key, reply });
      });
    return () => {
      current = false;
    };
  }, [invite, key]);

  const reply: PreviewReply | undefined = invite === null ? { status: "ended" } : result?.key === key ? result.reply : undefined;
  const home = (
    <Link href="/" className="inline-flex min-h-11 items-center self-start text-sm text-muted underline">
      Go to Kumusta
    </Link>
  );

  return (
    <>
      <BrandBar />
      <Screen title="Invitation">
        {invite && declined === invite ? (
          <>
            <p role="status">Okay. Nothing was shared.</p>
            {home}
          </>
        ) : !reply ? (
          <p role="status" className="text-center text-muted">
            One moment…
          </p>
        ) : reply.status === "ended" ? (
          <>
            <p role="status">{BAD_INVITE}</p>
            {home}
          </>
        ) : reply.status === "unavailable" ? (
          <>
            <p role="status">We can&apos;t check this invitation right now. Please try again soon.</p>
            <Button variant="secondary" onClick={() => setAttempt(attempt + 1)}>
              Try again
            </Button>
            {home}
          </>
        ) : (
          <Card label="Invitation">
            <Parol className="mx-auto mb-3 w-28" />
            <p className="text-center text-lg">
              {reply.doctor} invited you to Kumusta, to share check-ins before your consult. {reply.doctor} only sees what you approve.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Button
                onClick={() => {
                  // The patient pages join once consent is given.
                  setStored(PENDING_KEY, invite!);
                  router.push("/");
                }}
              >
                Accept
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setStored(PENDING_KEY, null);
                  setDeclined(invite!);
                }}
              >
                Not now
              </Button>
            </div>
          </Card>
        )}
      </Screen>
      <HotlineBanner />
    </>
  );
}
