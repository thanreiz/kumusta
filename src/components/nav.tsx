"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Icon, type IconName } from "./art";

const links: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Check-in", icon: "check" },
  { href: "/notes", label: "My notes", icon: "notes" },
  { href: "/ai-view", label: "AI view", icon: "eye" },
  { href: "/learned", label: "Learned", icon: "leaf" },
];

export function Nav() {
  const path = usePathname();

  // Keeps a focused control from scrolling in behind the bar (and the sticky button on My notes).
  useEffect(() => {
    const root = document.documentElement;
    root.style.scrollPaddingBottom = path === "/notes" ? "11rem" : "6rem";
    return () => {
      root.style.scrollPaddingBottom = "";
    };
  }, [path]);

  return (
    <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={path === l.href ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-btn text-xs ${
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
