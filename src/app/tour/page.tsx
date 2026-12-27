"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoldLines } from "@/components/art";
import { Doodle } from "@/components/doodle";
import { Heading } from "@/components/focus";
import { Icon } from "@/components/icon";
import { MoveClock } from "@/components/move-clock";
import { BrandBar } from "@/components/nav";
import { Button, buttonClass } from "@/components/ui";
import { restartDemo } from "@/lib/care";
import { reviewFrom } from "@/lib/notes";
import { update, useAppState } from "@/lib/store";

export default function Tour() {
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
        restartDemo();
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
        <div className="relative overflow-hidden bg-deep text-on-deep">
          {/* A fixed size on wider screens, or the lines are stretched and cropped away. */}
          <div aria-hidden="true" className="absolute inset-0 sm:bottom-auto sm:left-auto sm:h-[820px] sm:w-[390px]">
            <GoldLines />
          </div>
          <Doodle name="green-book" className="relative mx-auto mt-6 h-48 w-64 object-contain wide:h-60" />
          <div className="rises relative px-4 pt-2 pb-8 text-center wide:pb-12 [--at:600ms]">
            <Heading className="mx-auto max-w-[12ch] text-3xl wide:max-w-none wide:text-4xl">More than “I’m okay”.</Heading>
            <p className="mx-auto mt-3 max-w-[34ch] text-lg text-on-deep-muted">One tap about your day. One page for your doctor, approved by you.</p>
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 wide:py-10">
          <ol className="rises grid grid-cols-1 gap-4 wide:grid-cols-3 [--at:750ms]">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col rounded-card bg-card p-5">
                <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl wrap-anywhere">
                  <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-lg text-accent-strong">
                    {i + 1}
                  </span>
                  {s.title}
                </h2>
                <p className="mt-4 mb-4 text-muted">{s.about}</p>
                <div className="mt-auto">
                  {s.note ? (
                    <p id="starts-over" className="mb-2 text-center text-sm text-muted">
                      {s.note}
                    </p>
                  ) : null}
                  <Button variant={i ? "secondary" : "primary"} className={`w-full px-3! `} aria-describedby={s.note ? "starts-over" : undefined} onClick={s.go}>
                    {s.action}
                  </Button>
                </div>
              </li>
            ))}
          </ol>
          <MoveClock />
          <section className="flex flex-col gap-3 rounded-card bg-gold-soft p-5 wide:flex-row wide:items-center wide:justify-between">
            <div>
              <h2 className="text-lg">Have a second phone?</h2>
              <p className="mt-2">Invite Ana from the doctor page and scan the code. The approved notes appear live.</p>
            </div>
            <Link href="/doctor#invite" className={`shrink-0 ${buttonClass("secondary")} bg-surface!`}>
              <Icon name="people" className="size-5" />
              Try it on two devices
            </Link>
          </section>
          <p className="text-center text-sm text-muted">
            Ana and Dr. Lim are sample people. Approved notes can be opened for up to 24 hours.{" "}
            <Link href="/staff" className="-my-3 inline-flex min-h-11 items-center underline">
              Clinic staff log
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
