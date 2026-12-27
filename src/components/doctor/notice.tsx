/** Stays mounted while there is data, so screen readers hear the text when it appears. It opens and shuts without a jump. */
export function Notice({ show = true, last }: { show?: boolean; last: boolean }) {
  return (
    // Shut, it takes back the gap around it.
    <div className={`no-print fold ${show ? "" : "-mb-4"}`} style={{ transitionProperty: "grid-template-rows, margin" }} data-open={show || undefined}>
      <div>
        <p role="status" className="rounded-card bg-card px-4 py-3 text-sm shadow-soft">
          {show ? (last ? "Can't refresh right now. Showing the last version received." : "Can't refresh right now.") : ""}
        </p>
      </div>
    </div>
  );
}
