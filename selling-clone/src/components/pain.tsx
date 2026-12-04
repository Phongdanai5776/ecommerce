"use client";

import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue, transform } from "motion/react";
import { useRef, useState } from "react";
import { painNotes } from "@/lib/data";

/** Dark sticky section where pastel sticky-notes drop in one by one as you scroll. */
export function Pain() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const subOpacity = useTransform(p, transform([0.78, 0.9], [0, 1]));
  const subY = useTransform(p, [0.78, 0.9], [20, 0]);

  return (
    <section ref={ref} data-theme="dark" className="relative h-[320vh] bg-navy text-white">
      <div className="sticky top-0 h-screen overflow-hidden max-sm:[--spread:0.6]">
        <div className="absolute inset-x-0 top-[13vh] z-10 px-6 text-center">
          <h2 className="display text-[38px] sm:text-[56px]">งานฟรีแลนซ์ก็ยากพออยู่แล้ว…</h2>
          <motion.p style={{ opacity: subOpacity, y: subY }} className="mt-3 text-[19px] text-white/70">
            ปัญหาจุกจิกพวกนี้ ให้เราจัดการแทนคุณ
          </motion.p>
        </div>
        {painNotes.map((n, i) => (
          <Note key={i} note={n} index={i} progress={p} />
        ))}
      </div>
    </section>
  );
}

function Note({ note, index, progress }: { note: (typeof painNotes)[number]; index: number; progress: MotionValue<number> }) {
  const start = 0.05 + index * 0.095;
  const end = start + 0.11;
  const y = useTransform(progress, [start, end], ["-120vh", `${note.y}vh`]);
  const rotate = useTransform(progress, [start, end], [note.r * 5, note.r]);
  // Notes get swept away at the very end so the subtitle can land
  const out = useTransform(progress, [0.9, 1], [1, 0.9]);
  const [landed, setLanded] = useState(false);
  useMotionValueEvent(progress, "change", (v) => setLanded(v >= end));

  return (
    <motion.div className="absolute top-[38%] left-1/2" style={{ x: `calc(${note.x}vw * var(--spread, 1))`, y, rotate, scale: out, zIndex: index }}>
      <div
        className={`flex size-[180px] -translate-x-1/2 items-start p-5 font-hand text-[19px] leading-snug whitespace-pre-line text-[#2b313b] shadow-[0_2px_4px_rgba(0,0,0,.08),0_18px_40px_rgba(0,0,0,.25)] sm:size-[240px] sm:text-[22px] ${
          landed ? "animate-jiggle" : ""
        }`}
        style={{ background: note.color }}
      >
        {note.text}
      </div>
    </motion.div>
  );
}
