"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useHeight } from "@/lib/use-height";
import { Logo } from "./art";
import { DoctorLink } from "./doctor-link";
import { HotlineBanner } from "./hotline";
import { Icon, type IconName } from "./icon";
import { SafetyReply } from "./safety-reply";

const links: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Check-in", icon: "checkin" },
  { href: "/notes", label: "My notes", icon: "notes" },
  { href: "/ai-view", label: "AI view", icon: "eye" },
  { href: "/learned", label: "Learned", icon: "learned" },
];

const wave = "M0 20Q25 0 50 20T100 20T150 20T200 20V100H0Z";

/** A white dot that travels from the last tab's icon to this one's. */
function useDot(path: string) {
  const pill = useRef<HTMLDivElement>(null);
  const last = useRef(path);
  useEffect(() => {
    const from = last.current;
    last.current = path;
    if (from === path || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = pill.current!.getBoundingClientRect();
    const middle = (href: string) => {
      const r = pill.current!.querySelector(`a[href="${href}"] svg`)?.getBoundingClientRect();
      return r ? [r.x + r.width / 2 - box.x, r.y + r.height / 2 - box.y] : null;
    };
    const [a, b] = [middle(from), middle(path)];
    if (!a || !b) return;
    const dot = document.createElement("i");
    dot.setAttribute("aria-hidden", "true");
    dot.className = "pointer-events-none absolute top-0 left-0 -m-[5px] size-2.5 rounded-full bg-surface";
    pill.current!.append(dot);
    dot
      .animate(
        [
          { transform: `translate(${a[0]}px,${a[1]}px) scale(.4)` },
          { transform: `translate(${(a[0] + b[0]) / 2}px,${a[1] - 17}px)` },
          { transform: `translate(${b[0]}px,${b[1]}px) scale(.4)` },
        ],
        { duration: 360, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
      )
      .finished.catch(() => {})
      .then(() => dot.remove());
    return () => dot.remove();
  }, [path]);
  return pill;
}

/** The hotline and the navigation, at the bottom of every patient page. On a computer the navigation sits in the header. */
export function Dock() {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  const pill = useDot(path);
  useHeight(nav, "--nav-h");

  return (
    <>
      <HotlineBanner />
      <nav
        ref={nav}
        aria-label="Main"
        className="no-print sticky bottom-0 z-20 order-last bg-surface px-[12px] pb-[12px] wide:absolute wide:top-3.5 wide:right-12 wide:bottom-auto wide:bg-transparent wide:p-0"
      >
        <div ref={pill} className="relative isolate overflow-hidden rounded-4xl bg-accent-soft max-wide:focus-within:outline-offset-0 wide:rounded-none wide:bg-transparent">
          {["fill-leaf", "fill-accent"].map((fill) => (
            <svg key={fill} viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true" className={`fills absolute bottom-0 left-0 -z-10 h-[150%] w-[200%] wide:hidden ${fill}`}>
              <path d={wave} />
            </svg>
          ))}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] px-[8px] wide:flex wide:gap-1 wide:p-0">
            {links.map((l) => {
              const on = path === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-3xl text-xs -outline-offset-6! focus-visible:outline-focus-deep! wide:min-h-12 wide:flex-row wide:gap-2 wide:rounded-field wide:px-3 wide:text-sm ${
                    on ? "font-semibold text-on-deep wide:bg-deep-raised" : "text-on-deep-muted hover:text-on-deep wide:hover:bg-deep-raised"
                  }`}
                >
                  <Icon key={String(on)} name={l.icon} filled={on} className={`size-6 ${on ? "sweeps" : ""}`} />
                  {l.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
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

/** The header on every page but the check-in, which has its own with the week in it. */
export function TopBar() {
  if (usePathname() === "/") return null;
  return (
    <>
      <header className={`no-print bg-deep text-on-deep ${topRow}`}>
        <Link href="/" className={`min-h-11 rounded-field ${logoText}`}>
          <Logo />
        </Link>
        <DoctorLink />
      </header>
      <SafetyReply />
    </>
  );
}
