import { useEffect } from "react";

/** Full-screen steps replace each other without a page load, so each one, and the screen after it, starts at the top. */
export function useTop() {
  useEffect(() => {
    window.scrollTo(0, 0);
    return () => window.scrollTo(0, 0);
  }, []);
}
