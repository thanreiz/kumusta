import type { AppState } from "@/lib/state";
import { weekOf } from "@/lib/week";
import { MoodFace, Parol } from "./art";
import { Garland } from "./garland";

export const words = { good: "Good", okay: "Okay", hard: "Hard" };

/** This week's check-ins. A day without one is left out, so it never looks like a gap. */
export function WeekStrip({ state }: { state: AppState }) {
  return (
    <Garland
      label="This week"
      className="wide:px-12"
      items={weekOf(state)
        .filter((d) => d.tap || d.today)
        .map((d) => ({
          key: d.key,
          today: d.today,
          art: d.tap ? <MoodFace tap={d.tap} className="mb-1 size-7 wide:size-9" /> : <Parol night className="w-8 wide:w-11" />,
          top: d.today ? "Today" : `${d.name.slice(0, 3)} ${d.date}`,
          word: d.tap ? words[d.tap] : undefined,
          label: `${d.name} ${d.date}, ${d.tap ? words[d.tap] : "no check-in"}`,
        }))}
    />
  );
}
