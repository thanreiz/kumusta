"use client";

import { useEffect, useRef } from "react";
import { DOCTOR, LINK_KEY } from "@/lib/session-types";
import { useStored } from "@/lib/store";
import { leave, parseLink, startSync, useSyncStatus } from "@/lib/sync";
import { Icon } from "./icon";
import { Button, Card } from "./ui";

export function SyncStarter() {
  useEffect(startSync, []);
  return null;
}

export const BAD_INVITE = "That invite didn't work. It may have ended or been used. Ask your doctor for a new one.";

/** Says who can see the approved notes, and lets the patient leave. */
export function DoctorLink() {
  const link = parseLink(useStored(LINK_KEY));
  const { waiting, failed, ended } = useSyncStatus();
  const dialog = useRef<HTMLDialogElement>(null);
  if (!link && !waiting && !failed && !ended) return null;

  return (
    <>
      {link ? (
        <button
          type="button"
          aria-haspopup="dialog"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-field text-left text-xs text-on-night-muted hover:text-on-night wide:text-sm"
          onClick={() => dialog.current?.showModal()}
        >
          <Icon name="doctor" className="size-5" />
          Connected to {link.doctor}
        </button>
      ) : null}
      <p role="status" className="w-full pb-2 text-sm text-on-night-muted empty:hidden">
        {waiting ? "Saved on this device. We'll keep trying to send it to the doctor page." : failed ? BAD_INVITE : ended ? `Session with ${DOCTOR} ended.` : null}
      </p>
      {link ? (
        <dialog ref={dialog} aria-labelledby="leave-title" className="m-auto w-[calc(100%-2rem)] max-w-sm bg-transparent text-ink backdrop:bg-backdrop">
          <Card>
            <h2 id="leave-title" className="text-lg">
              Leave {link.doctor}? They will no longer see your notes.
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="secondary" autoFocus onClick={() => dialog.current?.close()}>
                Cancel
              </Button>
              <Button onClick={leave}>Leave</Button>
            </div>
          </Card>
        </dialog>
      ) : null}
    </>
  );
}
