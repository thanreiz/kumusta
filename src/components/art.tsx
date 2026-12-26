// The mood faces, the lantern and the logo. Icons are in icon.tsx.
import type { Tap } from "@/lib/state";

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

const STAR = "M100 32L119 80 170 82 130 115 143 166 100 138 57 166 70 115 30 82 81 80Z";
const smiles = {
  good: ["fill-good stroke-good", "M84 114q16 17 32 0"],
  okay: ["fill-okay stroke-okay", "M87 117h26"],
  hard: ["fill-hard stroke-hard", "M86 121q14-14 28 0"],
};

/** The three answers on the check-in. Always shown with its word under it. */
export function StarFace({ tap, className }: { tap: Tap; className?: string }) {
  return (
    <svg viewBox="15 17 170 164" aria-hidden="true" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={STAR} className="stroke-accent" strokeWidth={24} />
      <path d={STAR} className={smiles[tap][0]} strokeWidth={17} />
      <circle cx="100" cy="104" r="38" className="fill-surface stroke-accent" strokeWidth={3.5} />
      <path d={`M87 97v4M113 97v4${smiles[tap][1]}`} className="stroke-ink" strokeWidth={6} />
    </svg>
  );
}

const looks = {
  blank: "",
  awake: "M90 101v4M110 101v4M90 117q10 9 20 0",
  content: "M86 104q5 5 10 0M104 104q5 5 10 0M94 118q6 3 12 0",
};

/** The star lantern. `blank` while waiting, `awake` when nothing is asked, `content` only after a good answer. */
export function Parol({ look = "blank", night, className = "w-30" }: { look?: keyof typeof looks; night?: boolean; className?: string }) {
  const ring = night ? "stroke-ring-night" : "stroke-accent";
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="100" cy="104" r="72" className={ring} strokeWidth={7} />
      <path d={STAR} className="fill-parol stroke-parol" strokeWidth={12} />
      <circle cx="100" cy="108" r="27" className="fill-parol-soft" />
      {looks[look] ? <path d={looks[look]} className="stroke-ink" strokeWidth={4.5} /> : null}
      <path d="M100 176v12" className={ring} strokeWidth={7} />
      <path d="M94 192l-7 25M100 192v28M106 192l7 25" className="stroke-parol" strokeWidth={10} />
    </svg>
  );
}

/** The mark from brand/logo/mark-dark.svg and the name, for the night colour only. */
export function Logo() {
  return (
    <>
      <svg viewBox="6 2 188 220" aria-hidden="true" className="w-7.5 shrink-0 wide:w-10" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path className="stroke-ring-night" strokeWidth={9} d="M14 10Q100 42 186 10M100 26V38" />
        <path className="stroke-parol" strokeWidth={7} d="M100 153V173M100 175L89 204.6M100 175L100 209M100 175L111 204.6" />
        <path className="fill-parol stroke-parol" strokeWidth={12} d="M100 38L121.7 82.1L170.4 89.1L135.2 123.4L143.5 171.9L100 149L56.5 171.9L64.8 123.4L29.6 89.1L78.3 82.1z" />
        <path
          className="fill-parol-deep"
          d="M100 112L100 38L121.7 82.1zM100 112L170.4 89.1L135.2 123.4zM100 112L143.5 171.9L100 149zM100 112L56.5 171.9L64.8 123.4zM100 112L29.6 89.1L78.3 82.1z"
        />
        <circle cx="100" cy="112" r="21" className="fill-parol-soft" />
      </svg>
      Kumusta
    </>
  );
}
