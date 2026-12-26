"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { acceptConsent } from "@/lib/state";
import { PENDING_KEY } from "@/lib/session-types";
import { update, useAppState, useStored } from "@/lib/store";
import { clearDeletion, useDeletion } from "@/lib/sync";
import { useTop } from "@/lib/use-top";
import { Parol } from "./art";
import { DeletionScreen } from "./delete-data";
import { Heading } from "./focus";
import { HotlineBanner } from "./hotline";
import { Icon, type IconName } from "./icon";
import { Button, Screen } from "./ui";

const promises: { icon: IconName; title: string; body: string }[] = [
  { icon: "calendar", title: "What I read", body: "Calendar titles and times, not who is invited. Your answers and short mood questions (PHQ)." },
  { icon: "doctor", title: "What your doctor sees", body: "Only what you approve. You can remove anything first. Other people’s names and places are replaced." },
  { icon: "phone", title: "If your life may be at risk", body: "Any answer that sounds risky shows the hotline. For the most serious ones, on-duty clinic staff are alerted even if you don’t ask." },
  {
    icon: "info",
    title: "This is a demo",
    body: "Use made-up details, not private feelings or health details. Approved notes and alert times can be opened from our server for 24 hours, then are deleted within a day. Nobody is watching, and no real clinic is alerted.",
  },
];

function Opener({ onStart }: { onStart: () => void }) {
  useTop();
  const invited = useStored(PENDING_KEY);
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Parol look="awake" className="w-44 max-w-full" />
          <Heading className="text-[length:min(3rem,17vw)]">Kumusta?</Heading>
          <p className="text-lg text-muted">One tap about your day. You decide what your doctor sees.</p>
        </div>
        <Button className="min-h-14" onClick={onStart}>
          Start
        </Button>
        {/* "Start as Ana" on the tour drops an accepted invite. */}
        {invited ? null : (
          <Link href="/demo" className="inline-flex min-h-11 items-center self-center text-sm text-muted underline underline-offset-4">
            See the demo tour
          </Link>
        )}
      </main>
      <HotlineBanner />
    </>
  );
}

export function ConsentGate({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  const [started, setStarted] = useState(false);
  const deletion = useDeletion();
  const consented = Boolean(state?.consentAt);
  // Another tab may have started over meanwhile. The deletion screen is then out of date.
  useEffect(() => {
    if (consented) clearDeletion();
  }, [consented]);
  // So that "Reset the demo" begins at the opener again.
  if (started && state?.consentAt) setStarted(false);
  if (!state) {
    return (
      <p role="status" className="p-6 text-center text-muted">
        One moment…
      </p>
    );
  }
  if (state.consentAt) return <>{children}</>;
  if (deletion !== "none") return <DeletionScreen deletion={deletion} />;
  if (!started) return <Opener onStart={() => setStarted(true)} />;
  return (
    <>
      <Screen title="Before we start">
        {promises.map((p) => (
          <section key={p.title} className="flex gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
              <Icon name={p.icon} />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg">{p.title}</h2>
              <p className="mt-0.5 text-sm text-muted">{p.body}</p>
            </div>
          </section>
        ))}
        <p className="text-sm text-muted">I&apos;m not a doctor and I don&apos;t diagnose.</p>
        <Button onClick={() => update(acceptConsent)}>Okay, I understand</Button>
      </Screen>
      <HotlineBanner />
    </>
  );
}
