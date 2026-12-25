"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { LINK_KEY } from "@/lib/session-types";
import { useStored } from "@/lib/store";
import { leave, parseLink, startSync, useSyncStatus } from "@/lib/sync";
import { Icon } from "./art";
import { Button, Card } from "./ui";

export function SyncStarter() {
  useEffect(startSync, []);
  return null;
}

export const BAD_INVITE = "That invite didn't work. It may have ended or been used. Ask your doctor for a new one.";

/** Says who can see the approved notes, and lets the patient leave. */
export function DoctorLink({ home }: { home?: boolean }) {
  const onHome = usePathname() === "/";
  const link = parseLink(useStored(LINK_KEY));
  const { waiting, failed } = useSyncStatus();
  const dialog = useRef<HTMLDialogElement>(null);
  // The check-in page shows it in its own header.
  if (onHome !== Boolean(home) || (!link && !waiting && !failed)) return null;

  return (
    <div className={`no-print flex flex-wrap items-center justify-end gap-2 ${home ? "ml-auto" : "mx-auto w-full max-w-md px-4 pt-3"}`}>
      {link ? (
        <button
          type="button"
          aria-haspopup="dialog"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent-soft px-3 text-xs font-semibold text-accent-strong"
          onClick={() => dialog.current?.showModal()}
        >
          <Icon name="person" className="size-4" />
          Connected to {link.doctor}
        </button>
      ) : null}
      <p role="status" className="w-full text-sm text-muted empty:hidden">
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
