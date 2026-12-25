"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/art";
import { Button, Card, Screen } from "@/components/ui";
import { reviewFrom } from "@/lib/notes";
import { initialState } from "@/lib/state";
import { update } from "@/lib/store";
import { leave } from "@/lib/sync";

export default function Demo() {
  const router = useRouter();
  const steps = [
    {
      title: "1. Check-in after an event",
      icon: "check" as const,
      about: "Starts over with Ana’s made-up data. Consent first, then one tap.",
      action: "Start over",
      go: () => {
        leave();
        update(() => initialState());
        router.push("/");
      },
    },
    {
      title: "2. Notes, the evening before the consult",
      icon: "notes" as const,
      about: "Remove, mark a topic, approve.",
      action: "Jump to the evening before",
      go: () => {
        update((s) => ({ ...s, now: reviewFrom() }));
        router.push("/notes");
      },
    },
    {
      title: "3. Doctor page",
      icon: "clipboard" as const,
      about: "Only what the patient approved.",
      action: "Open the doctor page",
      go: () => router.push("/doctor"),
    },
  ];
  return (
    <Screen title="Kumusta demo" intro="Three moments. All data is made up. What the patient approves can be opened on your doctor's device for up to 24 hours.">
      {steps.map((s) => (
        <Card key={s.title} label={s.title}>
          <h2 className="flex items-center gap-2 font-semibold">
            <Icon name={s.icon} className="size-6 shrink-0 text-accent" />
            {s.title}
          </h2>
          <p className="mt-1 text-sm text-muted">{s.about}</p>
          <Button className="mt-3 w-full" onClick={s.go}>
            {s.action}
          </Button>
        </Card>
      ))}
      <Link href="/staff" className="inline-flex min-h-11 items-center self-start text-sm text-muted underline">
        Clinic staff log (alerts and reach-out requests)
      </Link>
    </Screen>
  );
}
