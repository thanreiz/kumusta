"use client";

import { useEffect, useState } from "react";
import { Card, Screen } from "@/components/ui";
import { DOCTOR, INBOX_KEY, PATIENT, PATIENT_EMAIL, TOKEN, inviteFromHash } from "@/lib/session-types";
import { setStored, useStored } from "@/lib/store";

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
    <Screen title="Inbox" intro={PATIENT_EMAIL}>
      <p className="rounded-btn bg-accent-soft px-4 py-2 text-sm">Demo inbox. No real email was sent.</p>
      {invite === undefined ? (
        <p role="status" className="text-center text-muted">
          One moment…
        </p>
      ) : invite === null ? (
        <Card>
          <p className="text-sm text-muted">No messages yet. Your doctor&apos;s invitation will show up here.</p>
        </Card>
      ) : (
        <>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="min-h-16 w-full rounded-card border border-line bg-surface p-4 text-left shadow-soft"
          >
            <span className="block text-xs text-muted">Kumusta (demo)</span>
            <span className="block font-semibold">{subject}</span>
          </button>
          {open ? (
            <Card label="Email">
              <p className="text-xs text-muted">From: Kumusta (demo)</p>
              <h2 className="font-semibold">{subject}</h2>
              <p className="mt-3 text-sm">
                Hi {PATIENT}, {DOCTOR} added you as a patient on Kumusta. Approve the connection to share check-ins before your consult. {DOCTOR} only sees what you approve. If
                you don&apos;t know {DOCTOR}, ignore this message.
              </p>
              {/* A full page load, so /join reads the code after the # at once. */}
              <a
                href={`/join#i=${invite}`}
                className="mt-4 flex min-h-11 items-center justify-center rounded-btn bg-accent px-4 text-sm font-medium text-white shadow-soft hover:bg-accent-strong"
              >
                Approve connection
              </a>
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}
