"use client";

import Link from "next/link";
import { useState } from "react";
import { Stage } from "@/components/art";
import { Heading } from "@/components/focus";
import { Icon } from "@/components/icon";
import { Button, buttonClass } from "@/components/ui";
import { createInvite } from "@/lib/care";
import { PATIENT } from "@/lib/session-types";
import { inviteProblems } from "./invite";

/** A button that deletes, with its question asked in the same place first. It opens eased where the browser can. False from `run` means nothing changed. */
export function Confirm({ action, question, quiet, run }: { action: string; question: string; quiet?: boolean; run: () => Promise<boolean> }) {
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      {asking ? (
        <div className="flex h-auto flex-col gap-2 overflow-clip [interpolate-size:allow-keywords] transition-[height] duration-300 ease-out starting:h-0">
          <p className="text-sm font-semibold">{question}</p>
          <Button
            disabled={sending}
            onClick={async () => {
              setSending(true);
              const done = await run();
              setSending(false);
              setFailed(!done);
              setAsking(!done);
            }}
          >
            <Icon name="trash" className="size-5" />
            Yes, delete
          </Button>
          {/* Focus starts here, so a repeated Enter cannot delete. */}
          <Button variant="quiet" autoFocus onClick={() => (setAsking(false), setFailed(false))}>
            Not yet
          </Button>
        </div>
      ) : (
        <Button variant={quiet ? "quiet" : "primary"} onClick={() => setAsking(true)}>
          {action}
        </Button>
      )}
      <p role="status" className="text-sm text-danger empty:hidden">
        {failed ? "Couldn't reach the server, so nothing was deleted. Please try again." : ""}
      </p>
    </div>
  );
}

/** The whole page once the consult is over. */
export function Finished() {
  const [problem, setProblem] = useState("");
  return (
    <Stage picture="green-hello" open>
      <Heading className="text-3xl">Consult finished.</Heading>
      <p className="text-on-deep-muted">
        {PATIENT}&apos;s shared notes are deleted. {PATIENT} keeps every check-in.
      </p>
      <Link href="/tour" className={`mt-2 w-full ${buttonClass("light")}`}>
        Back to the start
      </Link>
      <Button
        variant="ghost"
        className="w-full"
        onClick={async () => {
          const result = await createInvite();
          if (result === "ok") window.scrollTo(0, 0);
          else setProblem(inviteProblems[result]);
        }}
      >
        <Icon name="invite" className="size-5" />
        Invite {PATIENT} again
      </Button>
      <p role="status" className="rounded-card bg-surface px-4 py-2 text-sm text-danger empty:sr-only">
        {problem}
      </p>
    </Stage>
  );
}
