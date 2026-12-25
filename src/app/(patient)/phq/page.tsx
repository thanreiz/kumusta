"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Parol } from "@/components/art";
import { Heading } from "@/components/focus";
import { Button, Card, Screen } from "@/components/ui";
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
          <Card>
            <Parol lit className="mx-auto w-32" />
            <p>Saved. Your doctor sees it once you approve your notes.</p>
            <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-accent underline">
              Back to check-in
            </Link>
          </Card>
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
        <Card label="Question">
          <p className="text-xs text-muted">
            {answers.length + 1} of {form}
          </p>
          <p className="mt-1 text-sm">Over the last 2 weeks, how often have you been bothered by:</p>
          <Heading as="h2" step={answers.length} onlyChanges className="mt-2 text-2xl font-bold">
            {ITEMS[answers.length]}
          </Heading>
          <div className="mt-3 flex flex-col gap-2">
            {OPTIONS.map((label, value) => (
              <Button key={`${answers.length}-${label}`} variant="secondary" className="min-h-14 text-left text-base!" onClick={() => pick(value)}>
                {label}
              </Button>
            ))}
          </div>
          {answers.length ? (
            <Button variant="quiet" className="mt-2 px-0" onClick={() => setAnswers(answers.slice(0, -1))}>
              Back
            </Button>
          ) : null}
        </Card>
        {answers.length === 0 ? (
          <Button variant="quiet" className="self-start px-0" onClick={() => setForm(form === 2 ? 9 : 2)}>
            {form === 2 ? "Use the 9 questions (every 2 weeks)" : "Use the 2 questions (weekly)"}
          </Button>
        ) : null}
      </Screen>
    </>
  );
}
