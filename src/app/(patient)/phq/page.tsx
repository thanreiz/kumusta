"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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

  if (done) {
    return (
      <Screen title="Salamat">
        <Card>
          <p role="status">Naka-save na. Kasama ito sa makikita ng doktor mo kapag in-approve mo ang notes mo.</p>
          <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-accent underline">
            Balik sa check-in
          </Link>
        </Card>
      </Screen>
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
    <Screen title={form === 2 ? "Dalawang tanong" : "Siyam na tanong"} intro="Walang tama o maling sagot. Nasa English ang mga tanong para eksakto.">
      <Card label="Question">
        <p className="text-xs text-muted">
          {answers.length + 1} of {form}
        </p>
        <p className="mt-1 text-sm">Over the last 2 weeks, how often have you been bothered by:</p>
        <h2 className="mt-2 text-lg font-semibold">{ITEMS[answers.length]}</h2>
        <div className="mt-3 flex flex-col gap-2">
          {OPTIONS.map((label, value) => (
            <Button key={`${answers.length}-${label}`} variant="secondary" className="min-h-12 text-left" onClick={() => pick(value)}>
              {label}
            </Button>
          ))}
        </div>
        {answers.length ? (
          <Button variant="quiet" className="mt-2 px-0" onClick={() => setAnswers(answers.slice(0, -1))}>
            Balik
          </Button>
        ) : null}
      </Card>
      {answers.length === 0 ? (
        <Button variant="quiet" className="self-start px-0" onClick={() => setForm(form === 2 ? 9 : 2)}>
          {form === 2 ? "Gamitin ang 9 na tanong (kada 2 linggo)" : "Gamitin ang 2 tanong (kada linggo)"}
        </Button>
      ) : null}
    </Screen>
  );
}
