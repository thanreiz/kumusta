"use client";

import { createContext, useContext } from "react";

/** The answer just given on the safety screen, if any. */
export const SafetyAnswer = createContext<"yes" | "no" | null>(null);

/** True once something risky was heard. It outlasts the reply, so no smile shows straight after. */
export const Heard = createContext(false);

/** Put it right under the header, so it is in view on every page. */
export function SafetyReply({ className = "text-accent" }: { className?: string }) {
  const answer = useContext(SafetyAnswer);
  if (!answer) return null;
  return (
    <p role="status" className={`mx-auto w-full max-w-xl px-4 pt-4 text-center font-semibold ${className}`}>
      {answer === "yes" ? "Okay. Your request is logged, but no clinic is connected yet. Please call the hotline." : "Okay. The hotline is here if you need it."}
    </p>
  );
}
