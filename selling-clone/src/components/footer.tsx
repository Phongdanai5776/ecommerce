import { Logo } from "./logo";

const COLS = [
  { h: "สำหรับฟรีแลนซ์", items: ["สร้างโปรไฟล์", "ค่าธรรมเนียม", "แอปมือถือ", "ศูนย์ช่วยเหลือ"] },
  { h: "สำหรับผู้จ้าง", items: ["ค้นหาฟรีแลนซ์", "วิธีการจ้างงาน", "การรับประกัน", "สำหรับองค์กร"] },
  { h: "brand2", items: ["เกี่ยวกับเรา", "ร่วมงานกับเรา", "บล็อก", "ติดต่อเรา"] },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-[#f5f5f7] px-6 pt-14 pb-10 text-[13px] text-muted">
      <div className="mx-auto max-w-[1100px]">
        <div className="grid gap-10 sm:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo className="h-7" />
            <p className="mt-3 max-w-[30ch] leading-relaxed">พื้นที่โชว์ผลงานและรับงานสำหรับฟรีแลนซ์ยุค AI</p>
          </div>
          {COLS.map((c) => (
            <div key={c.h}>
              <h4 className="font-semibold text-ink">{c.h}</h4>
              <ul className="mt-3 space-y-2">
                {c.items.map((i) => (
                  <li key={i}>
                    <a href="#" className="hover:text-ink hover:underline">
                      {i}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <p>© {new Date().getFullYear()} brand2 — โปรเจกต์ฝึก Reverse Engineering (ไม่เกี่ยวข้องกับเว็บไซต์ต้นฉบับ)</p>
          <div className="flex gap-5">
            <a href="#" className="hover:text-ink">ข้อกำหนด</a>
            <a href="#" className="hover:text-ink">ความเป็นส่วนตัว</a>
            <span>ไทย (TH)</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
