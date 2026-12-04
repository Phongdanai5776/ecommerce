"use client";

import { ChevronRight } from "lucide-react";
import { AnimatePresence, motion, useInView, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { img } from "@/lib/data";
import { DrawUnderline } from "./draw-underline";

const EASE = [0.16, 1, 0.3, 1] as const;

/** White card on a dark page that "shrinks" in from full-bleed as it enters, like the original. */
export function Commission() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const inset = useTransform(p, [0.4, 1], [0, 20]);
  const radius = useTransform(p, [0.4, 1], [0, 40]);

  return (
    <section ref={ref} data-theme="dark" className="bg-navy pb-5">
      <motion.div style={{ marginInline: inset, borderRadius: radius }} className="overflow-hidden bg-white px-6 py-28 sm:py-36" data-theme="light">
        <div className="mx-auto max-w-[1100px]">
          <h2 className="display text-center text-[34px] sm:text-[56px]">
            <span className="block text-[#86868b]">แพลตฟอร์มอื่นหักค่าคอมฯ ไม่หยุด</span>
            <span className="block">
              <DrawUnderline>เราให้คุณเก็บได้มากกว่า</DrawUnderline>
            </span>
          </h2>

          {/* Row 1 — bring your own clients */}
          <div className="mt-24 grid items-center gap-12 md:grid-cols-2">
            <OwnClientVisual />
            <div>
              <h3 className="display text-[30px] sm:text-[40px]">
                พาลูกค้ามาเอง
                <br />
                เก็บเต็ม <span className="text-blue">100%</span>
              </h3>
              <p className="mt-4 max-w-[44ch] text-[17px] leading-relaxed text-ink-2">
                ส่งลิงก์โปรไฟล์ให้ลูกค้า แล้วปิดงานผ่านระบบได้เลย ไม่มีค่าธรรมเนียมแพลตฟอร์มตลอดไป
                (อาจมีค่าธรรมเนียมช่องทางชำระเงิน)
              </p>
              <a href="#" className="mt-4 inline-flex items-center text-[17px] text-blue hover:underline">
                ทำไมควรพาลูกค้ามาที่ brand2 <ChevronRight className="size-4" />
              </a>
            </div>
          </div>

          {/* Row 2 — clients we introduce */}
          <div className="mt-28 grid items-center gap-12 md:grid-cols-2">
            <div className="md:order-2">
              <FeeCapVisual />
            </div>
            <div className="md:order-1">
              <h3 className="display text-[30px] sm:text-[40px]">
                ลูกค้าที่เราแนะนำ?
                <br />
                ถึงเพดานแล้ว <span className="text-blue">0%</span>
              </h3>
              <p className="mt-4 max-w-[44ch] text-[17px] leading-relaxed text-ink-2">
                เมื่อเราแนะนำลูกค้าให้ เราคิดค่าธรรมเนียมจากยอดที่ลูกค้าจ่ายจนถึงเพดาน
                หลังจากนั้นคุณเก็บได้ 100% ทุกรายการ
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function OwnClientVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });
  return (
    <div ref={ref} className="relative h-[280px]">
      <div className="absolute top-4 left-4 flex items-center gap-2 text-[13px] text-ink-2">
        <span className="flex -space-x-2">
          {["c1", "c2", "c3"].map((s) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={s} src={img(`${s}-face`, 64)} alt="" className="size-8 rounded-full border-2 border-white object-cover" />
          ))}
        </span>
        ลูกค้าของคุณ
      </div>
      <svg viewBox="0 0 300 200" className="absolute top-14 left-6 h-[180px] w-[260px]" aria-hidden>
        <motion.path
          d="M20 10 C 0 110, 60 165, 200 160"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={inView ? { pathLength: 1 } : {}}
          transition={{ duration: 1, ease: EASE }}
        />
        <motion.path
          d="M188 148 L 202 160 L 186 171"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ delay: 0.9 }}
        />
      </svg>
      <motion.span
        initial={{ opacity: 0, x: -20 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.8, delay: 0.7, ease: EASE }}
        className="absolute right-[8%] bottom-6 text-[120px] leading-none font-extralight tracking-[-0.05em] sm:text-[150px]"
      >
        0<span className="text-[0.55em]">%</span>
      </motion.span>
    </div>
  );
}

const FRAMES = [
  { earned: "$100", fee: "18%", bar: 0.22 },
  { earned: "$1,500", fee: "9%", bar: 0.62 },
  { earned: "$3,000+", fee: "0%", bar: 1 },
];

/** Three-frame loop: the fee drops as earnings from a client reach the cap. */
function FeeCapVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20% 0px" });
  const [f, setF] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const t = setInterval(() => setF((n) => (n + 1) % FRAMES.length), 2200);
    return () => clearInterval(t);
  }, [inView]);
  const frame = FRAMES[f]!;

  return (
    <div ref={ref} className="relative rounded-[28px] bg-[#f5f5f7] p-8">
      <div className="mb-6 w-fit rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-[14px] shadow-sm">
        ช่วยออกแบบโลโก้ให้หน่อยครับ 🙏
      </div>
      <div className="rounded-2xl bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,.08)]">
        <div className="flex h-[52px] items-end justify-between overflow-hidden">
          <div>
            <p className="flex items-center gap-1.5 text-[12px] text-muted">
              รายได้จาก
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img("john-face", 40)} alt="" className="size-4 rounded-full" /> John
            </p>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={frame.earned}
                initial={{ y: 16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -16, opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="text-[22px] font-semibold tabular-nums"
              >
                {frame.earned} <span className="text-[12px] font-normal text-muted">USD</span>
              </motion.p>
            </AnimatePresence>
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={frame.fee}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -30, opacity: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="text-[44px] leading-none font-medium tracking-[-0.03em] tabular-nums"
            >
              {frame.fee}
            </motion.span>
          </AnimatePresence>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e8e8ed]">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#ff6b6b] via-[#a78bfa] to-[#3b82f6]"
            animate={{ width: `${frame.bar * 100}%` }}
            transition={{ duration: 0.9, ease: EASE }}
          />
        </div>
        <p className="mt-2 text-[12px] text-muted">{frame.bar < 1 ? "กำลังสะสมยอดถึงเพดานค่าธรรมเนียม" : "ถึงเพดานแล้ว — เก็บเต็ม 100%"}</p>
      </div>
    </div>
  );
}
