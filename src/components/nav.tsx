"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Check-in" },
  { href: "/notes", label: "Mga note ko" },
  { href: "/ai-view", label: "Nakikita ng AI" },
  { href: "/learned", label: "Natutunan" },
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
          className={`flex min-h-11 flex-auto items-center justify-center whitespace-nowrap rounded-btn px-1 text-center text-xs font-medium ${
            path === l.href ? "bg-accent-soft text-accent-strong" : "text-muted"
          }`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
