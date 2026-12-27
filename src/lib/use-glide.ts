import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/** The one easing for anything that changes its size or place. */
export const TIMING = { id: "glide", duration: 360, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

/** Runs `measure` as if every glide had arrived. For anything that must land where the page will be. */
function afterGlide<T>(root: Element, measure: () => T): T {
  const glides = root.getAnimations({ subtree: true }).filter((a) => a.id === TIMING.id);
  const times = glides.map((a) => a.currentTime);
  glides.forEach((a) => (a.currentTime = TIMING.duration));
  const result = measure();
  glides.forEach((a, i) => (a.currentTime = times[i]));
  return result;
}

/** Everything is in its place now. Typing calls it, so no button still moves when it is time to save. */
export const endGlide = () => document.getAnimations().forEach((a) => a.id === TIMING.id && a.finish());

type Box = { top: number; height: number };
type Boxes = Map<HTMLElement, Box>;

// A card hidden while a text field is open has no place.
const measure = (cards: HTMLElement[]): Boxes =>
  new Map(cards.filter((card) => card.offsetParent).map((card) => [card, { top: card.offsetTop + (card.offsetParent as HTMLElement).offsetTop, height: card.offsetHeight }]));

const same = (a: Box, b: Box) => a.top === b.top && a.height === b.height;

/**
 * When the green top (`data-band`) or a card in `data-glide` gets another height, it eases to it.
 * The cards that stay on the page ease to their new place along with it, instead of jumping.
 * When a text field opens or closes (`data-writing`), what is around it in `data-area` eases too.
 */
export function useGlide(main: RefObject<HTMLElement | null>) {
  // Where things are when nothing moves.
  const rest = useRef<{ band: HTMLElement; height: number; area: HTMLElement | null; tall: number; writing: boolean; cards: Boxes } | null>(null);
  // How far from there everything was when the last glide began.
  const running = useRef<{ glides: Animation[]; band: number; area: number; cards: Boxes } | null>(null);
  const watch = useRef<ResizeObserver | null>(null);

  const look = () => {
    const band = main.current?.querySelector<HTMLElement>("[data-band]");
    if (!band) return null;
    const area = main.current!.querySelector<HTMLElement>("[data-area]");
    const writing = Boolean(main.current!.querySelector("[data-writing]"));
    return { band, height: band.offsetHeight, area, tall: area?.offsetHeight ?? 0, writing, cards: measure([...main.current!.querySelectorAll<HTMLElement>("[data-glide] > *")]) };
  };

  // After every render, since any of them can change a height.
  useLayoutEffect(() => {
    if (!main.current) return;
    const old = rest.current;
    const now = afterGlide(main.current, look);
    if (!now) return;
    rest.current = now;
    // Larger letters or a turned phone move things too. Those need no glide.
    if (!watch.current) {
      watch.current = new ResizeObserver(() => {
        if (!running.current) rest.current = look() ?? rest.current;
      });
      for (const block of main.current.children) watch.current.observe(block);
    }
    const field = old && old.area && old.area === now.area && old.writing !== now.writing ? old.area : null;
    if (!old || (!field && old.height === now.height && [...now.cards].every(([card, box]) => same(old.cards.get(card) ?? box, box)))) return;

    // Cut short by another change: go on from where things are now.
    const cut = running.current;
    const left = cut ? 1 - (cut.glides[0].effect?.getComputedTiming().progress ?? 1) : 0;
    cut?.glides.forEach((a) => a.cancel());
    running.current = null;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = old.height + (cut?.band ?? 0) * left;
    const glides = [now.band.animate([{ height: `${start}px`, paddingBottom: 0 }, { height: `${now.height}px`, paddingBottom: 0 }], TIMING)];
    // A new question comes with its answers. They wait until the green is tall enough for the words above them.
    if (old.band !== now.band && start < now.height) now.band.nextElementSibling?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], TIMING);
    const grow = field ? old.tall + (cut?.area ?? 0) * left - now.tall : 0;
    if (field && grow) glides.push(field.animate([{ height: `${now.tall + grow}px`, overflow: "clip", overflowClipMargin: "1.5rem" }, { height: `${now.tall}px`, overflow: "clip", overflowClipMargin: "1.5rem" }], TIMING));
    const off: Boxes = new Map();
    // What changes height above a card already moves it part of the way.
    let pushed = start - now.height + grow;
    for (const [card, box] of now.cards) {
      const was = old.cards.get(card);
      if (!was) continue;
      const carry = cut?.cards.get(card);
      // On the same question, new buttons can come in above the cards. A card must not lie over them, so there it only follows the sizes.
      const top = old.band === now.band ? pushed : was.top + (carry?.top ?? 0) * left - box.top;
      const height = was.height + (carry?.height ?? 0) * left - box.height;
      off.set(card, { top, height });
      const frames: Keyframe[] = [{ transform: `translateY(${top - pushed}px)` }, { transform: "none" }];
      if (height) {
        Object.assign(frames[0], { height: `${box.height + height}px`, overflow: "clip" });
        Object.assign(frames[1], { height: `${box.height}px`, overflow: "clip" });
      }
      if (height || top !== pushed) glides.push(card.animate(frames, TIMING));
      pushed += height;
    }
    const current = { glides, band: start - now.height, area: grow, cards: off };
    running.current = current;
    glides[0].finished.then(
      () => {
        if (running.current === current) running.current = null;
      },
      () => {},
    );
  });

  useEffect(() => () => watch.current?.disconnect(), []);
}
