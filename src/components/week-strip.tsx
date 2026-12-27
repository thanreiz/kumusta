import type { AppState } from "@/lib/state";
import { weekOf } from "@/lib/week";
import { MoodFace } from "./art";

export const words = { good: "Good", okay: "Okay", hard: "Hard" };

const place = "flex w-full min-w-11 flex-col items-center gap-1 rounded-2xl py-1.5 text-xs leading-4.5";

/**
 * This week's check-ins. A day without one is left out, so it never looks like a gap.
 * The days in `open` have a note, which hangs from the day once it is picked.
 */
export function WeekStrip({ state, selected, open, onSelect }: { state: AppState; selected: string | null; open: Set<string>; onSelect: (key: string) => void }) {
  const days = weekOf(state).filter((d) => d.tap || d.today);
  // Early in the week there are places left over, so one day does not stretch across the card.
  const few = days.length < 5 ? "grid-cols-[repeat(auto-fill,minmax(max(2.75rem,calc((100%-1.5rem)/7)),1fr))]" : "grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))]";
  return (
    <ul aria-label="This week" className={`slides grid ${few}`}>
      {days.map((d) => {
        const picked = d.key === selected;
        const look = `${place} ${picked || d.today ? "font-semibold text-ink" : "text-muted"} ${picked ? "rounded-b-none bg-accent-soft pb-3 @max-[15rem]:rounded-b-2xl @max-[15rem]:pb-1.5" : "transition duration-200 ease-out"}`;
        const inside = (
          <>
            <span className="sr-only">{`${d.name} ${d.date}, ${d.tap ? words[d.tap] : "no check-in"}`}</span>
            <span aria-hidden="true" className="contents">
              <span data-face className="block size-9.5">
                {d.tap ? <MoodFace key={d.tap} tap={d.tap} className="size-9.5" /> : <span className="grid size-full place-items-center rounded-full bg-deep text-base font-semibold text-on-deep">{d.date}</span>}
              </span>
              {d.today ? "Today" : d.name.slice(0, 3)}
            </span>
          </>
        );
        return (
          <li key={d.key} aria-current={d.today ? "date" : undefined}>
            {open.has(d.key) ? (
              <button type="button" aria-expanded={picked} aria-controls={picked ? "that-day" : undefined} className={look} onClick={() => onSelect(d.key)}>
                {inside}
              </button>
            ) : (
              <div className={look}>{inside}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
