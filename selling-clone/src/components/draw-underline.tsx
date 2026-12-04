"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";

/** Hand-drawn underline that draws itself when scrolled into view. */
export function DrawUnderline({ children, color = "currentColor", delay = 0.2 }: { children: React.ReactNode; color?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  return (
    <span ref={ref} className="relative inline-block">
      {children}
      <svg viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-3 left-0 h-4 w-full overflow-visible" aria-hidden>
        <motion.path
          d="M4 13 C 70 4, 160 3, 296 9 M 40 17 C 120 11, 200 11, 270 14"
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={inView ? { pathLength: 1 } : {}}
          transition={{ duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
    </span>
  );
}
