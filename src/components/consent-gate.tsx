"use client";

import { acceptConsent } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { Button, Card, HotlineBanner, Screen } from "./ui";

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

export function ConsentGate({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  if (!state) {
    return (
      <p role="status" className="p-6 text-center text-muted">
        One moment…
      </p>
    );
  }
  if (state.consentAt) return <>{children}</>;
  return (
    <Screen title="How are you?" intro="Before we start, here is what to agree on.">
      {promises.map((p) => (
        <Card key={p.title}>
          <h2 className="font-semibold">{p.title}</h2>
          <p className="mt-1 text-sm text-muted">{p.body}</p>
        </Card>
      ))}
      <p className="text-sm text-muted">
        I&apos;m not a doctor and I don&apos;t diagnose. This is a demo: no real clinic is alerted.
      </p>
      <Button onClick={() => update(acceptConsent)}>Okay, I understand</Button>
      <HotlineBanner />
    </Screen>
  );
}
