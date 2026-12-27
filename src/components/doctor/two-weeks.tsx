import { MoodFace } from "@/components/art";
import { words } from "@/components/week-strip";
import type { Shared } from "@/lib/payload";
import type { Tap } from "@/lib/state";
import { formatDay } from "@/lib/time";
import { card } from "./card";

const rows: Tap[] = ["good", "okay", "hard"];
const SHOWN = 12;

/** One column for each day with a check-in, and its faces in the row of their word. A day without one is left out. */
export function TwoWeeks({ entries }: { entries: Shared[] }) {
  const days = new Map<string, Set<Tap>>();
  for (const e of entries) days.set(formatDay(e.at), (days.get(formatDay(e.at)) ?? new Set()).add(e.tap));
  const shown = [...days].slice(-SHOWN);
  return (
    <section aria-label="Days with a check-in" className={`no-print ${card}`}>
      <h2 className="text-base">Days with a check-in</h2>
      <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 text-sm text-muted">
        <div aria-hidden="true" className="grid grid-rows-[1.5rem_8.25rem_1.5rem]">
          <span />
          <span className="grid grid-rows-3 items-center">
            {rows.map((tap) => (
              <span key={tap}>{words[tap]}</span>
            ))}
          </span>
        </div>
        <ul aria-label="Two weeks" className="relative grid auto-cols-[minmax(0,1fr)] grid-flow-col">
          {/* The three lines the faces sit on. */}
          <li aria-hidden="true" role="presentation" className="absolute inset-x-0 top-6 grid h-33 grid-rows-3 items-center">
            {rows.map((tap) => (
              <span key={tap} className="h-px bg-line" />
            ))}
          </li>
          {shown.map(([day, taps]) => (
            <li key={day} className="relative min-w-0 text-center leading-6">
              <span className="sr-only">
                {day}: {rows.filter((tap) => taps.has(tap)).map((tap) => words[tap]).join(", ")}
              </span>
              <span aria-hidden="true" className="block">{day[0]}</span>
              <span aria-hidden="true" className="grid h-33 grid-rows-3 place-items-center">
                {rows.map((tap) => (taps.has(tap) ? <MoodFace key={tap} tap={tap} className="h-auto w-full max-w-5.5 overflow-visible" /> : <span key={tap} />))}
              </span>
              <span aria-hidden="true" className="block">{day.match(/\d+/)![0]}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
