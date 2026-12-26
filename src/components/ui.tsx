import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { Icon } from "./art";
import { Heading } from "./focus";

type Variant = "primary" | "secondary" | "quiet" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-strong shadow-soft",
  secondary: "bg-surface text-ink border border-line hover:border-accent",
  quiet: "text-muted hover:text-ink underline underline-offset-4",
  danger: "bg-danger text-white shadow-soft",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`min-h-11 rounded-btn px-4 py-2 text-sm font-medium disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function Chip({ selected, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`min-h-16 flex-1 rounded-btn border px-2 py-3 text-base font-semibold shadow-soft ${
        selected ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-accent hover:bg-accent-soft"
      } ${className}`}
      {...props}
    />
  );
}

const tones = {
  plain: "border border-line bg-surface",
  marked: "border-2 border-accent bg-accent-soft",
  notice: "border border-accent bg-surface",
  dashed: "border border-dashed border-line bg-surface",
};

export function Card({ children, tone = "plain", label }: { children: ReactNode; tone?: keyof typeof tones; label?: string }) {
  return (
    <section aria-label={label} className={`rounded-card p-4 shadow-soft ${tones[tone]}`}>
      {children}
    </section>
  );
}

export function Screen({ title, intro, children, wide }: { title: string; intro?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <main className={`mx-auto flex w-full flex-col gap-4 px-4 py-6 ${wide ? "max-w-3xl" : "max-w-md"}`}>
      <header>
        <Heading step={title} className="text-2xl font-bold">
          {title}
        </Heading>
        {intro ? <p className="mt-1 text-sm text-muted">{intro}</p> : null}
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

export function HotlineBanner({ urgent }: { urgent?: boolean }) {
  if (!urgent) {
    return (
      <p className="flex flex-wrap items-center gap-3 rounded-btn bg-danger-soft px-[16px] py-2 text-sm text-danger">
        <Icon name="phone" className="size-5 shrink-0" />
        {/* With large text this moves under the icon, so the number stays on one line. */}
        <span className="min-w-0 flex-1 basis-40">
          Need to talk to someone now?{" "}
          <a href="tel:1553" className="inline-flex min-h-11 items-center whitespace-nowrap font-semibold underline">
            Call NCMH 1553
          </a>
        </span>
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">NCMH Crisis Hotline, open 24/7:</p>
      {HOTLINES.map((h) => (
        <a
          key={h.tel}
          href={`tel:${h.tel}`}
          className="flex min-h-14 items-center justify-between rounded-btn bg-danger px-4 text-white shadow-soft"
        >
          <span className="text-xl font-bold">{h.label}</span>
          <span className="text-xs">{h.note}</span>
        </a>
      ))}
      <p className="text-sm">
        If you are in danger now, call{" "}
        <a href="tel:911" className="inline-flex min-h-11 items-center font-bold text-danger underline">
          911
        </a>
        .
      </p>
    </div>
  );
}
