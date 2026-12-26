/** Stays mounted while there is data, so screen readers hear the text when it appears. */
export function Notice({ show = true, last }: { show?: boolean; last: boolean }) {
  return (
    <p role="status" className={show ? "no-print mt-4 rounded-btn bg-accent-soft p-3 text-sm" : "sr-only"}>
      {show ? (last ? "Can't refresh right now. Showing the last version received." : "Can't refresh right now.") : ""}
    </p>
  );
}
