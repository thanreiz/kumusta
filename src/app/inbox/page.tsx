"use client";

import { useEffect, useState } from "react";
import { Doodle } from "@/components/doodle";
import { Icon } from "@/components/icon";
import { BrandBar } from "@/components/nav";
import { Card, Screen, buttonClass } from "@/components/ui";
import { DOCTOR, INBOX_KEY, PATIENT, PATIENT_EMAIL, TOKEN, inviteFromHash } from "@/lib/session-types";
import { setStored, useStored } from "@/lib/store";
import { consultAt } from "@/lib/notes";
import { formatWhen } from "@/lib/time";

const subject = `${DOCTOR} wants to connect with you`;

export default function Inbox() {
  const stored = useStored(INBOX_KEY);
  const invite = stored && !TOKEN.test(stored) ? null : stored;
  const [open, setOpen] = useState(false);

  // The newest invite link wins, also while this page stays open.
  useEffect(() => {
    const keep = () => {
      const token = inviteFromHash(window.location.hash);
      if (token) setStored(INBOX_KEY, token);
    };
    keep();
    window.addEventListener("hashchange", keep);
    return () => window.removeEventListener("hashchange", keep);
  }, []);

  return (
    <>
      <BrandBar />
      <Screen title="Inbox" intro={PATIENT_EMAIL}>
        <p className="rounded-card bg-accent-soft px-4 py-3 text-sm">This inbox is inside Kumusta. Nothing was emailed.</p>
        {invite === undefined ? (
          <p role="status" className="text-center text-muted">
            One moment…
          </p>
        ) : invite === null ? (
          <Card>
            <Doodle name="sitting" />
            <p className="mt-3 text-center text-muted">No messages yet. Your doctor&apos;s invitation shows up here.</p>
          </Card>
        ) : (
          <>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
              className="flex min-h-16 w-full items-center gap-3 rounded-card bg-card p-4 text-left transition duration-150 ease-out active:scale-98 wide:p-5"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong @max-[15rem]/screen:hidden">
                <Icon name="mail" />
              </span>
              <span className="min-w-0 flex-1 wrap-anywhere">
                <span className="block text-xs text-muted">Kumusta</span>
                <span className="block font-semibold">{subject}</span>
              </span>
              <Icon name="chevron" className={`size-5 text-muted transition-transform duration-300 ease-out ${open ? "-rotate-90" : "rotate-90"}`} />
            </button>
            <div className="fold" data-open={open || undefined} inert={!open}>
              <div>
                <Card label="Email">
                  <p className="text-xs text-muted">From: Kumusta</p>
                  <h2 className="mt-1 text-lg">{subject}</h2>
                  <p className="mt-4 text-sm">
                    Hi {PATIENT}, your E-Konsulta consult with {DOCTOR} is on {formatWhen(consultAt)}. {DOCTOR} invites you to share how your days are going before then. {DOCTOR} only sees what you approve. Don&apos;t know {DOCTOR}? Ignore this.
                  </p>
                  {/* A full page load, so /join reads the code after the # at once. */}
                  <a
                    href={`/join#i=${invite}`}
                    className={`mt-4 w-full ${buttonClass("primary")}`}
                  >
                    Open Kumusta
                  </a>
                </Card>
              </div>
            </div>
          </>
        )}
      </Screen>
    </>
  );
}
