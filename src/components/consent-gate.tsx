"use client";

import { useEffect, useState } from "react";
import { acceptConsent } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { clearDeletion, useDeletion } from "@/lib/sync";
import { useTop } from "@/lib/use-top";
import { Parol } from "./art";
import { DeletionScreen } from "./delete-data";
import { Heading } from "./focus";
import { HotlineBanner } from "./hotline";
import { Button, Screen } from "./ui";

const promises = [
  {
    title: "What I read",
    body: "Only the time and title of your calendar events, plus your check-in answers and short mood questions (PHQ). I don't look at who is invited.",
  },
  {
    title: "What reaches your doctor",
    body: "Only what you approve. You can remove anything before it is sent. Other people's names and places are replaced first.",
  },
  {
    title: "When the clinic is alerted",
    body: "If an answer shows a serious risk to your life, on-duty clinic staff are alerted and the crisis hotline is shown, even if you don't ask.",
  },
  {
    title: "This is a demo",
    body: "Please don't enter real names, health details or feelings you want kept private. What you approve, plus the time of any safety alert, is copied to our server. It can be opened for up to 24 hours and is deleted within a day after that. Nobody is watching it.",
  },
];

function Opener({ onStart }: { onStart: () => void }) {
  useTop();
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
      <Screen title="How are you?" intro="Before we start, here is what to agree on.">
        {promises.map((p) => (
          <section key={p.title}>
            <h2 className="text-lg">{p.title}</h2>
            <p className="mt-1 text-muted">{p.body}</p>
          </section>
        ))}
        <p className="text-sm text-muted">I&apos;m not a doctor and I don&apos;t diagnose. This is a demo: no real clinic is alerted.</p>
        <Button onClick={() => update(acceptConsent)}>Okay, I understand</Button>
      </Screen>
      <HotlineBanner />
    </>
  );
}
