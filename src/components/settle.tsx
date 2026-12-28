"use client";

import { useEffect, useState, type ReactNode } from "react";

const SETTLE = 500;

/**
 * For a button that takes the place of the one just tapped, so the second tap of a double tap cannot press it.
 * Never put a hotline number in here: those work at once.
 */
export function Settle({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), SETTLE);
    return () => clearTimeout(timer);
  }, []);
  return <div className={ready ? "contents" : "pointer-events-none contents"}>{children}</div>;
}
