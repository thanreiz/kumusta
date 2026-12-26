// All drawings: one rounded line style, decorative unless a label is given.
import type { Tap } from "@/lib/state";

const paths = {
  check: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12.5l3 3 5-6",
  notes: "M8 3h8a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM9 8h6M9 12h6M9 16h3",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  leaf: "M5 19c0-9 5-14 15-14 0 10-5 15-15 14zM5 19l7-7",
  phone: "M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3c0 2-1 3-3 3C10 21 3 14 3 6c0-2 1-3 3-3z",
  pencil: "M4 20l1-4L16 5l3 3L8 19z",
  trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13",
  star: "M12 3l2.7 5.6 6.1.8-4.5 4.3 1.2 6.1L12 16.8l-5.5 3 1.2-6.1L3.2 9.4l6.1-.8z",
  person: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-5 4-7 8-7s7 2 8 7",
  people: "M9 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM2.5 20c.8-3.8 3.4-5.5 6.5-5.5s5.7 1.7 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.1 2.4 3.5 5.2",
  clipboard: "M8 4h8a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM9 4V3h6v1M9 10h6M9 15h4",
  mail: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3.5 7.5L12 13l8.5-5.5",
  copy: "M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2",
  print: "M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z",
  close: "M6 6l12 12M18 6L6 18",
  chevron: "M9 6l6 6-6 6",
  meal: "M3 12h18a9 8 0 0 1-18 0zM9 4c-1 2 1 3 0 5M15 4c-1 2 1 3 0 5",
  commute: "M9 3h6a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM5 11h14M8.5 14.5h.01M15.5 14.5h.01M8 18v2.5M16 18v2.5",
  work: "M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18",
  coffee: "M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3v3M12.5 3v3",
  offline: "M8 7.5a5.5 5.5 0 0 1 9.5 2.5h.5a4 4 0 0 1 2.5 7.1M6 9.8A4.2 4.2 0 0 0 7 18h9M4 4l16 16",
  church: "M12 2v5M10 4h4M6 21V12l6-5 6 5v9zM10 21v-4a2 2 0 0 1 4 0v4",
  calendar: "M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 10h16M8 3v4M16 3v4",
};
export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-6", filled }: { name: IconName; className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

/** The icon for a calendar event, from its title. */
export function eventIcon(title: string): IconName {
  if (/coffee/i.test(title)) return "coffee";
  if (/dinner|lunch|breakfast|party/i.test(title)) return "meal";
  if (/commute/i.test(title)) return "commute";
  if (/mass|church/i.test(title)) return "church";
  if (/get-together|friends/i.test(title)) return "people";
  if (/standup|planning|presentation|overtime|report|meeting/i.test(title)) return "work";
  return "calendar";
}

const faces = { good: ["fill-good", "M13 25q7 8 14 0"], okay: ["fill-okay", "M14 27h12"], hard: ["fill-hard", "M14 29q6-6 12 0"] };

/** Always shown with its word next to it. */
export function MoodFace({ tap, className = "size-9" }: { tap: Tap; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <circle cx="20" cy="20" r="19" className={faces[tap][0]} />
      <path d={`M14 16v1.500M26 16v1.500${faces[tap][1]}`} fill="none" className="stroke-ink" strokeWidth={2.6} strokeLinecap="round" />
    </svg>
  );
}

const Tassel = ({ x }: { x: number }) => (
  <>
    <path d={`M${x} 170v14`} className="stroke-accent" strokeWidth={5} />
    <path d={`M${x - 7} 188h14l3 32h-20z`} className="fill-parol stroke-parol" strokeWidth={4} />
    <path d={`M${x - 7} 189h14`} className="stroke-accent" strokeWidth={6} />
    <path d={`M${x - 3} 200v18M${x + 3} 200v18`} className="stroke-parol-soft" strokeWidth={2.5} />
  </>
);

/** The star lantern. `lit` is the calm face for right after a check-in, whatever the answer was. */
export function Parol({ lit, className = "w-52" }: { lit?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {lit ? (
        <>
          <circle cx="100" cy="100" r="96" className="fill-parol-soft" />
          <path d="M100 12v-6M38 38l-8-8M162 38l8-8M14 100H6M186 100h8" className="stroke-parol" strokeWidth={6} />
        </>
      ) : null}
      <circle cx="100" cy="104" r="72" className="stroke-accent" strokeWidth={7} />
      <path d="M100 32L119 80 170 82 130 115 143 166 100 138 57 166 70 115 30 82 81 80Z" className="fill-parol stroke-parol" strokeWidth={12} />
      <circle cx="100" cy="108" r="27" className="fill-parol-soft" />
      <path d={lit ? "M86 104q5 5 10 0M104 104q5 5 10 0M94 118q6 3 12 0" : "M90 101v4M110 101v4M90 117q10 9 20 0"} className="stroke-ink" strokeWidth={4.5} />
      <Tassel x={57} />
      <Tassel x={143} />
    </svg>
  );
}
