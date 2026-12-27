"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useHeight } from "@/lib/use-height";
import { useMelt } from "@/lib/use-melt";
import { Arcs, Logo } from "./art";
import { DoctorLink } from "./doctor-link";
import { HotlineBanner, HotlineIfHeard } from "./hotline";
import { Icon, type IconName } from "./icon";
import { SafetyReply } from "./safety-reply";

const links: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Check-in", icon: "checkin" },
  { href: "/notes", label: "My notes", icon: "notes" },
  { href: "/ai-view", label: "AI view", icon: "eye" },
  { href: "/learned", label: "Learned", icon: "learned" },
];

const wave = "M0 20Q25 0 50 20T100 20T150 20T200 20V100H0Z";

/** The rectangle behind the current tab slides over from the last one, and takes its width on the way. */
function useSlide(path: string) {
  const pill = useRef<HTMLDivElement>(null);
  const last = useRef(path);
  // Where the rectangle was when another tab was tapped before it arrived.
  const cut = useRef<{ x: number; width: number } | null>(null);
  useEffect(() => {
    const from = last.current;
    last.current = path;
    if (from === path || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tab = (href: string) => pill.current!.querySelector<HTMLElement>(`a[href="${href}"]`);
    const [old, now] = [tab(from), tab(path)];
    const mark = now?.querySelector("[data-mark]");
    if (!old || !now || !mark) return;
    const end = now.getBoundingClientRect();
    const start = cut.current ?? old.getBoundingClientRect();
    cut.current = null;
    const slide = mark.animate(
      [
        { transform: `translateX(${start.x - end.x}px)`, width: `${start.width}px` },
        { transform: "none", width: `${end.width}px` },
      ],
      { duration: 380, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
    );
    return () => {
      const done = slide.effect?.getComputedTiming().progress;
      if (done != null) cut.current = { x: start.x + (end.x - start.x) * done, width: start.width + (end.width - start.width) * done };
      slide.cancel();
    };
  }, [path]);
  return pill;
}

/** The short check stands alone: no header and no navigation, only its own way back. */
const isAlone = (path: string) => path === "/phq";

/** The navigation at the bottom of the patient pages, with the hotline above it on the check-in. */
export function Dock() {
  const path = usePathname();
  return (
    <>
      {path === "/" ? <HotlineBanner /> : <HotlineIfHeard />}
      {isAlone(path) ? null : <Tabs path={path} />}
    </>
  );
}

/** On a computer these sit in the header. */
function Tabs({ path }: { path: string }) {
  const nav = useRef<HTMLElement>(null);
  const pill = useSlide(path);
  const melt = useMelt(path);
  useHeight(nav, "--nav-h");

  return (
    <nav
      ref={nav}
      aria-label="Main"
      className={`tabs no-print sticky bottom-0 z-20 order-last bg-bg px-[12px] pb-[12px] wide:absolute wide:top-3.5 wide:right-12 wide:bottom-auto wide:bg-transparent wide:p-0 ${path === "/" ? "" : "pt-[12px]"}`}
    >
      <div ref={pill} className="relative isolate overflow-hidden rounded-card bg-accent-soft max-wide:focus-within:outline-offset-0 wide:rounded-none wide:bg-transparent">
        {["fill-leaf", "fill-deep"].map((fill) => (
          <svg key={fill} viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true" className={`fills absolute bottom-0 left-0 -z-10 h-[150%] w-[200%] wide:hidden ${fill}`}>
            <path d={wave} />
          </svg>
        ))}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] p-[6px] wide:flex wide:gap-1 wide:p-0">
          {links.map((l) => {
            const on = path === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                onNavigate={(e) => {
                  if (melt(l.href)) e.preventDefault();
                }}
                aria-current={on ? "page" : undefined}
                className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[calc(var(--radius-card)-6px)] text-xs transition-colors duration-[380ms] ease-in-out -outline-offset-4! focus-visible:outline-focus-deep! wide:min-h-12 wide:flex-row wide:gap-2 wide:rounded-field wide:px-3 wide:text-sm ${
                  on ? "font-semibold text-on-deep" : "text-on-deep-muted hover:text-on-deep wide:hover:bg-deep-raised"
                }`}
              >
                {on ? <span data-mark aria-hidden="true" className="absolute inset-y-0 left-0 -z-10 w-full rounded-[inherit] bg-leaf" /> : null}
                <Icon name={l.icon} />
                {l.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

/** The logo and the doctor chip share this row. On a computer it leaves room for the navigation. */
export const topRow = "flex min-h-14 flex-wrap items-center justify-between gap-x-3 px-5 wide:min-h-19 wide:py-3 wide:justify-start wide:gap-x-8 wide:pr-[32rem] wide:pl-12";
export const logoText = "flex items-center gap-2 text-xl leading-none font-semibold tracking-[-0.015em] wide:text-2xl";

/** The header on pages outside the patient's own screens. */
export function BrandBar() {
  return (
    <header className={`no-print bg-deep text-on-deep ${topRow}`}>
      <Link href="/" className={`min-h-11 rounded-field ${logoText}`}>
        <Logo />
      </Link>
    </header>
  );
}

/** The header on every page but the check-in, which has its own with the week in it, and the short check. */
export function TopBar() {
  const path = usePathname();
  if (path === "/" || isAlone(path)) return null;
  return (
    <>
      <header className={`no-print relative bg-deep text-on-deep ${topRow}`}>
        {/* A new one for each tab, so it is drawn again. */}
        <Arcs key={path} />
        <Link href="/" className={`relative min-h-11 rounded-field ${logoText}`}>
          <Logo />
        </Link>
        <DoctorLink />
      </header>
      {/* These go on in green under the header, so it is part of that. */}
      {path === "/notes" || path === "/learned" || path === "/ai-view" ? null : <SafetyReply />}
    </>
  );
}
