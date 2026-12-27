"use client";

import Link from "next/link";
import { useState, type ReactNode, type Ref } from "react";
import { encode } from "uqr";
import { Ease } from "@/components/ease";
import { Icon } from "@/components/icon";
import { Button, Card, buttonClass, unfold } from "@/components/ui";
import { cancelInvite, createInvite } from "@/lib/care";
import { PATIENT_EMAIL } from "@/lib/session-types";

export const inviteProblems = {
  busy: "Too many invites just now. Please wait a minute and try again.",
  unavailable: "Couldn't create the invite right now. Please try again.",
};

export function InviteForm() {
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  return (
    <Ease className="w-full">
      <div id="invite" className="no-print flex flex-col items-center gap-3">
        <p className="text-sm text-muted">
          <span className="sr-only">Patient email: </span>
          {PATIENT_EMAIL}
        </p>
        <Button
          disabled={sending}
          onClick={async () => {
            setSending(true);
            setProblem("");
            const result = await createInvite();
            setSending(false);
            if (result !== "ok") setProblem(inviteProblems[result]);
            // The QR code is at the top, and this button may be far below it.
            else window.scrollTo(0, 0);
          }}
        >
          <Icon name="invite" className="size-5" />
          Invite patient
        </Button>
        <p role="status" className="text-sm text-danger empty:hidden">
          {problem}
        </p>
      </div>
    </Ease>
  );
}

/** A rarely needed thing, closed until asked for. */
export function ClosedRow({ label, children, ref }: { label: ReactNode; children: ReactNode; ref?: Ref<HTMLDetailsElement> }) {
  return (
    <details ref={ref} className={`group/row rounded-card bg-card shadow-soft ${unfold}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-card px-4 text-sm font-medium wide:px-5 text-accent-strong [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 wrap-anywhere">{label}</span>
        <Icon name="chevron" className="size-4 shrink-0 rotate-90 transition-transform duration-300 ease-out group-open/row:-rotate-90" />
      </summary>
      <div className="px-4 pt-1 pb-4 wide:px-5">{children}</div>
    </details>
  );
}

function Qr({ url }: { url: string }) {
  const { data, size } = encode(url, { border: 4 });
  const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return (
    <svg role="img" aria-label="QR code for the inbox link" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="h-auto w-full max-w-[17rem] rounded-btn border border-line bg-white wide:max-w-[19rem]">
      <path d={path} className="fill-ink" />
    </svg>
  );
}

/** Give it `key={inviteToken}`, so a new invite starts without old messages. */
export function InviteOpen({ inviteToken }: { inviteToken: string }) {
  const [message, setMessage] = useState("");
  const [showUrl, setShowUrl] = useState(false);
  const path = `/inbox#i=${inviteToken}`;
  const url = window.location.origin + path;

  return (
    <Card label="Invitation">
      <div className="flex flex-col items-center gap-6 p-2 wide:flex-row wide:justify-center wide:gap-10">
        <Qr url={url} />
        <div className="flex min-w-0 flex-col items-center gap-4 text-center wide:max-w-sm wide:items-start wide:self-start wide:pt-12 wide:text-left">
          <p className="text-lg leading-relaxed">{"The invitation is in Ana's Kumusta inbox. Nothing was emailed. It works once and ends in 24 hours."}</p>
          <Link href={path} className={buttonClass("primary")}>
            <Icon name="mail" className="size-5" />
            Open Ana’s inbox
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-x-2 wide:justify-start">
            <Button
              variant="quiet"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setMessage("Link copied.");
                } catch {
                  setMessage("Couldn't copy. Select the link below.");
                  setShowUrl(true);
                }
              }}
            >
              Copy link
            </Button>
            <Button
              variant="quiet"
              onClick={async () => {
                if (!(await cancelInvite())) setMessage("Couldn't cancel right now. Please try again.");
              }}
            >
              Cancel invite
            </Button>
          </div>
          <p role="status" className="text-sm empty:hidden">
            {message}
          </p>
          {showUrl ? <p className="w-full text-sm select-all break-all">{url}</p> : null}
        </div>
      </div>
    </Card>
  );
}
