import type { ComponentProps } from "react";
import type { Tap } from "@/lib/state";
import { MoodFace } from "./art";
import { words } from "./week-strip";

/** The line around the chosen face has the colour of that face. */
const stroke = { good: "ring-good", okay: "ring-okay", hard: "ring-hard" };
const sizes = {
  large: { tile: "min-h-35.5 gap-2.5 rounded-card px-1.5 pt-3.5 pb-3 text-[1.0625rem] shadow-soft", face: "h-auto w-full max-w-19.5" },
  small: { tile: "min-h-11 gap-1 rounded-2xl py-2 text-sm", face: "size-9" },
};

/** The three faces in a row. Large letters put them under each other. */
export const faceGrid = "grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2.5";

type Props = Omit<ComponentProps<"button">, "children"> & { tap: Tap; chosen: Tap | null; size?: keyof typeof sizes };

/** One face to tap. Once one is chosen it stands out, the others fade, and all stay buttons. */
export function FaceChoice({ tap, chosen, size = "large", className = "", ...props }: Props) {
  const on = tap === chosen;
  const faded = chosen && !on;
  return (
    <button
      type="button"
      aria-pressed={chosen ? on : undefined}
      data-chosen={on || undefined}
      className={`flex flex-col items-center justify-center font-semibold transition duration-200 ease-out active:scale-96 ${sizes[size].tile} ${on ? `bg-leaf text-on-deep ring-3 ${stroke[tap]}` : "bg-surface hover:bg-accent-soft"} ${className}`}
      {...props}
    >
      <MoodFace tap={tap} className={`${sizes[size].face} transition-opacity duration-200 ${faded ? "opacity-50" : ""}`} />
      <span className={faded ? "text-muted" : ""}>{words[tap]}</span>
    </button>
  );
}
