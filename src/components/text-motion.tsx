"use client";

import { useEffect } from "react";

const WORDS = "h1, h2, h3, p";
// What is typed, what must not flicker, and the safety screen.
const STILL = "main[data-still], p[data-still], h1[data-still], textarea";
// These parts move in by themselves when they come.
const MOVES = '.slides > *, .rises > *, .pops > *, [class*="animate-"]';

const CARD = ".slides > *";

const read = (el: Element) => el.textContent?.trim() ?? "";
const wordsIn = (node: Node) => (node instanceof Element ? [...(node.matches(WORDS) ? [node] : []), ...node.querySelectorAll(WORDS)] : []);

function ease(el: Element) {
  const box = el.getBoundingClientRect();
  // Not for text that only a screen reader gets.
  if (box.width <= 1 || !read(el) || el.closest(STILL)) return;
  // A button keeps its place under the finger, so it only fades.
  const block = el.matches(WORDS) && !el.closest("button, a");
  el.animate([{ opacity: 0, ...(block ? { transform: "translateY(0.875rem)" } : {}) }, { opacity: 1, transform: "none" }], {
    id: "words",
    duration: 560,
    easing: "cubic-bezier(0.32, 0.72, 0, 1)",
  });
}

/**
 * New words ease in wherever a text on the page changes, on every screen. Words that stay the same stand still,
 * also when the part around them is drawn again.
 */
export function TextMotion() {
  useEffect(() => {
    const observer = new MutationObserver((records) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const changed = new Set<Element>();
      const gone = new Set<string>();
      const came: Element[] = [];
      const parts: Node[] = [];
      let swapped = false;
      for (const record of records) {
        if (record.type === "characterData") {
          const el = record.target.parentElement;
          if (el && record.oldValue !== record.target.nodeValue) changed.add(el.closest(WORDS) ?? el);
          continue;
        }
        for (const node of record.removedNodes) {
          if (node instanceof Element) swapped = true;
          wordsIn(node).forEach((el) => gone.add(read(el)));
        }
        for (const node of record.addedNodes) {
          parts.push(node);
          came.push(...wordsIn(node));
        }
      }
      // The first words of a page are not a change. After that, only words that were not there a moment ago move.
      // A part that just came and moves in by itself carries its words with it.
      const carried = (el: Element) => {
        const mover = el.closest(MOVES);
        return !!mover && parts.some((part) => part.contains(mover));
      };
      if (swapped) came.filter((el) => el.isConnected && !gone.has(read(el)) && !carried(el)).forEach((el) => changed.add(el));
      changed.forEach(ease);
      // A card that comes fades in. Not between two tabs: those melt into each other, and a fade on top would leave the page empty for a moment.
      if ("melting" in document.documentElement.dataset) return;
      for (const part of parts) {
        if (!(part instanceof Element) || !part.isConnected) continue;
        for (const card of [...(part.matches(CARD) ? [part] : []), ...part.querySelectorAll(CARD)])
          // Never on the safety screen: the hotline is there at once.
          if (!card.closest("main[data-still]")) card.animate([{ opacity: 0 }, { opacity: 1 }], { id: "card", duration: 480, easing: "ease-out" });
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, characterDataOldValue: true });
    return () => observer.disconnect();
  }, []);
  return null;
}
