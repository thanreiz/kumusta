"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon, Parol } from "@/components/art";
import { Heading } from "@/components/focus";
import { BrandBar } from "@/components/nav";
import { Button, buttonClass } from "@/components/ui";
import { reviewFrom } from "@/lib/notes";
import { initialState } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { leave } from "@/lib/sync";

export default function Demo() {
  const router = useRouter();
  const started = Boolean(useAppState()?.consentAt);
  const steps = [
    {
      title: "Check in",
      about: "Be Ana. One tap after dinner.",
      action: "Start as Ana",
      // Said by the button, so nobody loses a run by surprise.
      note: started ? "Starts over. Clears progress so far." : undefined,
      go: () => {
        leave();
        update(() => initialState());
        router.push("/");
      },
    },
    {
      title: "Approve your notes",
      about: "The evening before the consult. Edit, remove, send.",
      action: "Jump to the evening before",
      go: () => {
        update((s) => ({ ...s, now: reviewFrom() }));
        router.push("/notes");
      },
    },
    {
      title: "Be the doctor",
      about: "One page. Only what Ana approved in step 2.",
      action: "Open the doctor page",
      go: () => router.push("/doctor"),
    },
  ];
  return (
    <>
      <BrandBar />
      <main className="flex flex-1 flex-col">
        <div className="bg-night px-4 pt-2 pb-8 text-center text-on-night wide:pb-12">
          <Parol look="awake" night className="mx-auto w-28 wide:w-36" />
          <Heading className="mx-auto mt-4 max-w-[12ch] text-3xl wide:max-w-none wide:text-4xl">More than “I’m okay”.</Heading>
          <p className="mx-auto mt-3 max-w-[34ch] text-lg text-on-night-muted">One tap about your day. One page for your doctor, approved by you.</p>
        </div>
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 wide:py-10">
          <ol className="grid gap-4 wide:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col rounded-card bg-surface p-4 shadow-soft wide:p-5">
                <h2 className="flex items-center gap-3 text-xl">
                  <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-lg text-accent-strong">
                    {i + 1}
                  </span>
                  {s.title}
                </h2>
                <p className="mt-2 mb-4 text-muted">{s.about}</p>
                <Button variant={i ? "secondary" : "primary"} className="mt-auto w-full" aria-describedby={s.note ? "starts-over" : undefined} onClick={s.go}>
                  {s.action}
                </Button>
                {s.note ? (
                  <p id="starts-over" className="mt-2 text-center text-sm text-muted">
                    {s.note}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
          <section className="flex flex-col gap-3 rounded-card bg-parol-soft p-4 wide:flex-row wide:items-center wide:justify-between wide:p-5">
            <div>
              <h2 className="text-lg">Have a second phone?</h2>
              <p className="mt-1">Invite Ana from the doctor page and scan the code. The approved notes appear live.</p>
            </div>
            <Link href="/doctor#invite" className={`shrink-0 ${buttonClass("secondary")}`}>
              <Icon name="people" className="size-5" />
              Try it on two devices
            </Link>
          </section>
          <p className="text-center text-sm text-muted">
            Ana and Dr. Lim are made up. Approved notes can be opened for up to 24 hours.{" "}
            <Link href="/staff" className="inline-flex min-h-11 items-center underline">
              Clinic staff log
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
