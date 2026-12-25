"use client";

import { useEffect, useRef } from "react";
import { LINK_KEY } from "@/lib/session-types";
import { useStored } from "@/lib/store";
import { leave, parseLink, startSync, useSyncStatus } from "@/lib/sync";
import { Button, Card } from "./ui";

export function SyncStarter() {
  useEffect(startSync, []);
  return null;
}

export const BAD_INVITE = "That invite didn't work. It may have ended or been used. Ask your doctor for a new one.";

/** Says who can see the approved notes, and lets the patient leave. */
export function DoctorLink() {
  const link = parseLink(useStored(LINK_KEY));
  const { waiting, failed } = useSyncStatus();
  const dialog = useRef<HTMLDialogElement>(null);
  if (!link && !waiting && !failed) return null;

  return (
    <div className="no-print mx-auto flex w-full max-w-md flex-col gap-2 px-4 pt-3">
      {link ? (
        <div className="flex items-center justify-between gap-2 rounded-btn bg-accent-soft px-4 py-1">
          <p className="text-sm font-medium">Connected to {link.doctor}</p>
          <Button variant="quiet" className="min-w-11" onClick={() => dialog.current?.showModal()}>
            Leave
          </Button>
        </div>
      ) : null}
      <p role="status" className="text-sm text-muted empty:hidden">
        {waiting ? "Saved on this device. We'll keep trying to send it to the doctor page." : failed ? BAD_INVITE : null}
      </p>
      {link ? (
        <dialog ref={dialog} aria-labelledby="leave-title" className="m-auto w-[calc(100%-2rem)] max-w-sm bg-transparent text-ink backdrop:bg-black/50">
          <Card>
            <h2 id="leave-title" className="font-semibold">
              Leave {link.doctor}? They will no longer see your notes.
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="secondary" autoFocus onClick={() => dialog.current?.close()}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  leave();
                  // This dialog is about to go, so focus moves somewhere that stays.
                  document.querySelector<HTMLElement>("nav a")?.focus();
                }}
              >
                Leave
              </Button>
            </div>
          </Card>
        </dialog>
      ) : null}
    </div>
  );
}
