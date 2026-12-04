"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform, transform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { img, showcases } from "@/lib/data";
import { ProfileCard } from "./profile-card";

const EASE = [0.16, 1, 0.3, 1] as const;
// Scroll phases (fractions of the section's scroll distance)
const RISE_END = 0.14; // card rises over the heading
const MOVE_END = 0.24; // card shrinks & slides right, role list appears

function useIsDesktop() {
  const [desktop, setDesktop] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return desktop;
}

/**
 * "People still need people" → profile showcase.
 * In the original these are one continuous sticky sequence: the big profile card
 * rises over the heading, shrinks, docks on the right and then swaps profiles
 * as you keep scrolling while a role list highlights on the left.
 */
export function ProfileStory() {
  const ref = useRef<HTMLElement>(null);
  const desktop = useIsDesktop();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [active, setActive] = useState(0);

  useMotionValueEvent(p, "change", (v) => {
    const t = Math.max(0, (v - MOVE_END) / (1 - MOVE_END));
    const idx = Math.min(showcases.length - 1, Math.floor(t * showcases.length));
    if (idx !== active) setActive(idx);
    if (v > MOVE_END && v < 0.995) {
      const hash = `#profile-showcase-${showcases[idx]!.slug}`;
      if (location.hash !== hash) history.replaceState(null, "", hash);
    }
  });

  const headingOpacity = useTransform(p, transform([0.04, RISE_END - 0.02], [1, 0]));
  const headingY = useTransform(p, [0, RISE_END], [0, -60]);
  const cardY = useTransform(p, [0, RISE_END], ["52vh", "0vh"]);
  const cardScale = useTransform(p, [RISE_END, MOVE_END], [1, desktop ? 0.78 : 0.92]);
  const cardX = useTransform(p, [RISE_END, MOVE_END], ["0vw", desktop ? "17vw" : "0vw"]);
  const listOpacity = useTransform(p, transform([RISE_END + 0.04, MOVE_END], [0, 1]));
  const listX = useTransform(p, [RISE_END + 0.04, MOVE_END], [-40, 0]);

  return (
    <section id="people" ref={ref} className="relative h-[700vh]">
      <span id="profile-showcase" className="absolute" style={{ top: `${MOVE_END * 100}%` }} />
      <div className="sticky top-0 h-screen overflow-hidden">
        {/* Heading */}
        <motion.div style={{ opacity: headingOpacity, y: headingY }} className="absolute inset-x-0 top-[18vh] px-6 text-center">
          <h2 className="display text-[36px] sm:text-[52px]">
            งานดี ๆ ยังต้องการ <AvatarRoll /> คนจริง ๆ
          </h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-[17px] leading-relaxed text-ink-2">
            ลูกค้าไม่ได้ซื้อแค่ชิ้นงาน แต่ซื้อความเชี่ยวชาญ ประสบการณ์ รสนิยม และความไว้ใจ
            นั่นคือเหตุผลที่พอร์ตโฟลิโอของคุณสำคัญกว่าที่เคย
          </p>
        </motion.div>

        {/* Role list (desktop: left column, mobile: chips) */}
        <motion.ul
          style={{ opacity: listOpacity, x: listX }}
          className={
            desktop
              ? "absolute top-1/2 left-[max(4vw,calc(50vw-600px))] z-10 flex -translate-y-1/2 flex-col gap-3"
              : "absolute inset-x-0 top-[84px] z-10 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
          }
        >
          {showcases.map((s, i) => (
            <li key={s.slug}>
              <a
                href={`#profile-showcase-${s.slug}`}
                className={
                  desktop
                    ? `block origin-left text-[22px] tracking-[-0.02em] transition-all duration-500 ${
                        i === active ? "scale-[1.3] font-semibold text-ink" : "text-[#86868b] hover:text-ink-2"
                      }`
                    : `block rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap ${i === active ? "bg-ink text-white" : "bg-[#f5f5f7] text-ink-2"}`
                }
                style={{ transitionTimingFunction: "var(--ease-out)" }}
              >
                {s.label}
              </a>
            </li>
          ))}
        </motion.ul>

        {/* Big profile card */}
        <motion.div
          style={{ y: cardY, x: cardX, scale: cardScale }}
          className={`absolute inset-x-0 flex justify-center ${desktop ? "top-[96px]" : "top-[140px]"}`}
        >
          <div className="relative">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={showcases[active]!.slug}
                initial={{ opacity: 0, y: 60, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -60, scale: 0.97 }}
                transition={{ duration: 0.6, ease: EASE }}
              >
                <ProfileCard s={showcases[active]!} />
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/** Inline circle that rolls through faces — stands in for the "o" in the original headline. */
function AvatarRoll() {
  const faces = ["snd", "wed", "vid", "gfx", "web", "snd"];
  return (
    <span className="relative inline-block size-[0.9em] translate-y-[0.12em] overflow-hidden rounded-full bg-line align-baseline ring-2 ring-white">
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col"
        animate={{ y: faces.map((_, i) => `-${(i * 100) / faces.length}%`) }}
        transition={{ duration: faces.length * 1.1, ease: EASE, repeat: Infinity, times: faces.map((_, i) => i / (faces.length - 1)) }}
      >
        {faces.map((f, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={img(`${f}-face`, 96)} alt="" className="aspect-square w-full object-cover" />
        ))}
      </motion.span>
    </span>
  );
}
