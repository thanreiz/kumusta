"use client";

import { useState } from "react";
import { MAX_LINE } from "@/lib/checkin";
import { setAbout } from "@/lib/notes";
import { DOCTOR } from "@/lib/session-types";
import type { AppState } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { useTop } from "@/lib/use-top";
import { Icon, Parol } from "./art";
import { Heading } from "./focus";
import { Button, HotlineBanner } from "./ui";

const screen = "mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-6 py-6";
const middle = "flex flex-1 flex-col items-center justify-center gap-4 text-center";

function QuietQuestion() {
  useTop();
  const choose = (quiet: NonNullable<AppState["quiet"]>) => update((s) => ({ ...s, quiet }));
  const choice = "flex min-h-20 w-full items-center gap-4 rounded-card border-2 border-line bg-surface px-5 text-left text-lg font-semibold hover:border-accent";
  return (
    <main className={screen}>
      <div className={middle}>
        <Parol className="w-24" />
        <Heading className="text-2xl font-bold">If I don&apos;t hear from you, what should I do?</Heading>
        <button type="button" className={choice} onClick={() => choose("nothing")}>
          <Icon name="check" className="size-7 shrink-0 text-accent" />
          Nothing, that&apos;s okay
        </button>
        <button type="button" className={choice} onClick={() => choose("hello")}>
          <Parol className="w-8 shrink-0" />
          One gentle hello
        </button>
      </div>
      <Button variant="quiet" className="self-center text-base!" onClick={() => choose("nothing")}>
        Skip
      </Button>
      <p className="text-center text-sm text-muted">You can change this anytime.</p>
      <HotlineBanner />
    </main>
  );
}

function AboutQuestion() {
  useTop();
  const [words, setWords] = useState("");
  const save = (text: string) => update((s) => setAbout(s, text));
  return (
    <main className={screen}>
      <div className={middle}>
        <Parol className="w-24" />
        <Heading className="text-2xl font-bold">
          <label htmlFor="about">Anything you want {DOCTOR} to know first?</label>
        </Heading>
        <textarea
          id="about"
          aria-describedby="about-note"
          rows={4}
          maxLength={MAX_LINE}
          value={words}
          onChange={(e) => setWords(e.target.value)}
          className="w-full rounded-btn border border-field bg-surface p-3 text-base"
        />
        <p id="about-note" className="text-sm text-muted">
          In your own words. {DOCTOR} sees it only when you approve your notes.
        </p>
      </div>
      <Button className="min-h-14 text-base!" onClick={() => save(words)}>
        Save
      </Button>
      <Button variant="quiet" className="self-center text-base!" onClick={() => save("")}>
        Skip
      </Button>
      <HotlineBanner />
    </main>
  );
}

/** The two setup questions. Rendered inside the crisis gate, so a serious line opens the safety screen at once. */
export function SetupGate({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  if (!state) return null;
  if (state.quiet === null) return <QuietQuestion />;
  if (state.about === null) return <AboutQuestion />;
  return <>{children}</>;
}
