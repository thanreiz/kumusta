import type { AppState } from "@/lib/state";
import { weekOf } from "@/lib/week";
import { MoodFace } from "./art";

const words = { good: "Good", okay: "Okay", hard: "Hard" };

export function WeekStrip({ state }: { state: AppState }) {
  return (
    <ul aria-label="This week" className="grid grid-cols-[repeat(auto-fit,minmax(2.25rem,1fr))] text-center">
      {weekOf(state).map((d) => (
        <li key={d.key} aria-current={d.today ? "date" : undefined} className={`flex flex-col items-center gap-1 rounded-full py-2 ${d.today ? "bg-parol-soft" : ""}`}>
          <span className="sr-only">
            {d.name} {d.date}, {d.tap ? words[d.tap] : "no check-in"}
          </span>
          <span aria-hidden="true" className="flex flex-col items-center gap-1">
            <b className={`text-xs ${d.today ? "text-ink" : "text-muted"}`}>{d.letter}</b>
            <span className="text-sm">{d.date}</span>
            {d.tap ? <MoodFace tap={d.tap} className="size-8" /> : <i className="size-8 rounded-full border-2 border-line" />}
            <span className="h-4 text-[0.6875rem] text-muted">{d.tap ? words[d.tap] : ""}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
