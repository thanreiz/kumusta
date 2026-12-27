// The mood faces, the green page, the gold lines and the logo. Icons are in icon.tsx.
import type { CSSProperties, ReactNode } from "react";
import type { Tap } from "@/lib/state";
import { Doodle, type DoodleName } from "./doodle";
import { Drawn } from "./drawn";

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

/** The green top of a page, under a header with `grain`. The lines stay in the room beside the words: `left` and `right` are how wide that room is. */
export function Band({ left, right = left, className = "", children }: { left: string; right?: string; className?: string; children: ReactNode }) {
  return (
    <div data-band className={`grain relative overflow-clip bg-deep px-5 pt-3 text-on-deep rounded-b-[28px] ${className}`}>
      {/* The same lines in the same place on every page. They fade out towards the words and the header. */}
      <Drawn className="max-wide:hidden mask-[linear-gradient(transparent,black_3.5rem)] absolute inset-0 [&_path]:animate-none!">
        <div className={`absolute inset-y-0 left-0 overflow-clip mask-[linear-gradient(to_left,transparent,black_4rem)] ${left}`}>
          <div className="absolute bottom-0 left-0 h-[820px] w-[390px]">
            <GoldLines />
          </div>
        </div>
        <div className={`absolute inset-y-0 right-0 overflow-clip mask-[linear-gradient(to_right,transparent,black_4rem)] ${right}`}>
          <div className="absolute top-0 right-0 h-[820px] w-[390px]">
            <GoldLines />
          </div>
        </div>
      </Drawn>
      {children}
    </div>
  );
}

/** A whole green page with a drawing. Put the heading, a line and the buttons in it. */
export function Stage({ picture, open, children }: { picture: DoodleName; open?: boolean; children: ReactNode }) {
  return (
    <main data-open={open || undefined} className="relative flex flex-1 flex-col overflow-clip bg-deep text-on-deep">
      <GoldLines />
      {/* The drawing takes the room that is left over, so it never pushes a button away. */}
      <div className="rises relative min-h-44 flex-1 [--at:200ms]">
        <Doodle name={picture} className="absolute inset-0 m-auto h-[calc(100%-2rem)] max-h-64 w-[calc(100%-2rem)] object-contain" />
      </div>
      <div className="rises relative mx-auto flex w-full max-w-md flex-col items-center gap-4 px-6 pb-10 text-center [--at:500ms]">{children}</div>
    </main>
  );
}

/** Three thin lines in the top corner of the header on a phone. They leave when a doctor is connected, whose name sits there. */
export function Arcs() {
  return (
    <svg viewBox="0 0 138 70" aria-hidden="true" className="gold-lines pointer-events-none absolute top-0 right-0 h-17.5 w-34.5 fill-none stroke-gold opacity-75 wide:hidden [header:has(button)>&]:hidden" strokeWidth={1.4}>
      {["M10 -10C48 40 100 56 148 60", "M34 -10C66 24 108 36 148 40", "M58 -10C84 10 116 18 148 20"].map((d, i) => (
        <path key={d} d={d} pathLength={1} strokeDasharray={1} style={n(i)} />
      ))}
    </svg>
  );
}

/** The mark from brand/logo/mark.svg, a heart made of two arms, and the name in the colour around it. */
export function Logo() {
  return (
    <>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0" fill="none" strokeLinecap="round">
        <rect width="32" height="32" rx="9" className="fill-deep-raised" />
        <path stroke="#c98d5f" strokeWidth={9.5} d="M21 13L16 18.2" />
        <path stroke="#fbdcb1" strokeWidth={9.5} d="M11 13L16 18.2" />
      </svg>
      Kumusta
    </>
  );
}
