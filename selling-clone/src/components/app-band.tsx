"use client";

import { motion } from "motion/react";
import { DrawUnderline } from "./draw-underline";
import { Logo } from "./logo";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Simple deterministic QR-looking grid (decorative placeholder, not a real code). */
function FakeQr() {
  const n = 21;
  const cells: boolean[] = [];
  let seed = 7;
  for (let i = 0; i < n * n; i++) {
    seed = (seed * 9301 + 49297) % 233280;
    cells.push(seed / 233280 > 0.52);
  }
  const finder = (x: number, y: number) => {
    const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
    for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]] as const) {
      if (inBox(ox, oy)) {
        const dx = x - ox, dy = y - oy;
        return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
      }
    }
    return null;
  };
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="size-full" shapeRendering="crispEdges" aria-label="QR (ตัวอย่าง)">
      {cells.map((on, i) => {
        const x = i % n, y = Math.floor(i / n);
        const f = finder(x, y);
        return (f ?? on) ? <rect key={i} x={x} y={y} width="1" height="1" fill="#1d1d1f" /> : null;
      })}
    </svg>
  );
}

function StoreButton({ top, bottom, icon }: { top: string; bottom: string; icon: React.ReactNode }) {
  return (
    <a href="#" className="flex items-center gap-2.5 rounded-xl bg-ink px-4 py-2.5 text-white transition-transform duration-300 hover:scale-[1.03]">
      {icon}
      <span className="leading-tight">
        <span className="block text-[10px] text-white/70">{top}</span>
        <span className="block text-[16px] font-semibold tracking-[-0.01em]">{bottom}</span>
      </span>
    </a>
  );
}

export function AppBand() {
  return (
    <section id="app" className="overflow-hidden bg-[#f5f5f7] px-6 py-28 sm:py-36">
      <div className="mx-auto grid max-w-[1100px] items-center gap-14 md:grid-cols-[1.1fr_1fr]">
        <div>
          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, ease: EASE }}
            className="display text-[36px] sm:text-[56px]"
          >
            ความเป็นไปได้
            <br />
            ในกระเป๋าคุณ
          </motion.h2>
          <p className="mt-4 text-[19px] text-ink-2">
            <DrawUnderline color="var(--blue)" delay={0.5}>
              ดาวน์โหลดแอป brand2
            </DrawUnderline>{" "}
            รับงาน ตอบแชท ติดตามรายได้ ได้ทุกที่
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <StoreButton
              top="ดาวน์โหลดได้ที่"
              bottom="App Store"
              icon={
                <svg viewBox="0 0 24 24" className="size-6 fill-current" aria-hidden>
                  <path d="M16.4 12.6c0-2.4 2-3.5 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.6.9-.8 0-1.9-.9-3.1-.8-1.6 0-3.1.9-3.9 2.4-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.1.8c1.3 0 2.1-1.2 2.9-2.4.9-1.3 1.3-2.7 1.3-2.7s-2.6-1-2.6-3.9ZM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4Z" />
                </svg>
              }
            />
            <StoreButton
              top="ดาวน์โหลดได้ที่"
              bottom="Google Play"
              icon={
                <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
                  <path d="M4 3.5v17l9-8.5-9-8.5Z" fill="#30d158" />
                  <path d="M4 3.5 16 10l-3 2-9-8.5Z" fill="#2997ff" />
                  <path d="M4 20.5 16 14l-3-2-9 8.5Z" fill="#ff453a" />
                  <path d="m16 10 4 2-4 2-3-2 3-2Z" fill="#ffd60a" />
                </svg>
              }
            />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 80, rotate: -4 }}
          whileInView={{ opacity: 1, y: 0, rotate: -2 }}
          viewport={{ once: true }}
          transition={{ duration: 1.1, ease: EASE }}
          className="mx-auto flex w-full max-w-[380px] items-center gap-6 rounded-[32px] bg-white p-7 shadow-[0_30px_80px_rgba(0,0,0,.12)]"
        >
          <div className="size-32 shrink-0 rounded-2xl bg-white p-2 ring-1 ring-line">
            <FakeQr />
          </div>
          <div>
            <Logo className="h-7" />
            <p className="mt-3 text-[14px] leading-snug text-muted">สแกนเพื่อดาวน์โหลด<br />บน iOS และ Android</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
