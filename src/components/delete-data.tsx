"use client";

import { useRef, useState } from "react";
import { LINK_KEY } from "@/lib/session-types";
import { useStored } from "@/lib/store";
import { clearDeletion, deleteMyData, parseLink, type Deletion } from "@/lib/sync";
import { useTop } from "@/lib/use-top";
import { Doodle } from "./doodle";
import { Heading } from "./focus";
import { HotlineBanner } from "./hotline";
import { Button, Card, IconHeading } from "./ui";

/** The card on the Learned page and the question it asks first. */
export function DeleteData() {
  const link = parseLink(useStored(LINK_KEY));
  const opener = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <Card>
      <IconHeading icon="trash">Delete my data</IconHeading>
      <p className="mt-1 text-sm text-muted">Deletes your check-ins, notes and answers from this device, and what you shared from our server.</p>
      <Button ref={opener} variant="secondary" aria-haspopup="dialog" className="mt-3 w-full" onClick={() => dialog.current?.showModal()}>
        Delete my data
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm bg-transparent text-ink backdrop:bg-backdrop"
        // Safari does not focus a button on click, so the dialog cannot return focus by itself.
        onClose={() => opener.current?.focus()}
      >
        <div className="rounded-card bg-surface p-5 transition duration-300 ease-out starting:translate-y-6 starting:opacity-0">
          <h2 id="delete-title" className="text-lg">
            Delete everything?
          </h2>
          <p className="mt-1 text-sm">Your check-ins, notes and answers will be deleted.</p>
          {link ? <p className="mt-1 text-sm">{link.doctor} will no longer see your notes.</p> : null}
          <p className="mt-2 text-sm font-semibold">You can&apos;t undo this.</p>
          <div className="mt-3 flex flex-col gap-2">
            <Button variant="secondary" autoFocus onClick={() => dialog.current?.close()}>
              Keep my data
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                dialog.current?.close();
                void deleteMyData();
              }}
            >
              Delete everything
            </Button>
          </div>
        </div>
      </dialog>
    </Card>
  );
}

/** Shown in place of the opener until the patient starts again. One element throughout, so changes are announced. */
export function DeletionScreen({ deletion }: { deletion: Exclude<Deletion, "none"> }) {
  useTop();
  const asking = deletion === "deleting";
  const done = deletion === "done";
  // Only "done" after waiting arrives on its own, so focus is not pulled then. The rest answers the patient's tap.
  const [waited, setWaited] = useState(false);
  if (deletion === "waiting" && !waited) setWaited(true);
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-6 py-6">
        <div role="status" className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Doodle name="strolling" />
          {asking ? null : (
            <Heading step={deletion} polite={done && waited} className="text-xl">
              {done ? "Your data is deleted." : "Deleted from this device."}
            </Heading>
          )}
          <p className="text-lg text-muted">
            {asking
              ? "Deleting…"
              : done
                ? "It is gone from this device and from our server."
                : "We can't reach our server yet. Keep Kumusta open and we'll keep trying. Your doctor can't open that copy after 24 hours."}
          </p>
        </div>
        {asking ? null : (
          <Button className="min-h-14" onClick={clearDeletion}>
            Start again
          </Button>
        )}
      </main>
      <HotlineBanner />
    </>
  );
}
