"use client";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-10 text-center">
      <h1 className="text-xl font-bold">Something went wrong.</h1>
      <p className="mt-2 text-sm text-muted">
        If you need to talk to someone now, call <a href="tel:1553" className="font-semibold text-accent underline">NCMH 1553</a>.
      </p>
      <button type="button" onClick={reset} className="mt-4 min-h-11 rounded-btn bg-accent px-4 text-sm font-medium text-white">
        Try again
      </button>
    </main>
  );
}
