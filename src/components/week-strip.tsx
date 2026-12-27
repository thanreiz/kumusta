import type { AppState } from "@/lib/state";
import { weekOf } from "@/lib/week";
import { DayStrip } from "./day-strip";

export const words = { good: "Good", okay: "Okay", hard: "Hard" };

/**
 * This week's check-ins. A day without one is left out, so it never looks like a gap.
 * Today and the days in `open` can be picked.
 */
export function WeekStrip({ state, selected, open, onSelect, className }: { state: AppState; selected: string; open: Set<string>; onSelect: (key: string) => void; className?: string }) {
  const days = weekOf(state).filter((d) => d.tap || d.today);
  // Early in the week there are places left over, so one day does not stretch across the page.
  const few = days.length < 5 ? "grid-cols-[repeat(auto-fill,minmax(max(2.75rem,calc((100%-1.5rem)/7)),1fr))]!" : "";
  return (
    <DayStrip
      label="This week"
      className={`${few} ${className ?? ""}`}
      items={days.map((d) => ({
          key: d.key,
          today: d.today,
          selected: d.key === selected,
          onSelect: d.today || open.has(d.key) ? () => onSelect(d.key) : undefined,
          tap: d.tap ?? undefined,
          date: d.date,
          name: d.today ? "Today" : d.name.slice(0, 3),
          label: `${d.name} ${d.date}, ${d.tap ? words[d.tap] : "no check-in"}`,
        }))}
    />
  );
}
