import type { ComponentProps, ReactNode } from "react";
import { Heading } from "./focus";
import { Icon, type IconName } from "./icon";

type Variant = "primary" | "secondary" | "choice" | "quiet" | "danger" | "light" | "ghost";

const variants: Record<Variant, string> = {
  primary: "justify-center bg-accent text-on-accent hover:bg-accent-strong",
  secondary: "justify-center bg-accent-soft text-accent-strong hover:bg-ring-deep",
  /** One of several answers to a question. */
  choice: "w-full border-[1.5px] border-field bg-surface text-left text-ink hover:border-accent-strong hover:bg-accent-soft",
  quiet: "justify-center font-normal! text-muted underline underline-offset-4 hover:text-ink",
  /** On a green screen: the main button, then a text button under it. */
  light: "justify-center bg-surface text-accent hover:bg-accent-soft",
  ghost: "justify-center font-medium! text-on-deep underline underline-offset-4",
  danger: "justify-center bg-danger text-on-accent",
};

/** The look of a button, also for links that act like one. */
export const buttonClass = (variant: Variant = "primary") =>
  `inline-flex min-h-12 min-w-11 items-center gap-2 rounded-btn px-6 py-2.5 font-semibold transition duration-150 ease-out active:scale-96 ${variants[variant]}`;

export function Button({ variant = "primary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" className={`${buttonClass(variant)} disabled:bg-line disabled:text-muted ${className}`} {...props} />;
}

/** Text fields. 16 px text, so phones do not zoom in. */
export const fieldClass =
  "block w-full rounded-field border-[1.5px] border-field bg-surface p-3 text-base hover:border-accent-strong focus-visible:border-accent-strong focus-visible:outline-offset-[-2px]";

/** On every `<details>`: it unfolds softly, where the browser can. */
export const unfold =
  "[interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden motion-safe:[&::details-content]:[transition:height_360ms_cubic-bezier(0.32,0.72,0,1),content-visibility_360ms_allow-discrete] [&[open]::details-content]:h-auto";

const tones = {
  plain: "bg-card",
  marked: "bg-gold-soft",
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

/** A section heading with its icon. Paper shows only the words. */
export function IconHeading({ icon, className = "text-lg", children, ...props }: ComponentProps<"h2"> & { icon: IconName }) {
  return (
    <h2 className={`flex items-start gap-2 ${className}`} {...props}>
      <Icon name={icon} className="size-[1.15em] text-accent print:hidden" />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </h2>
  );
}

/** `still` is for the safety screen, which never animates. */
export function Screen({ title, intro, still, children }: { title: string; intro?: ReactNode; still?: boolean; children: ReactNode }) {
  return (
    <main data-still={still || undefined} className="slides @container/screen mx-auto flex w-full max-w-xl flex-1 flex-col gap-3 px-5 py-6">
      <header className="mb-2">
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

/** The large numbers on the safety screen. */
export function HotlineNumbers() {
  return (
    <div className="flex flex-col gap-2">
      <p>NCMH Crisis Hotline, open 24/7:</p>
      {HOTLINES.map((h) => (
        <a
          key={h.tel}
          href={`tel:${h.tel}`}
          className="flex min-h-15 flex-wrap items-center justify-between gap-x-1.5 rounded-card bg-danger px-4 py-2 text-on-accent"
        >
          <span className="flex items-center gap-2.5 text-xl font-semibold">
            <Icon name="phone" />
            {h.label}
          </span>
          <span className="text-sm">{h.note}</span>
        </a>
      ))}
      <p>
        If you are in danger now, call{" "}
        <a href="tel:911" className="-mx-3 inline-flex min-h-11 items-center px-3 font-semibold text-danger underline">
          911
        </a>
        .
      </p>
    </div>
  );
}
