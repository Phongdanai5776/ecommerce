"use client";

import { ChevronRight, FileText, Globe2, Search, ShieldCheck, Star } from "lucide-react";
import { motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { img } from "@/lib/data";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Reveal-on-scroll wrapper: rises and fades in once, like the original's IntersectionObserver class toggles. */
function Rise({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 48 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-12% 0px" }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

const ROWS = [
  {
    title: "พอร์ตโฟลิโอและรีวิว\nในที่เดียว",
    body: "รวมผลงาน บริการ และรีวิวจากลูกค้าจริงไว้ในโปรไฟล์เดียว ให้ลูกค้าตัดสินใจได้เร็วขึ้น",
    Visual: PortfolioVisual,
  },
  {
    title: "ลูกค้าค้นหา\nแล้วเจอคุณ",
    body: "โปรไฟล์ของคุณถูกจัดอันดับในผลการค้นหาตามผลงานและความน่าเชื่อถือ ไม่ต้องจ่ายค่าโฆษณา",
    Visual: SearchVisual,
  },
  {
    title: "รับงานได้\nจากทั่วโลก",
    body: "รับชำระเงินหลายสกุล ระบบพักเงินกลางปกป้องทั้งคุณและลูกค้าจนกว่างานจะเสร็จ",
    Visual: WorldVisual,
  },
  {
    title: "ใบเสนอราคา\nถึงออร์เดอร์ จบในแอปเดียว",
    body: "ส่งใบเสนอราคา รับมัดจำ ติดตามสถานะงาน และออกใบเสร็จได้ครบ ไม่ต้องสลับหลายแอป",
    Visual: OrdersVisual,
  },
];

export function Platform() {
  return (
    <section data-theme="dark" className="bg-navy px-6 py-28 text-white sm:py-40">
      <div className="mx-auto max-w-[1100px]">
        <Rise>
          <h2 className="display text-center text-[36px] sm:text-[56px]">
            แพลตฟอร์มเดียว
            <br />
            <span className="text-white/55">ครบทุกอย่างที่คุณต้องการ</span>
          </h2>
        </Rise>

        <div className="mt-24 flex flex-col gap-28 sm:gap-36">
          {ROWS.map(({ title, body, Visual }, i) => (
            <div key={i} className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
              <Rise className={i % 2 ? "md:order-2" : ""}>
                <Visual />
              </Rise>
              <Rise delay={0.12} className={i % 2 ? "md:order-1" : ""}>
                <h3 className="display text-[30px] whitespace-pre-line sm:text-[40px]">{title}</h3>
                <p className="mt-4 max-w-[42ch] text-[17px] leading-relaxed text-white/65">{body}</p>
                <a href="#" className="mt-4 inline-flex items-center text-[17px] text-[#2997ff] hover:underline">
                  ดูรายละเอียด <ChevronRight className="size-4" />
                </a>
              </Rise>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const panel = "relative overflow-hidden rounded-[28px] bg-navy-2 p-7 ring-1 ring-white/8";

function PortfolioVisual() {
  return (
    <div className={`${panel} h-[340px]`}>
      <div className="grid grid-cols-3 gap-2.5">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={n} src={img(`pf-${n}`, 300, 300)} alt="" className="aspect-square w-full rounded-xl object-cover" />
        ))}
      </div>
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
        className="absolute inset-x-7 bottom-7 rounded-2xl bg-white p-4 text-ink shadow-2xl"
      >
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img("rv-face", 64)} alt="" className="size-7 rounded-full" />
          <span className="text-[13px] font-semibold">คุณมิ้นท์</span>
          <span className="ml-auto flex text-[#ff9f0a]">
            {[0, 1, 2, 3, 4].map((s) => (
              <Star key={s} className="size-3.5 fill-current" />
            ))}
          </span>
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-2">งานไว ตรงบรีฟ สื่อสารง่ายมาก จะกลับมาจ้างอีกแน่นอนค่ะ</p>
      </motion.div>
    </div>
  );
}

const QUERIES = ["ออกแบบโลโก้ร้านกาแฟ", "ตัดต่อวิดีโอ TikTok", "ทำเว็บไซต์ร้านอาหาร"];

function SearchVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const [q, setQ] = useState(0);
  const [text, setText] = useState("");

  // Simple typewriter: type, hold, erase, next query
  useEffect(() => {
    if (!inView) return;
    const full = QUERIES[q]!;
    let i = 0;
    let erasing = false;
    const t = setInterval(() => {
      if (!erasing) {
        i++;
        setText(full.slice(0, i));
        if (i >= full.length + 18) erasing = true; // ~hold
      } else {
        i = Math.min(i, full.length) - 1;
        setText(full.slice(0, Math.max(0, i)));
        if (i <= 0) {
          clearInterval(t);
          setQ((n) => (n + 1) % QUERIES.length);
        }
      }
    }, 70);
    return () => clearInterval(t);
  }, [inView, q]);

  return (
    <div ref={ref} className={`${panel} h-[340px]`}>
      <div className="flex items-center gap-2 rounded-full bg-white px-4 py-3 text-[15px] text-ink">
        <Search className="size-4 text-muted" />
        <span>{text}</span>
        <span className="animate-caret -ml-1.5 h-5 w-px bg-ink" />
      </div>
      <div className="mt-4 flex flex-col gap-2.5">
        {[0, 1, 2].map((n) => (
          <motion.div
            key={`${q}-${n}`}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.5 + n * 0.12, ease: EASE }}
            className={`flex items-center gap-3 rounded-2xl p-3 ${n === 0 ? "bg-white text-ink ring-2 ring-[#2997ff]" : "bg-white/6"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img(`sr-${q}-${n}`, 80)} alt="" className="size-10 rounded-full object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold">{n === 0 ? "คุณ" : ["ฟรีแลนซ์ A", "ฟรีแลนซ์ B"][n - 1]}</p>
              <p className={`text-[12px] ${n === 0 ? "text-muted" : "text-white/50"}`}>★ {(4.9 - n * 0.1).toFixed(1)} · {120 - n * 37} รีวิว</p>
            </div>
            {n === 0 && <span className="rounded-full bg-[#e8f2ff] px-2 py-0.5 text-[11px] font-medium text-blue">อันดับ 1</span>}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const COUNTRIES = ["🇹🇭 ไทย", "🇯🇵 ญี่ปุ่น", "🇺🇸 สหรัฐฯ", "🇸🇬 สิงคโปร์", "🇬🇧 อังกฤษ", "🇦🇺 ออสเตรเลีย", "🇰🇷 เกาหลี", "🇩🇪 เยอรมนี"];

function WorldVisual() {
  return (
    <div className={`${panel} flex h-[340px] flex-col items-center justify-center`}>
      <Globe2 className="absolute -right-16 -bottom-16 size-72 text-white/5" strokeWidth={0.8} />
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease: EASE }}
        className="relative grid size-24 place-items-center rounded-full bg-[#30d158]/15"
      >
        <span className="absolute inset-0 animate-ping rounded-full bg-[#30d158]/10" />
        <ShieldCheck className="size-11 text-[#30d158]" />
      </motion.div>
      <p className="mt-4 text-[15px] text-white/70">ระบบพักเงินกลาง ปลอดภัยทุกธุรกรรม</p>
      <div className="mt-6 flex max-w-[380px] flex-wrap justify-center gap-2">
        {COUNTRIES.map((c, i) => (
          <motion.span
            key={c}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 + i * 0.06, ease: EASE }}
            className="rounded-full bg-white/8 px-3 py-1.5 text-[13px]"
          >
            {c}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

const ORDERS = [
  { t: "ใบเสนอราคา #1042", s: "ส่งแล้ว", c: "bg-white/10 text-white/80" },
  { t: "มัดจำ 50% ได้รับแล้ว", s: "฿6,000", c: "bg-[#30d158]/15 text-[#30d158]" },
  { t: "ส่งงานรอบที่ 1", s: "รอตรวจ", c: "bg-[#ff9f0a]/15 text-[#ff9f0a]" },
  { t: "ปิดงาน + ใบเสร็จ", s: "เสร็จสิ้น", c: "bg-[#2997ff]/15 text-[#2997ff]" },
];

function OrdersVisual() {
  return (
    <div className={`${panel} flex h-[340px] flex-col justify-center gap-3`}>
      {ORDERS.map((o, i) => (
        <motion.div
          key={o.t}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.15 + i * 0.14, ease: EASE }}
          className="flex items-center gap-3 rounded-2xl bg-white/6 px-4 py-3.5"
        >
          <FileText className="size-5 text-white/50" />
          <span className="flex-1 text-[14px]">{o.t}</span>
          <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${o.c}`}>{o.s}</span>
        </motion.div>
      ))}
    </div>
  );
}
