"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type RefObject } from "react";
import { Icon, Logo, type IconName } from "./art";
import { DoctorLink } from "./doctor-link";
import { HotlineBanner } from "./ui";

const links: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Check-in", icon: "check" },
  { href: "/notes", label: "My notes", icon: "notes" },
  { href: "/ai-view", label: "AI view", icon: "eye" },
  { href: "/learned", label: "Learned", icon: "leaf" },
];

/** Puts an element's real height in a CSS variable. With large text the bars take more rows. */
function useHeight(ref: RefObject<HTMLElement | null>, name: string) {
  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current!;
    const observer = new ResizeObserver(() => {
      // Also called once while the bar is being taken off the page.
      if (el.isConnected) root.style.setProperty(name, `${el.offsetHeight}px`);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty(name);
    };
  }, [ref, name]);
}

/** The hotline and the navigation, at the bottom of every patient page. On a computer the navigation sits in the header. */
export function Dock() {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  const hotline = useRef<HTMLElement>(null);
  useHeight(nav, "--nav-h");
  useHeight(hotline, "--hotline-h");

  return (
    <>
      <HotlineBanner ref={hotline} />
      <nav
        ref={nav}
        aria-label="Main"
        className="no-print sticky bottom-0 z-20 order-last border-t border-line bg-surface wide:absolute wide:top-3.5 wide:right-12 wide:bottom-auto wide:border-0 wide:bg-transparent"
      >
        <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] px-2 py-1 wide:flex wide:gap-1 wide:p-0">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={path === l.href ? "page" : undefined}
              className={`flex min-h-13 flex-col items-center justify-center rounded-field text-xs wide:min-h-12 wide:flex-row wide:gap-2 wide:px-3 wide:text-sm wide:focus-visible:outline-focus-night! ${
                path === l.href
                  ? "font-semibold text-accent wide:bg-night-raised wide:text-on-night"
                  : "text-muted hover:text-ink wide:text-on-night-muted wide:hover:bg-night-raised wide:hover:text-on-night"
              }`}
            >
              <Icon name={l.icon} className="size-5.5 shrink-0" />
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}

/** The logo and the doctor chip share this row. On a computer it leaves room for the navigation. */
export const topRow = "flex min-h-13 flex-wrap items-center justify-between gap-x-3 px-4 wide:min-h-19 wide:py-3 wide:justify-start wide:gap-x-8 wide:pr-[32rem] wide:pl-12";
export const logoText = "flex items-center gap-2 font-heading text-xl leading-none font-extrabold tracking-[-0.02em] wide:text-2xl";

/** The header on every page but the check-in, which has its own with the week in it. */
export function TopBar() {
  if (usePathname() === "/") return null;
  return (
    <header className={`no-print bg-night text-on-night ${topRow}`}>
      <Link href="/" className={`min-h-11 rounded-field ${logoText}`}>
        <Logo />
      </Link>
      <DoctorLink />
    </header>
  );
}
