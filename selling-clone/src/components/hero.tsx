"use client";

import { ChevronsDown } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue, transform } from "motion/react";
import { useRef } from "react";
import { img, orbitPeople, type Freelancer } from "@/lib/data";

/** Final resting positions around the headline (vw / vh from centre) + tilt. */
const SLOTS = [
  { x: -41, y: -30, r: -4 },
  { x: -27, y: -27, r: 3 },
  { x: -40, y: 8, r: -2 },
  { x: -27, y: 26, r: 4 },
  { x: -14, y: -50, r: -3 },
  { x: -15, y: 49, r: 3 },
  { x: -56, y: 32, r: 5 },
  { x: 41, y: -28, r: 3 },
  { x: 27, y: -28, r: -3 },
  { x: 40, y: 9, r: 4 },
  { x: 28, y: 27, r: -2 },
  { x: 14, y: -51, r: 4 },
  { x: 13, y: 50, r: -4 },
  { x: 56, y: -4, r: -5 },
];

export function Hero() {
  const track = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  // 0 → hero pinned at top, 1 → hero track fully scrolled past
  const { scrollYProgress: p } = useScroll({ target: track, offset: ["start start", "end start"] });

  const titleOpacity = useTransform(p, transform([0, 0.35], [1, 0]));
  const titleY = useTransform(p, [0, 0.35], [0, -40]);
  const titleScale = useTransform(p, [0, 0.35], [1, 0.94]);
  const stageRotate = useTransform(p, [0, 0.5], [0, 8]);

  return (
    <section ref={track} className="relative h-[200vh]">
      <div className="sticky top-0 h-screen overflow-hidden" style={{ perspective: 1400 }}>
        <motion.div className="absolute inset-0" style={{ rotateX: reduce ? 0 : stageRotate, transformStyle: "preserve-3d" }}>
          {orbitPeople.map((person, i) => (
            <OrbitCard key={person.seed} person={person} slot={SLOTS[i]!} index={i} progress={p} reduce={!!reduce} />
          ))}
        </motion.div>

        {/* Mobile scrim so the headline stays readable over the cards */}
        <motion.div style={{ opacity: titleOpacity }} className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_75%_30%_at_center,rgba(255,255,255,.95)_45%,transparent)] sm:hidden" />

        {/* Headline */}
        <motion.div
          style={{ opacity: titleOpacity, y: titleY, scale: titleScale }}
          className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center"
        >
          <motion.h1
            initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 1, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="display max-w-[16ch] text-[44px] text-ink sm:text-[64px]"
          >
            <span className="block">โชว์ให้โลกรู้ว่า</span>
            <span className="block">
              <span className="relative inline-block px-1 font-hand text-[1.08em] font-normal">
                คุณ
                <HandUnderline />
              </span>{" "}
              ทำอะไรได้
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 max-w-[36ch] text-[17px] leading-relaxed text-ink-2 sm:text-[19px]"
          >
            ในยุค AI ผลงานของคุณคือเหตุผลที่ลูกค้าเลือกคุณ
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <a href="#" className="rounded-full bg-ink px-6 py-3 text-[16px] font-medium text-white transition hover:bg-black">
              เริ่มต้นใช้งาน
            </a>
            <a href="#profile-showcase" className="rounded-full border border-line bg-white/60 px-6 py-3 text-[16px] font-medium text-ink backdrop-blur transition hover:bg-white">
              ดูโปรไฟล์ที่สร้างแรงบันดาลใจ
            </a>
          </motion.div>
        </motion.div>

        <a href="#people" className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-[14px] text-muted">
          เลื่อนลง
          <ChevronsDown className="animate-chevron size-4" />
        </a>
      </div>
    </section>
  );
}

function OrbitCard({
  person,
  slot,
  index,
  progress,
  reduce,
}: {
  person: Freelancer;
  slot: { x: number; y: number; r: number };
  index: number;
  progress: MotionValue<number>;
  reduce: boolean;
}) {
  // Scroll: cards drift further out and slightly forward (3D) as the hero is scrolled away
  const spread = useTransform(progress, [0, 0.6], [1, 1.45]);
  const x = useTransform(spread, (s) => `${slot.x * s}vw`);
  const y = useTransform(spread, (s) => `${slot.y * s}vh`);
  const z = useTransform(progress, [0, 0.6], [0, 120 + (index % 3) * 60]);
  const opacity = useTransform(progress, transform([0, 0.2, 0.6], [1, 0.8, 0]));

  // Splash: start bunched on a small ring at the centre, then fly to the slot
  const angle = (index / SLOTS.length) * Math.PI * 2;
  const ring = { x: Math.cos(angle) * 140, y: Math.sin(angle) * 140 };

  return (
    <motion.div className="absolute top-1/2 left-1/2 -mt-[126px] -ml-[104px]" style={{ x, y, z, opacity }}>
      <motion.div
        initial={reduce ? false : { x: ring.x, y: ring.y, scale: 0.45, opacity: 0, rotate: (angle * 180) / Math.PI / 6 }}
        animate={{ x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }}
        transition={{ duration: 1.25, delay: 0.1 + index * 0.035, ease: [0.16, 1, 0.3, 1] }}
      >
        <SplashOffset slot={slot} reduce={reduce} index={index}>
          <div className="max-sm:scale-[0.6]">
            <ProfileMini person={person} tilt={slot.r} index={index} />
          </div>
        </SplashOffset>
      </motion.div>
    </motion.div>
  );
}

/** Animates from the centre of the screen to the slot position (separate layer so vw/vh units work). */
function SplashOffset({ slot, reduce, index, children }: { slot: { x: number; y: number }; reduce: boolean; index: number; children: React.ReactNode }) {
  return (
    <motion.div
      initial={reduce ? false : { x: `${-slot.x}vw`, y: `${-slot.y}vh` }}
      animate={{ x: "0vw", y: "0vh" }}
      transition={{ duration: 1.25, delay: 0.1 + index * 0.035, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function ProfileMini({ person, tilt = 0, index = 0 }: { person: Freelancer; tilt?: number; index?: number }) {
  return (
    <article
      className="animate-float w-[208px] overflow-hidden rounded-[12px] bg-white shadow-[0_2px_4px_rgba(0,0,0,.08),0_12px_32px_rgba(0,0,0,.06)]"
      style={{ ["--r" as string]: `${tilt}deg`, animationDelay: `${-index * 0.7}s` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img(person.seed, 416, 300)} alt="" className="h-[150px] w-full object-cover" loading="eager" />
      <div className="relative px-3 pt-7 pb-3">
        <span className="absolute -top-6 left-3 block size-12 overflow-hidden rounded-full border-[3px] border-white bg-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img(`${person.seed}-face`, 96)} alt="" className="size-full object-cover" />
          <span className="absolute right-0.5 bottom-0.5 size-2.5 rounded-full border-2 border-white bg-[#34c759]" />
        </span>
        <p className="text-[13px] font-semibold text-ink">{person.name}</p>
        <p className="mt-0.5 truncate text-[11px] text-muted">
          {person.role} · {person.city}
        </p>
      </div>
    </article>
  );
}

function HandUnderline() {
  return (
    <motion.svg viewBox="0 0 120 14" className="absolute -bottom-1 left-0 h-3 w-full overflow-visible" aria-hidden>
      <motion.path
        d="M3 9 C 30 3, 70 3, 117 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, delay: 1.3, ease: [0.16, 1, 0.3, 1] }}
      />
    </motion.svg>
  );
}
