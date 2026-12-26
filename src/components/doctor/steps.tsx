import { Icon } from "@/components/art";

const steps = ["Invited", "Connected", "Notes ready"];

/**
 * The labels are generated content on purpose: the sidebar status says the same words,
 * and each status text is in the page only once. Screen readers still read them.
 */
export function Steps({ reached }: { reached: 1 | 2 }) {
  return (
    <ol aria-label="Progress" className="no-print flex py-4">
      {steps.map((label, i) => (
        <li
          key={label}
          aria-current={i === reached - 1 ? "step" : undefined}
          className={`relative flex flex-1 flex-col items-center gap-2 text-center text-sm font-semibold ${
            i < reached ? "" : "text-muted"
          } ${i ? "before:absolute before:top-[17px] before:right-[calc(50%+24px)] before:left-[calc(-50%+24px)] before:h-0.5 before:bg-field" : ""}`}
        >
          <span className={`grid size-9 place-items-center rounded-full border-2 ${i < reached ? "border-accent bg-accent text-on-accent" : "border-field bg-surface"}`}>
            {i < reached ? <Icon name="check" className="size-5" /> : <span aria-hidden="true">{i + 1}</span>}
          </span>
          <span data-label={label} className="after:content-[attr(data-label)]" />
        </li>
      ))}
    </ol>
  );
}
