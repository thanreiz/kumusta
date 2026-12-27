// The mood faces, the two hands, the gold lines and the logo. Icons are in icon.tsx.
import type { CSSProperties, ReactNode } from "react";
import type { Tap } from "@/lib/state";

const faces = { good: ["fill-good", "M9 18.5q6 5.5 12 0"], okay: ["fill-okay", "M10 20h10"], hard: ["fill-hard", "M9.5 21.5q5.5-4.5 11 0"] };

/** Always shown with its word next to it. */
export function MoodFace({ tap, className = "size-10" }: { tap: Tap; className?: string }) {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true" className={`shrink-0 ${className}`}>
      <circle cx="15" cy="15" r="15" className={faces[tap][0]} />
      <path d={`M10.5 11.5v1M19.5 11.5v1${faces[tap][1]}`} fill="none" className="stroke-ink" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

const n = (i: number) => ({ "--n": i }) as CSSProperties;
const top = Array.from({ length: 8 }, (_, i) => `M${70 + i * 44} -20C${150 + i * 46} 50 ${190 + i * 42} 80 ${225 + i * 40} 170S${320 + i * 32} 310 ${430 + i * 22} 345`);
const bottom = Array.from({ length: 7 }, (_, i) => `M-20 ${690 + i * 26}C50 ${715 + i * 26} 80 ${735 + i * 24} 120 ${775 + i * 20}S190 ${820 + i * 14} 240 ${870 + i * 10}`);

/** Thin lines that draw themselves behind a green area. The parent is `relative` and clips. */
export function GoldLines() {
  return (
    <svg viewBox="0 0 390 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="gold-lines no-print pointer-events-none absolute inset-0 size-full" fill="none">
      {[...top, ...bottom].map((d, i) => (
        <path key={d} d={d} pathLength={1} style={n(i)} className="stroke-gold" strokeWidth={1.6} strokeDasharray={1} />
      ))}
    </svg>
  );
}

const Hand = ({ skin, crease }: { skin: string; crease: string }) => (
  <>
    <path d="M-90 72H40C70 60 100 74 104 104S86 156 50 156H-90Z" fill={skin} />
    <path
      d="M58 86C66 62 72 44 84 20M84 92C112 86 136 80 160 80M88 108C122 110 146 116 172 126M80 126C106 136 126 148 144 164M56 138C70 152 84 170 92 188"
      stroke={skin}
      strokeWidth={27}
      strokeLinecap="round"
    />
    <path d="M50 82C54 104 46 118 20 122" stroke={crease} strokeWidth={4} strokeLinecap="round" />
  </>
);

/** Where the hands start and where they rest, from the middle outwards. */
const poses = { reach: [-190, -8], meet: [-110, 27], wave: [27, -30] };
export type Pose = keyof typeof poses;

/** Two hands: apart while nothing was shared, together once notes are sent, waving at the end. */
export function Hands({ pose, className = "" }: { pose: Pose; className?: string }) {
  const [from, to] = poses[pose];
  const side = (sign: 1 | -1) => ({ transform: `translateX(${to * sign}px)`, "--from": `${from * sign}px` }) as CSSProperties;
  const wave = pose === "wave" ? "hand-wave" : undefined;
  return (
    <svg viewBox="0 0 390 210" aria-hidden="true" className={`relative overflow-visible ${className}`} fill="none">
      <g className="hand" style={side(1)}>
        <g className={wave}>
          <Hand skin="#fbdcb1" crease="#d9ad78" />
        </g>
      </g>
      <g className="hand" style={side(-1)}>
        <g transform="translate(390 0) scale(-1 1)">
          <g className={wave}>
            <Hand skin="#c98d5f" crease="#9c643b" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** The hands on a small green panel, for waiting, empty, error and setup screens. */
export function HandsBadge({ pose = "reach", className = "w-52" }: { pose?: Pose; className?: string }) {
  return (
    <span aria-hidden="true" className={`no-print relative mx-auto block max-w-full overflow-hidden rounded-card bg-deep py-3 ${className}`}>
      <GoldLines />
      <Hands pose={pose} className="block w-full" />
    </span>
  );
}

/** A whole green page. Put the heading, a line and the buttons in it. */
export function Stage({ pose, open, children }: { pose: Pose; open?: boolean; children: ReactNode }) {
  return (
    <main data-open={open || undefined} className="relative flex flex-1 flex-col overflow-clip bg-deep text-on-deep">
      <GoldLines />
      <div className="relative flex min-h-44 flex-1 items-center justify-center overflow-hidden">
        <Hands pose={pose} className="w-full max-w-xl" />
      </div>
      <div className="rises relative mx-auto flex w-full max-w-md flex-col items-center gap-4 px-6 pb-10 text-center [--at:500ms]">{children}</div>
    </main>
  );
}

/** The curved green edge of the check-in header. The parent is `relative` and clips. */
export function Curve() {
  return (
    <svg viewBox="0 0 390 122" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
      <path className="pours fill-ring-deep" d="M0 0H390V122C300 100 200 74 110 74 70 74 30 79 0 88Z" />
      <path className="pours fill-deep [animation-delay:110ms]" d="M0 0H390V118C300 92 190 66 110 66 70 66 30 71 0 80Z" />
    </svg>
  );
}

/** The mark from brand/logo/mark.svg, two hands that meet, and the name in the colour around it. */
export function Logo() {
  return (
    <>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0" fill="none" strokeLinecap="round">
        <rect width="32" height="32" rx="9" className="fill-deep-raised" />
        <path stroke="#c98d5f" strokeWidth={5} d="M27 9.5C22 9.5 19.5 12 17.5 15.5S13 21.5 9.5 21.5" />
        <path stroke="#fbdcb1" strokeWidth={5} d="M5 9.5C10 9.5 12.5 12 14.5 15.5S19 21.5 22.5 21.5" />
      </svg>
      Kumusta
    </>
  );
}
