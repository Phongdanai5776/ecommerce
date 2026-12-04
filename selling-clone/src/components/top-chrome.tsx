"use client";

import { ChevronDown, Globe, X } from "lucide-react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { Logo } from "./logo";

/** App banner (40px) + floating glass capsule header, like the original. */
export function TopChrome() {
  const [banner, setBanner] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(y > 560);
    // Switch header contrast while a dark section sits under it
    const probe = document.elementsFromPoint(window.innerWidth / 2, 90).find((el) => el instanceof HTMLElement && el.dataset.theme);
    setDark((probe as HTMLElement | undefined)?.dataset.theme === "dark");
  });

  return (
    <>
      {banner && (
        <div className="relative z-50 flex h-10 animate-[slide-down_0.5s_var(--ease-out)] items-center justify-center gap-3 bg-[#262626] px-10 text-[13px] text-white">
          <span className="grid size-5 place-items-center rounded-[6px] bg-white">
            <span className="block h-2 w-3 rounded-full bg-[#262626]" />
          </span>
          <span>แอป brand2 มาแล้ว</span>
          <a href="#app" className="font-medium underline underline-offset-2">
            ดาวน์โหลดแอป →
          </a>
          <button aria-label="ปิด" onClick={() => setBanner(false)} className="absolute right-4 opacity-80 hover:opacity-100">
            <X className="size-4" />
          </button>
        </div>
      )}

      <header
        className="fixed inset-x-0 z-40 px-4 transition-[top] duration-300"
        style={{ top: banner && !scrolled ? 54 : 14 }}
      >
        <div
          className={`mx-auto flex h-16 max-w-[1240px] items-center justify-between rounded-[32px] px-6 transition-all duration-500 ${
            scrolled ? (dark ? "bg-white/10" : "bg-white/60") : "bg-white/30"
          }`}
          style={{
            backdropFilter: "blur(20px) saturate(1.4)",
            WebkitBackdropFilter: "blur(20px) saturate(1.4)",
            boxShadow: scrolled ? "0 1px 0 rgba(0,0,0,.04), 0 8px 30px rgba(0,0,0,.06)" : "none",
          }}
        >
          <a href="#" aria-label="หน้าแรก">
            <Logo inverted={dark} />
          </a>
          <div className="flex items-center gap-2">
            <button
              className={`flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium ${
                dark ? "bg-white/10 text-white" : "bg-white/80 text-ink shadow-[0_1px_3px_rgba(0,0,0,.08)]"
              }`}
            >
              <Globe className="size-4" /> TH <ChevronDown className="size-3.5" />
            </button>
            <motion.a
              href="#"
              initial={false}
              animate={{ opacity: scrolled ? 1 : 0, width: scrolled ? "auto" : 0, marginLeft: scrolled ? 4 : 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className={`overflow-hidden whitespace-nowrap rounded-full ${dark ? "bg-white text-ink" : "bg-ink text-white"}`}
            >
              <span className="block px-5 py-2.5 text-[14px] font-medium">เริ่มต้นใช้งาน</span>
            </motion.a>
          </div>
        </div>
      </header>
    </>
  );
}
