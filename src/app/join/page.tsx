"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Doodle } from "@/components/doodle";
import { BAD_INVITE } from "@/components/doctor-link";
import { Ease } from "@/components/ease";
import { HotlineBanner } from "@/components/hotline";
import { Icon } from "@/components/icon";
import { BrandBar } from "@/components/nav";
import { Button, Card, Screen } from "@/components/ui";
import { LINK_KEY, PENDING_KEY, inviteFromHash, type PreviewReply } from "@/lib/session-types";
import { setStored, useStored } from "@/lib/store";
import { mark, parseLink, startSync } from "@/lib/sync";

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
  const link = parseLink(useStored(LINK_KEY));
  // This device used the code itself. Copying once also finds out whether the doctor has ended the session since.
  const mine = invite && link?.invite === mark(invite) ? link : null;
  useEffect(() => {
    if (mine) startSync();
  }, [mine]);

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
    <Link href="/" className="inline-flex min-h-11 items-center text-sm text-muted underline">
      Go to Kumusta
    </Link>
  );
  /** An answer with nothing to decide. */
  const note = (text: string, more?: React.ReactNode) => (
    <Card>
      <div className="flex flex-col items-center gap-4 text-center">
        <Doodle name="laying" />
        <p role="status">{text}</p>
        {more}
        {home}
      </div>
    </Card>
  );

  return (
    <>
      <BrandBar />
      <Screen title="Invitation">
        <Ease>
          {mine ? (
            note(`You're connected to ${mine.doctor}.`)
          ) : invite && declined === invite ? (
            note("Okay. Nothing was shared.")
          ) : !reply ? (
            <p role="status" className="text-center text-muted">
              One moment…
            </p>
          ) : reply.status === "ended" ? (
            note(BAD_INVITE)
          ) : reply.status === "unavailable" ? (
            note(
              "We can't check this invitation right now. Please try again soon.",
              <Button variant="secondary" onClick={() => setAttempt(attempt + 1)}>
                <Icon name="retry" className="size-5" />
                Try again
              </Button>,
            )
          ) : (
            <Card label="Invitation">
              <Doodle name="laying" />
              <p className="mt-4 text-center text-lg">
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
        </Ease>
      </Screen>
      <HotlineBanner />
    </>
  );
}
