/** Stays mounted while there is data, so screen readers hear the text when it appears. */
export function Notice({ show = true, last }: { show?: boolean; last: boolean }) {
  return (
    <p role="status" className={show ? "no-print rounded-card bg-card px-4 py-3 text-sm shadow-soft" : "sr-only"}>
      {show ? (last ? "Can't refresh right now. Showing the last version received." : "Can't refresh right now.") : ""}
    </p>
  );
}
