import type { Tap } from "@/lib/state";
import { MoodFace } from "./art";

export type Day = { key: string; date: string | number; name: string; tap?: Tap; label: string; today?: boolean; selected?: boolean; href?: string; onSelect?: () => void };

const chip = "flex w-full flex-col items-center gap-0.5 rounded-2xl pt-1.5 pb-2 text-xs leading-4.5 transition-colors duration-200";

/** Days in one row. `narrow` is how many of the last ones show inside a `@container/days` with no room for ten. */
export function DayStrip({ items, label, narrow = items.length, className = "" }: { items: Day[]; label: string; narrow?: number; className?: string }) {
  return (
    <ul data-week aria-label={label} className={`slides no-print grid grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))] gap-1 ${className}`}>
      {items.map((d, i) => {
        const look = `${chip} ${d.selected ? "bg-card font-semibold text-ink" : "text-muted"}`;
        const inside = (
          <>
            <span className="sr-only">{d.label}</span>
            <span aria-hidden="true" className="contents">
              <span className={`grid size-11 place-items-center text-base font-semibold transition-[border-radius,background-color,color] duration-300 ease-out ${d.selected ? "rounded-[1.375rem] bg-accent text-on-accent" : "rounded-xl bg-card text-muted"}`}>{d.date}</span>
              {d.name}
              <span data-face className="block h-5">
                {d.tap ? <MoodFace key={d.tap} tap={d.tap} className="size-5" /> : null}
              </span>
            </span>
          </>
        );
        return (
          <li key={d.key} aria-current={d.today ? "date" : undefined} data-early={i < items.length - narrow || undefined}>
            {d.href ? (
              <a
                href={d.href}
                className={look}
                // In place of a new history entry, so Back still leaves the page in one press.
                onClick={(e) => {
                  e.preventDefault();
                  window.location.replace(d.href!);
                }}
              >
                {inside}
              </a>
            ) : d.onSelect ? (
              <button type="button" aria-pressed={!!d.selected} className={look} onClick={d.onSelect}>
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
