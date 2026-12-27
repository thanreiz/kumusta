"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Band, Stage } from "@/components/art";
import { Doodle } from "@/components/doodle";
import { Ease } from "@/components/ease";
import { Heading } from "@/components/focus";
import { Icon } from "@/components/icon";
import { SafetyReply } from "@/components/safety-reply";
import { answerRow } from "@/components/setup-gate";
import { Button, buttonClass } from "@/components/ui";
import { ITEMS, OPTIONS, saveScore, type Form } from "@/lib/phq";
import { update, useAppState } from "@/lib/store";

const question = "text-2xl wide:text-3xl";
const column = "relative mx-auto w-full max-w-[44rem]";

/** Longer questions than this are smaller and take their own room, eased. */
const ROOM = 60;

export default function Phq() {
  const state = useAppState();
  const [answers, setAnswers] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  // The first question leaves focus to the screen's own heading.
  const [moved, setMoved] = useState(false);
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
        <Stage picture="green-heart">
          <Heading className="text-3xl">Thank you</Heading>
          <p className="text-balance">Saved. Your doctor sees it once you approve your notes.</p>
          <Link href="/" className={`w-full ${buttonClass("light")}`}>
            Back to check-in
          </Link>
        </Stage>
      </>
    );
  }

  const pick = (value: number) => {
    const next = [...answers, value];
    if (next.length < form) {
      setMoved(true);
      return setAnswers(next);
    }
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

  /** To the question before, or from the first one to the page it was opened from. */
  const back = () => {
    if (!answers.length) return router.push(new URLSearchParams(location.search).get("from") === "notes" ? "/notes" : "/");
    setMoved(true);
    setAnswers(answers.slice(0, -1));
  };

  return (
    <>
      {announce}
      <main className="flex flex-1 flex-col">
        <Heading step={form} className="sr-only">
          {form === 2 ? "Two questions" : "Nine questions"}
        </Heading>
        <section aria-label="Question" className="contents">
          <Band left="w-[calc(50%-24rem)]" className="pb-14 wide:pt-6 wide:pb-18">
            <div className={column}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <button type="button" className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-field font-semibold hover:underline hover:underline-offset-4" onClick={back}>
                  <Icon name="back" className="size-4.5" />
                  Back
                </button>
                <p className="text-on-deep-muted">
                  {answers.length + 1} of {form}
                </p>
              </div>
              <div aria-hidden="true" className="mt-1 h-1 overflow-hidden rounded-full bg-deep-raised">
                <div className="h-full rounded-full bg-gold transition-[width] duration-300 ease-move" style={{ width: `${((answers.length + 1) / form) * 100}%` }} />
              </div>
              <SafetyReply className="text-on-deep" />
              <div className="mt-4 flex flex-col gap-3 wide:mt-8 wide:flex-row-reverse wide:items-center wide:gap-8">
                {/* Left out on a short screen, so the answers stay in view. */}
                <Doodle name="green-wait" className="mx-auto h-28 w-44 shrink-0 object-contain wide:h-44 wide:w-56 [@media(max-height:680px)]:hidden" />
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <p className="text-balance text-on-deep-muted">Over the last 2 weeks, how often have you been bothered by:</p>
                  {/* Room for all but the few longest questions, so the answers stay where they are and the last one stays in view on a phone. */}
                  <Ease className="mt-2">
                    <div className="grid grid-cols-[minmax(0,1fr)]">
                      {/* A new element for each question, so after the first move it takes focus as it arrives. */}
                      <Heading key={answers.length} as="h2" onlyChanges={!moved} className={`${ITEMS[answers.length].length > ROOM ? "text-lg wide:text-2xl" : question} [grid-area:1/1]`}>
                        {ITEMS[answers.length]}
                      </Heading>
                      {ITEMS.slice(0, form).filter((item) => item.length <= ROOM).map((item) => (
                        <span key={item} aria-hidden="true" className={`${question} invisible block font-bold leading-[1.14] tracking-[-0.015em] text-balance [grid-area:1/1]`}>
                          {item}
                        </span>
                      ))}
                    </div>
                  </Ease>
                </div>
              </div>
            </div>
          </Band>
          {/* The answers overlap the green, like the cards on the other pages. */}
          <div className="relative -mt-9 px-5 pb-4 wide:-mt-11">
            <div className={`slides flex flex-col gap-2 ${column}`}>
              {OPTIONS.map((label, value) => (
                <Button key={label} variant="choice" className={`shadow-soft ${answerRow}`} onClick={() => pick(value)}>
                  {label}
                </Button>
              ))}
              {/* Its room stays on the later questions, so nothing moves. */}
              <div className="mt-1 min-h-12">
                {answers.length ? null : (
                  <Button variant="quiet" className="px-0! text-left" onClick={() => setForm(form === 2 ? 9 : 2)}>
                    {form === 2 ? "Use the 9 questions (every 2 weeks)" : "Use the 2 questions (weekly)"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
