import { MoodFace } from "@/components/art";
import { words } from "@/components/week-strip";
import type { Found } from "@/lib/read-first";
import { PATIENT } from "@/lib/session-types";
import { formatDay } from "@/lib/time";

/** The found sentences are underlined in red, not filled: the line stays easy to read. */
const underline =
  "bg-transparent text-ink underline decoration-danger decoration-2 underline-offset-4 print:decoration-1";

function Line({ f }: { f: Found }) {
  const text = (
    <p className="text-xl leading-snug font-bold tracking-[-0.015em] wrap-anywhere wide:text-2xl print:text-base">
      “
      {f.parts.map((p, i) =>
        p.found ? (
          <span key={i}>
            <mark className={underline}>{p.text.trimEnd()}</mark>
            {p.text.slice(p.text.trimEnd().length)}
          </span>
        ) : (
          p.text
        ),
      )}
      ”
    </p>
  );
  if (f.from === "about")
    return (
      <li className="flex flex-col gap-1 border-t border-danger-line py-4 first:border-t-0 first:pt-0 print:py-1">
        <p className="text-[0.9375rem] text-muted">
          {PATIENT}&apos;s own words
        </p>
        {text}
      </li>
    );
  const { entry } = f;
  return (
    <li className="flex items-start gap-4 border-t border-danger-line py-4 first:border-t-0 first:pt-0 print:py-1">
      <span className="flex shrink-0 flex-col items-center gap-1 text-sm font-semibold print:hidden">
        <MoodFace tap={entry.tap} className="size-12" />
        {words[entry.tap]}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {text}
        <p className="text-[0.9375rem] text-muted">
          {formatDay(entry.at)}, {entry.title}. {PATIENT} tapped “
          {words[entry.tap].toLowerCase()}”.
        </p>
      </div>
    </li>
  );
}

/** Lines Ana approved that sound serious, before anything else. Nothing found: nothing is drawn. */
export function ReadFirst({ found }: { found: Found[] }) {
  if (!found.length) return null;
  return (
    <section
      aria-label="Please read this first"
      className="rounded-card border border-danger-line bg-danger-soft p-5 wide:px-6 print:mt-2 print:rounded-none print:px-3 print:py-2"
    >
      <h2 className="mb-3 text-lg text-danger print:text-sm">
        Please read this first
      </h2>
      <ul>
        {found.map((f, i) => (
          <Line key={f.from === "about" ? "about" : f.entry.id + i} f={f} />
        ))}
      </ul>
      <p className="mt-4 text-[0.9375rem] print:mt-1 print:text-sm">
        {PATIENT} was shown the hotline right away.{" "}
        <strong>Kumusta has not contacted anyone.</strong>
      </p>
      <p className="mt-1 text-[0.9375rem] text-muted print:text-xs">
        Found by matching words. It can miss things, so please still ask.
      </p>
    </section>
  );
}
