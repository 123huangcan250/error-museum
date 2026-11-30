import { useEffect, useState } from "react";

function prefersReduced(): boolean {
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(window.location.search).get("reduced") === "1") {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReduced);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(prefersReduced());
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return reduced;
}

export function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(() => {
    if (typeof window === "undefined") return false;
    if (new URLSearchParams(window.location.search).get("touch") === "1") {
      return true;
    }
    return window.matchMedia("(pointer: coarse)").matches;
  });
  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const update = () =>
      setCoarse(
        mq.matches ||
          new URLSearchParams(window.location.search).get("touch") === "1"
      );
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return coarse;
}
