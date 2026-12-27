import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * Smoothly counts between numeric values while respecting prefers-reduced-motion.
 */
export function AnimatedNumber({ value, duration = 450 }) {
  const target = Math.round(Number(value) || 0);
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    if (prefersReducedMotion) {
      prevRef.current = target;
      setDisplay(target);
      return undefined;
    }

    const start = prevRef.current;
    if (start === target) return undefined;

    const startTime = performance.now();
    let rafId = 0;

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      prevRef.current = target;
    };
  }, [target, duration, prefersReducedMotion]);

  return <span className="font-mono-num">{display}</span>;
}
