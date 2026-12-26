"use client";

import { createContext, useContext } from "react";

/** The answer just given on the safety screen, if any. */
export const SafetyAnswer = createContext<"yes" | "no" | null>(null);

/** True once something risky was heard. It outlasts the reply, so no lantern smiles straight after. */
export const Heard = createContext(false);

/** Put it right under the header, so it is in view on every page. */
export function SafetyReply() {
  const answer = useContext(SafetyAnswer);
  if (!answer) return null;
  return (
    <p role="status" className="mx-auto w-full max-w-xl px-4 pt-4 text-center font-semibold text-accent">
      {answer === "yes" ? "Okay. Your request to be contacted is logged. (This is only a demo.)" : "Okay. The hotline is here if you need it."}
    </p>
  );
}
