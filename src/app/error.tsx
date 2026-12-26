"use client";

import { buttonClass } from "@/components/ui";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 text-center">
      <h1 className="text-2xl">Something went wrong.</h1>
      <p className="mt-2 text-muted">
        If you need to talk to someone now, call <a href="tel:1553" className="font-semibold text-danger underline">NCMH 1553</a>.
      </p>
      <button type="button" onClick={reset} className={`mt-4 ${buttonClass("primary")}`}>
        Try again
      </button>
    </main>
  );
}
