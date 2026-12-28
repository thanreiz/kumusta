"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { acceptConsent } from "@/lib/state";
import { PENDING_KEY } from "@/lib/session-types";
import { update, useAppState, useStored } from "@/lib/store";
import { clearDeletion, useDeletion } from "@/lib/sync";
import { useTop } from "@/lib/use-top";
import { Stage } from "./art";
import { DeletionScreen } from "./delete-data";
import { Heading } from "./focus";
import { Icon, type IconName } from "./icon";
import { Settle } from "./settle";
import { Button, buttonClass } from "./ui";

const promises: { icon: IconName; title: string; body: string }[] = [
  { icon: "calendar", title: "What I read", body: "Calendar titles and times, not who is invited. Your answers and short mood questions (PHQ)." },
  { icon: "doctor", title: "What your doctor sees", body: "Only what you approve. You can remove anything first. Other people’s names and places are replaced." },
  { icon: "phone", title: "If your life may be at risk", body: "Any answer that sounds risky shows the hotline. Once a clinic is connected, on-duty clinic staff are alerted to the most serious ones, even if you don’t ask." },
  {
    icon: "info",
    title: "No clinic is connected yet",
    body: "Use made-up details, not private feelings or health details. Approved notes and alert times can be opened from our server for 24 hours, then are deleted within a day. Nobody is watching, and no real clinic is alerted.",
  },
];

function Opener({ onStart }: { onStart: () => void }) {
  useTop();
  const invited = useStored(PENDING_KEY);
  return (
    <Stage picture="green-dog">
      <Heading className="text-[length:min(3rem,17vw)]">Kumusta?</Heading>
      <p className="max-w-[30ch] text-lg text-on-deep-muted">One tap about your day. You decide what your doctor sees.</p>
      <Button variant="light" className="min-h-14 min-w-44" onClick={onStart}>
        Start
      </Button>
      {/* "Start as Ana" on the tour drops an accepted invite. */}
      {invited ? null : (
        <Link href="/tour" className={`-mb-6 text-sm ${buttonClass("ghost")}`}>
          See how it works
        </Link>
      )}
    </Stage>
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
  // So that "Start over" begins at the opener again.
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
      {/* The page opens as a growing circle, over green so that the circle shows. */}
      <div className="relative flex flex-1 flex-col">
        <div aria-hidden="true" className="absolute inset-0 bg-deep" />
        <main data-open className="relative flex w-full flex-1 flex-col bg-bg px-5 py-5">
          <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 wide:justify-center wide:gap-9">
            <Heading className="text-2xl wide:text-3xl">Before we start</Heading>
            <div className="rises flex flex-col gap-4 [--at:450ms] wide:gap-7">
              {promises.map((p) => (
                <section key={p.title} className="flex gap-3.5 wide:gap-5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
                    <Icon name={p.icon} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base wide:text-lg wide:leading-snug">{p.title}</h2>
                    <p className="mt-1 text-sm text-pretty text-muted wide:text-base">{p.body}</p>
                  </div>
                </section>
              ))}
            </div>
            {/* Not in the rising group, so it is there at once. It takes the place of Start, so a double tap must not reach it. */}
            <Settle>
              <Button className="wide:min-h-14" onClick={() => update(acceptConsent)}>Okay, I understand</Button>
            </Settle>
          </div>
        </main>
      </div>
    </>
  );
}
