import type { ComponentProps, ReactNode, Ref } from "react";
import { Icon } from "./art";
import { Heading } from "./focus";

type Variant = "primary" | "secondary" | "choice" | "quiet" | "danger";

const variants: Record<Variant, string> = {
  primary: "justify-center bg-accent text-on-accent hover:bg-accent-strong",
  secondary: "justify-center border-[1.5px] border-accent bg-surface text-accent hover:bg-accent-soft",
  /** One of several answers to a question. */
  choice: "w-full border-[1.5px] border-field bg-surface text-left text-ink hover:border-accent-strong hover:bg-accent-soft",
  quiet: "justify-center font-normal! text-muted underline underline-offset-4 hover:text-ink",
  danger: "justify-center bg-danger text-on-accent",
};

/** The look of a button, also for links that act like one. */
export const buttonClass = (variant: Variant = "primary") =>
  `inline-flex min-h-11 min-w-11 items-center gap-2 rounded-btn px-5 py-2 font-semibold transition active:scale-98 ${variants[variant]}`;

export function Button({ variant = "primary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" className={`${buttonClass(variant)} disabled:bg-line disabled:text-muted ${className}`} {...props} />;
}

/** Text fields. 16 px text, so phones do not zoom in. */
export const fieldClass =
  "block w-full rounded-field border-[1.5px] border-field bg-surface p-3 text-base hover:border-accent-strong focus-visible:border-accent-strong focus-visible:outline-offset-0";

// A shadow or an edge, never both.
const tones = {
  plain: "bg-surface shadow-soft",
  marked: "bg-parol-soft",
  notice: "bg-accent-soft",
  dashed: "border border-dashed border-field",
};

export function Card({ children, tone = "plain", label }: { children: ReactNode; tone?: keyof typeof tones; label?: string }) {
  return (
    <section aria-label={label} className={`rounded-card p-4 wide:p-5 ${tones[tone]}`}>
      {children}
    </section>
  );
}

export function Screen({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-6">
      <header>
        <Heading step={title} className="text-2xl">
          {title}
        </Heading>
        {intro ? <p className="mt-2 text-muted">{intro}</p> : null}
      </header>
      {children}
    </main>
  );
}

export const HOTLINES = [
  { label: "1553", tel: "1553", note: "free from a landline" },
  { label: "0919-057-1553", tel: "09190571553", note: "Smart / TNT" },
  { label: "0917-899-8727", tel: "09178998727", note: "Globe / TM" },
];

/** Stays at the bottom of the window. Put it after the page's main element. */
export function HotlineBanner({ ref }: { ref?: Ref<HTMLElement> }) {
  return (
    <aside
      ref={ref}
      aria-label="Crisis hotline"
      className="no-print sticky bottom-(--nav-h,0px) z-20 order-last mt-auto flex flex-wrap items-center gap-x-2 border-t border-danger-line bg-danger-soft py-1 pr-3 pl-4 text-sm text-danger wide:justify-center"
    >
      <Icon name="phone" className="size-5.5 shrink-0" />
      {/* With large text the button moves to its own row, so the number stays on one line. */}
      <span className="min-w-0 flex-1 basis-28 leading-tight wide:flex-none">Need to talk to someone now?</span>
      <a href="tel:1553" className="inline-flex min-h-11 min-w-11 items-center rounded-field border-[1.5px] border-danger bg-surface px-3 font-semibold whitespace-nowrap">
        Call NCMH 1553
      </a>
    </aside>
  );
}

/** The large numbers on the safety screen. */
export function HotlineNumbers() {
  return (
    <div className="flex flex-col gap-2">
      <p>NCMH Crisis Hotline, open 24/7:</p>
      {HOTLINES.map((h) => (
        <a
          key={h.tel}
          href={`tel:${h.tel}`}
          className="flex min-h-14 items-center justify-between rounded-btn bg-danger px-4 text-on-accent"
        >
          <span className="text-xl font-semibold">{h.label}</span>
          <span className="text-sm">{h.note}</span>
        </a>
      ))}
      <p>
        If you are in danger now, call{" "}
        <a href="tel:911" className="inline-flex min-h-11 min-w-11 items-center font-semibold text-danger underline">
          911
        </a>
        .
      </p>
    </div>
  );
}
