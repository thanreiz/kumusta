"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Check-in" },
  { href: "/notes", label: "Mga note ko" },
  { href: "/ai-view", label: "Nakikita ng AI" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="no-print mx-auto flex w-full max-w-md gap-1 px-4 pt-3">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={path === l.href ? "page" : undefined}
          className={`flex min-h-11 flex-1 items-center justify-center rounded-btn px-2 text-center text-sm font-medium ${
            path === l.href ? "bg-accent-soft text-accent-strong" : "text-muted"
          }`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
