import { IconHeading } from "@/components/ui";
import { PATIENT } from "@/lib/session-types";
import { card } from "./card";

/** What the patient asked the doctor to know first, as they wrote it. */
export function OwnWords({ text }: { text: string }) {
  return (
    <section aria-label="In the patient's own words" className={card}>
      <IconHeading icon="quote" className="text-base print:text-sm">
        {PATIENT}&apos;s own words
      </IconHeading>
      <blockquote className="mt-3 text-lg leading-snug font-medium whitespace-pre-line wrap-anywhere print:mt-1 print:text-base print:font-normal">“{text}”</blockquote>
    </section>
  );
}
