import type { AppState } from "@/lib/state";
import { weekOf } from "@/lib/week";
import { DayStrip } from "./day-strip";

export const words = { good: "Good", okay: "Okay", hard: "Hard" };

/** This week's check-ins. A day without one is left out, so it never looks like a gap. */
export function WeekStrip({ state }: { state: AppState }) {
  return (
    <DayStrip
      label="This week"
      items={weekOf(state)
        .filter((d) => d.tap || d.today)
        .map((d) => ({
          key: d.key,
          today: d.today,
          selected: d.today,
          tap: d.tap ?? undefined,
          date: d.date,
          name: d.today ? "Today" : d.name.slice(0, 3),
          label: `${d.name} ${d.date}, ${d.tap ? words[d.tap] : "no check-in"}`,
        }))}
    />
  );
}
