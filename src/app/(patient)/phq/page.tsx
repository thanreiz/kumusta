"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Parol } from "@/components/art";
import { Heading } from "@/components/focus";
import { Icon } from "@/components/icon";
import { Button, Screen, buttonClass } from "@/components/ui";
import { ITEMS, OPTIONS, saveScore, type Form } from "@/lib/phq";
import { update, useAppState } from "@/lib/store";

export default function Phq() {
  const state = useAppState();
  const [answers, setAnswers] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const router = useRouter();
  if (!state) return null;
  const form = state.phqForm;
  const setForm = (phqForm: Form) => {
    setAnswers([]);
    update((s) => ({ ...s, phqForm }));
  };

  // The same element on both screens, so "Saved." is announced when its text arrives.
  const announce = (
    <p role="status" className="sr-only">
      {done ? "Saved." : ""}
    </p>
  );

  if (done) {
    return (
      <>
        {announce}
        <Screen title="Thank you">
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <Parol className="w-36" />
            <p>Saved. Your doctor sees it once you approve your notes.</p>
            <Link href="/" className={buttonClass("primary")}>
              Back to check-in
            </Link>
          </div>
        </Screen>
      </>
    );
  }

  const pick = (value: number) => {
    const next = [...answers, value];
    if (next.length < form) return setAnswers(next);
    let unsafe = false;
    update((s) => {
      const saved = saveScore(s, next);
      unsafe = !!saved.crisis;
      return saved;
    });
    // The safety screen takes over this page, so send them home for afterwards.
    if (unsafe) router.replace("/");
    else setDone(true);
  };

  return (
    <>
      {announce}
      <Screen title={form === 2 ? "Two questions" : "Nine questions"} intro="There are no right or wrong answers.">
        <section aria-label="Question">
          <p className="text-sm text-muted">
            {answers.length + 1} of {form}
          </p>
          <p className="mt-1">Over the last 2 weeks, how often have you been bothered by:</p>
          <Heading as="h2" step={answers.length} onlyChanges className="mt-2 text-xl wide:text-2xl">
            {ITEMS[answers.length]}
          </Heading>
          <div className="mt-4 flex flex-col gap-2">
            {OPTIONS.map((label, value) => (
              <Button key={`${answers.length}-${label}`} variant="choice" className="min-h-13" onClick={() => pick(value)}>
                {label}
              </Button>
            ))}
          </div>
          {answers.length ? (
            <Button variant="quiet" className="mt-2 justify-start! px-0!" onClick={() => setAnswers(answers.slice(0, -1))}>
              <Icon name="back" className="size-5" />
              Back
            </Button>
          ) : null}
        </section>
        {answers.length === 0 ? (
          <Button variant="quiet" className="self-start px-0!" onClick={() => setForm(form === 2 ? 9 : 2)}>
            {form === 2 ? "Use the 9 questions (every 2 weeks)" : "Use the 2 questions (weekly)"}
          </Button>
        ) : null}
      </Screen>
    </>
  );
}
