"use client";

import { useState } from "react";
import { MAX_LINE, leaveLine } from "@/lib/checkin";
import { setAbout } from "@/lib/notes";
import { DOCTOR } from "@/lib/session-types";
import type { AppState } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { useTop } from "@/lib/use-top";
import { Doodle } from "./doodle";
import { Heading } from "./focus";
import { HotlineIfHeard } from "./hotline";
import { Icon } from "./icon";
import { Button, fieldClass } from "./ui";
import { useCheckOnLeave } from "./write-field";

const screen = "slides mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-5 py-6";
/** One answer as a grey row. */
export const answerRow = "min-h-15 border-transparent! bg-card! hover:bg-accent-soft!";
const middle = "flex flex-1 flex-col items-center justify-center gap-4 text-center";

function QuietQuestion() {
  useTop();
  const choose = (quiet: NonNullable<AppState["quiet"]>) => update((s) => ({ ...s, quiet }));
  return (
    <main className={screen}>
      <div className={middle}>
        <Doodle name="reading-side" />
        <Heading className="text-2xl">If I don&apos;t hear from you, tell me what you&apos;d like</Heading>
        <Button variant="choice" className={answerRow} onClick={() => choose("nothing")}>
          <Icon name="mute" className="size-6 text-accent" />
          Nothing, that&apos;s okay
        </Button>
        <Button variant="choice" className={answerRow} onClick={() => choose("hello")}>
          <Icon name="wave" className="size-6 text-accent" />
          One gentle hello
        </Button>
        <p className="text-sm text-muted">You can change this anytime.</p>
      </div>
      <Button variant="quiet" className="self-center" onClick={() => choose("nothing")}>
        Skip
      </Button>
    </main>
  );
}

function AboutQuestion() {
  useTop();
  const [words, setWords] = useState("");
  const typed = useCheckOnLeave("about");
  const save = (text: string) => update((s) => setAbout(s, text));
  return (
    <main className={screen}>
      <div className={middle}>
        <Doodle name="loving" />
        <Heading className="text-2xl">
          <label htmlFor="about">Anything you want {DOCTOR} to know first?</label>
        </Heading>
        <textarea
          id="about"
          aria-describedby="about-note"
          rows={4}
          maxLength={MAX_LINE}
          value={words}
          onChange={(e) => {
            typed(e.target.value);
            setWords(e.target.value);
          }}
          className={fieldClass}
        />
        <p id="about-note" className="text-sm text-muted">
          In your own words. {DOCTOR} sees it only when you approve your notes.
        </p>
      </div>
      <Button className="min-h-14" onClick={() => save(words)}>
        Save
      </Button>
      <Button variant="quiet" className="self-center" onClick={() => update((s) => leaveLine(setAbout(s, ""), "about", words))}>
        Skip
      </Button>
    </main>
  );
}

/** The two setup questions. Rendered inside the crisis gate, so a serious line opens the safety screen at once. */
export function SetupGate({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  if (!state) return null;
  if (state.quiet === null || state.about === null) {
    return (
      <>
        {state.quiet === null ? <QuietQuestion /> : <AboutQuestion />}
        <HotlineIfHeard />
      </>
    );
  }
  return <>{children}</>;
}
