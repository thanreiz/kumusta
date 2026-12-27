"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

/** The longest the old page may stay on screen while the next one loads. */
const WAIT = 800;

/**
 * Going to another tab melts the old page into the new one (globals.css), so what is the same on both never blinks.
 * React's own ViewTransition leaves the page out unless a part of it changes size, so this asks the browser itself.
 * Gives false when the browser can't, or the person wants less motion: then the link just goes there.
 */
export function useMelt(path: string) {
  const router = useRouter();
  const arrived = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    arrived.current?.();
  }, [path]);

  return (href: string) => {
    if (href === path || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    const root = document.documentElement;
    arrived.current?.();
    const melt = document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          arrived.current = resolve;
          setTimeout(resolve, WAIT);
          root.dataset.melting = "";
          router.push(href);
        }),
    );
    const over = () => delete root.dataset.melting;
    // Another tap cuts it short, which is fine.
    melt.ready.catch(() => {});
    melt.finished.then(over, over);
    return true;
  };
}
