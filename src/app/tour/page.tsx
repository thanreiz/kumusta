"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoldLines } from "@/components/art";
import { Heading } from "@/components/focus";
import { Icon } from "@/components/icon";
import { MoveClock } from "@/components/move-clock";
import { BrandBar } from "@/components/nav";
import { Button, buttonClass } from "@/components/ui";
import { restartDemo } from "@/lib/care";
import { reviewFrom } from "@/lib/notes";
import { update, useAppState } from "@/lib/store";
// The same pictures as the README, so there is one set to keep up to date.
import checkIn from "../../../docs/screenshots/check-in.png";
import doctor from "../../../docs/screenshots/doctor.png";
import myNotes from "../../../docs/screenshots/my-notes.png";

export default function Tour() {
  const router = useRouter();
  const started = Boolean(useAppState()?.consentAt);
  const start = () => {
    restartDemo();
    router.push("/");
  };
  const steps = [
    {
      title: "Approve your notes",
      about: "The evening before the consult. Edit, remove, send.",
      action: "Jump to the evening before",
      picture: myNotes,
      look: "mx-auto w-full max-w-75",
      go: () => {
        update((s) => ({ ...s, now: reviewFrom() }));
        router.push("/notes");
      },
    },
    {
      title: "Be the doctor",
      about: "One page. Only what Ana approved.",
      action: "Open the doctor page",
      picture: doctor,
      look: "w-140 max-w-none",
      go: () => router.push("/doctor"),
    },
  ];
  return (
    <>
      <BrandBar />
      <main className="flex flex-1 flex-col">
        <div className="grain relative overflow-clip rounded-b-[28px] bg-deep text-on-deep">
          {/* Small on a phone, so the lines stay off the words. They fade out towards the header. */}
          <div aria-hidden="true" className="absolute top-0 right-0 h-[357px] w-[170px] mask-[linear-gradient(transparent,black_3rem,transparent_7rem)] wide:h-[820px] wide:w-[390px] wide:mask-[linear-gradient(to_right,transparent,black_60%),linear-gradient(transparent,black_5rem)] wide:mask-intersect">
            <GoldLines />
          </div>
          <div className="relative mx-auto flex max-w-5xl flex-col gap-7 px-5 pt-4 wide:h-121 wide:flex-row wide:justify-between wide:pt-2">
            <div className="rises wide:pt-14">
              <Heading className="max-w-[9ch] text-3xl wide:text-[3.75rem]">More than “I’m okay”.</Heading>
              <p className="mt-3 max-w-[30ch] text-lg text-on-deep-muted wide:text-xl wide:font-normal">One tap about your day. One page for your doctor, approved by you.</p>
              <Button variant="light" className="mt-5 w-full wide:w-65" aria-describedby={started ? "starts-over" : undefined} onClick={start}>
                Start as Ana
              </Button>
              {/* Said by the button, so nobody loses a run by surprise. */}
              {started ? (
                <p id="starts-over" className="mt-2 text-center text-sm text-on-deep-muted wide:text-left">
                  Starts over. Clears progress so far.
                </p>
              ) : null}
            </div>
            <div className="rises mx-auto h-83 w-68 shrink-0 wide:mx-0 wide:h-full wide:w-85 [--at:200ms]">
              <div className="h-full overflow-clip rounded-t-[36px] border-8 border-b-0 border-deep-raised">
                <Image src={checkIn} alt="" sizes="340px" loading="eager" className="w-full" />
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-5 py-5 wide:gap-5 wide:py-7">
          <ul className="rises grid grid-cols-1 gap-4 wide:grid-cols-2 wide:gap-5 [--at:350ms]">
            {steps.map((s) => (
              <li key={s.title} className="flex flex-col overflow-clip rounded-card bg-card">
                <div className="h-57 overflow-clip bg-accent-soft px-5 pt-5 wide:h-70 wide:px-7 wide:pt-7">
                  <Image src={s.picture} alt="" sizes="560px" loading="eager" className={`rounded-t-2xl ${s.look}`} />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-xl">{s.title}</h2>
                  <p className="mt-2 mb-4 text-muted">{s.about}</p>
                  <Button variant="secondary" className="mt-auto w-full px-3!" onClick={s.go}>
                    {s.action}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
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
