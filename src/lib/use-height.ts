import { useEffect, type RefObject } from "react";

/** Puts an element's real height in a CSS variable. With large text the bars take more rows. */
export function useHeight(ref: RefObject<HTMLElement | null>, name: string) {
  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current!;
    const observer = new ResizeObserver(() => {
      // Also called once while the bar is being taken off the page.
      if (el.isConnected) root.style.setProperty(name, `${el.offsetHeight}px`);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty(name);
    };
  }, [ref, name]);
}
