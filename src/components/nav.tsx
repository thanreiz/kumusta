"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon, type IconName } from "./art";

const links: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Check-in", icon: "check" },
  { href: "/notes", label: "My notes", icon: "notes" },
  { href: "/ai-view", label: "AI view", icon: "eye" },
  { href: "/learned", label: "Learned", icon: "leaf" },
];

export function Nav() {
  const path = usePathname();

  // With large text the bar takes two rows, so what sits above it follows its real height.
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const el = bar.current!;
    const observer = new ResizeObserver(() => {
      // Also called once while the bar is being taken off the page.
      if (el.isConnected) root.style.setProperty("--nav-h", `${el.offsetHeight}px`);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--nav-h");
    };
  }, []);

  // Keeps a focused control from scrolling in behind the bar (and the sticky button on My notes).
  useEffect(() => {
    const root = document.documentElement;
    root.style.scrollPaddingBottom = `calc(var(--nav-h, 4.0625em) + ${path === "/notes" ? "8em" : "1.9375em"})`;
    return () => {
      root.style.scrollPaddingBottom = "";
    };
  }, [path]);

  return (
    <nav ref={bar} aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-md grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] px-2 py-1">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={path === l.href ? "page" : undefined}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-btn text-xs ${
              path === l.href ? "bg-accent-soft font-bold text-accent-strong" : "font-medium text-muted"
            }`}
          >
            <Icon name={l.icon} />
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
