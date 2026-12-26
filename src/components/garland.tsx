import type { CSSProperties, ReactNode } from "react";

export type Lantern = { key: string; art: ReactNode; top: string; word?: string; label: string; today?: boolean; href?: string };

/** Lanterns on a string. `narrow` is how many of the last ones show inside a `@container/hung` with no room for ten. */
export function Garland({ items, label, narrow = items.length, className = "" }: { items: Lantern[]; label: string; narrow?: number; className?: string }) {
  const hidden = Math.max(0, items.length - narrow);
  return (
    <div className={`garland no-print relative px-2 pb-3 ${className}`}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 top-0 h-(--sag) w-full" fill="none">
        <path d="M0 4Q50 44 100 4" className="stroke-parol" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
      <ul aria-label={label} className="relative grid grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))]">
        {items.map((d, i) => {
          const inside = (
            <>
              <span className="sr-only">{d.label}</span>
              <span aria-hidden="true" className="flex flex-col items-center">
                <i className="h-2 w-0.5 bg-parol" />
                {d.art}
                <span>{d.top}</span>
                {d.word ? <span>{d.word}</span> : null}
              </span>
            </>
          );
          return (
            <li
              key={d.key}
              aria-current={d.today ? "date" : undefined}
              data-early={i < hidden || undefined}
              style={{ "--t-all": (i + 0.5) / items.length, "--t-few": (i - hidden + 0.5) / (items.length - hidden) } as CSSProperties}
              className={`text-center text-xs ${d.today ? "font-semibold text-on-night" : "text-on-night-muted"}`}
            >
              {d.href ? (
                <a
                  href={d.href}
                  // In place of a new history entry, so Back still leaves the page in one press.
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.replace(d.href!);
                  }}
                  className="block min-h-11 rounded-field pb-1 hover:bg-night-raised hover:text-on-night"
                >
                  {inside}
                </a>
              ) : (
                inside
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
