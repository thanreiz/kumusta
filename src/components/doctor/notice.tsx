/** Stays mounted while there is data, so screen readers hear the text when it appears. */
export function Notice({ show = true, last }: { show?: boolean; last: boolean }) {
  return (
    <p role="status" className={show ? "no-print rounded-btn border border-accent bg-surface p-3 text-sm" : "sr-only"}>
      {show ? (last ? "Can't refresh right now. Showing the last version received." : "Can't refresh right now.") : ""}
    </p>
  );
}
