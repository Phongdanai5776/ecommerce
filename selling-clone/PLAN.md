# Selling page clone — แผนงาน (Reverse engineering)

> เป้าหมาย: แกะ UI + animation ของหน้า **fastwork.com/selling** ให้ใกล้ต้นฉบับที่สุด
> (โจทย์เขียน fastwook.com แต่โดเมนนี้ไม่มีอยู่จริง — fastwork.com redirect ไป `/selling` พอดี จึงใช้หน้านี้)
> ใช้โลโก้และฟอนต์ของเราเองแบบ Apple style — **ไม่ใช้โลโก้/ชื่อแบรนด์ รูป หรือข้อมูลบุคคลจริงของต้นฉบับ**

## 1. ผลการวิเคราะห์ต้นฉบับ

| หัวข้อ | สิ่งที่พบ |
| --- | --- |
| Framework | **SvelteKit** (`/_app/immutable/*`), CSS แยกต่อ component (`svelte-xxxx`) |
| Animation lib | **ไม่ใช้ GSAP / Lenis / Framer** — เขียนเองทั้งหมดด้วย scroll progress (JS) + CSS `@keyframes` + class toggle (`is-visible`, `is-play`, `seen`) ผ่าน IntersectionObserver |
| เทคนิคหลัก | **Sticky scrollytelling**: section สูง 2–4 เท่าจอ มี child `position: sticky` แล้วผูก transform/opacity กับ % การ scroll |
| Easing | `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out) ระยะ 0.6s เกือบทุกจุด |
| ฟอนต์ | Google Sans (Latin + Thai) + **Playpen Sans** (ลายมือ — คำว่า “คุณ”, sticky notes) |
| สี | ขาว `#fff` / dark navy `#131922` / ข้อความ `#1f1f1f`, gradient accent (ชมพู-ส้ม-ฟ้า) |
| อื่น ๆ | header ลอยเป็นแคปซูลกระจก (backdrop-blur + mask gradient), app banner ด้านบน, View Transitions API |

### โครงหน้า (ความสูงรวม ~8,900px)

| # | Section | ความสูง | Animation |
| --- | --- | --- | --- |
| 0 | App top bar | 40px | slide-in ลงมา ปิดได้ |
| 1 | **Hero** “Show the world what คุณ can do” | track 1536 / sticky 768 | การ์ดโปรไฟล์ ~12 ใบ **ring splash** (เริ่มเป็นวงแหวนกลางจอแล้วกระจายออก) → ลอยรอบหัวข้อแบบ 3D orbit, เอียงสุ่ม, opacity เปลี่ยนตาม scroll, “Scroll down” chevron |
| 2 | **People still need people** | 3583 | หัวข้อ + avatar วิ่งเป็นแถวแทนตัว “o”, การ์ดโปรไฟล์ใหญ่ **ขยาย→หดเข้า (shrinking)** ตาม scroll |
| 3 | **Profile showcase** | 3162 / sticky | เมนูอาชีพซ้าย 6 รายการ (active ตัวใหญ่ดำ), การ์ดโปรไฟล์ขวา **เปลี่ยนตามช่วง scroll** + hash URL `#profile-showcase-*`, cover แบบ typographic |
| 4 | **Freelancing is hard enough…** (dark) | 2383 / sticky | sticky notes สีพาสเทล **ร่วงลงมาซ้อนกัน** หมุนเอียง (keyframe `jiggle`) ฟอนต์ลายมือ |
| 5 | **Commission** | 1055 / sticky | การ์ดขาวมุมมนบนพื้น dark **หดขอบตาม scroll**, “We let you keep more.” + **เส้นใต้วาดเอง** (SVG stroke-dashoffset), เลข **0% / 18%** สลับเฟรม (`three-frame-*`) |
| 6 | **One platform for everything** (dark) | 1848 | 4 feature rows สลับซ้าย-ขวา: portfolio+reviews, search “What do you need help with?”, ทำงานได้ทั่วโลก (shield + ธง), Quotation/Orders cards **rise/lift** |
| 7 | **Get the app** | 766 | “Possibilities in your pocket” + underline วาด, การ์ดแอป + QR + ปุ่มสโตร์ |
| 8 | Footer | — | — |

## 2. Stack ที่จะใช้ (ให้ตรงกับโปรเจกต์แรก)

- **Next.js 16 + React 19 + Tailwind CSS v4** (Bun)
- **motion** (Framer Motion v12) — `useScroll` / `useTransform` / `useSpring` แทน JS scroll handler ของต้นฉบับ ได้ผลเหมือนกันแต่เขียนสั้นกว่า
- CSS `@keyframes` สำหรับ jiggle, underline draw, rise/lift (เลียนแบบต้นฉบับตรง ๆ)
- `IntersectionObserver` (ผ่าน `useInView`) สำหรับ class toggle แบบเล่นครั้งเดียว

## 3. Logo & Font — Apple style

- **ฟอนต์หลัก**: `-apple-system, "SF Pro Display", "SF Pro Text"` → fallback **Inter** (โครงคล้าย SF ที่สุดบน Windows/Android), ภาษาไทย **IBM Plex Sans Thai Looped** (ใกล้ Sukhumvit/Thonburi ของ Apple)
  *SF Pro ห้ามฝังเป็น web font ตาม license จึงใช้ system font บนเครื่อง Apple แล้ว fallback*
- **ฟอนต์ลายมือ**: Playpen Sans + Playpen Sans Thai (Google Fonts, OFL) — ตรงกับต้นฉบับ
- **โลโก้**: wordmark ของเราเอง **“brand2”** ตัวหนา tracking แคบ + สัญลักษณ์เรียบ ๆ โทนเดียว (SVG) สไตล์ Apple — ไม่ใช้โลโก้ fastwork
- typographic scale แบบ apple.com: หัวข้อ 56–80px weight 600, letter-spacing -0.02em, body 17–21px

## 4. Content & assets

- เขียนข้อความเองเป็นภาษาไทย คงโครงและน้ำเสียงเดิม (ไม่คัดลอกข้อความต้นฉบับทั้งดุ้น)
- ฟรีแลนซ์เป็น **บุคคลสมมติ** + รูปจาก picsum / avatar gradient (ไม่ใช้ชื่อ-รูปคนจริงจากต้นฉบับ)

## 5. ลำดับงาน (3.2)

1. ✅ Scaffold `selling-clone/` (Next 16, Tailwind v4, motion) + ฟอนต์ + โลโก้ + design tokens
2. ✅ Header แคปซูลกระจก + app top bar
3. ✅ Hero orbit (ring splash → orbit + scroll fade)
4. ✅ People still need people (avatar row + การ์ด shrink)
5. ✅ Profile showcase (sticky, เปลี่ยนการ์ดตาม scroll + hash)
6. ✅ Pain sticky notes (dark)
7. ✅ Commission (card shrink + underline draw + 0%/18%)
8. ✅ Platform 4 rows (rise/lift)
9. ✅ Get the app + footer
10. ✅ เปรียบเทียบกับต้นฉบับทีละ section ที่ความกว้าง 1440 / 800 / 390 แล้วจูนระยะ-timing
11. ✅ `prefers-reduced-motion` ปิด animation ทั้งหมด

## 6. สิ่งที่ไม่ทำ

- ระบบ login / ข้อมูลจริง / analytics (Amplitude, Hotjar, GTM) — หน้า Selling เป็น landing page ล้วน

## สถานะ (3.2)

ทำครบทุก section แล้ว: `bun run typecheck` และ `bun run build` ผ่าน ทดสอบในเบราว์เซอร์ที่ 1440px และ 390px แล้ว

วิธีรัน: `cd selling-clone && bun install && bun run dev` แล้วเปิด http://localhost:3100

สิ่งที่เรียนรู้ระหว่างทำ:
- Motion 12 จะ "เร่ง" `useTransform(scrollYProgress, [...], [...])` ที่เป็น `opacity` ไปใช้ ScrollTimeline ของเบราว์เซอร์ ซึ่งคำนวณช่วงผิดเมื่อ section เป็น sticky แก้โดยใช้ `useTransform(p, transform([...], [...]))` (แบบฟังก์ชันจะไม่ถูกเร่ง)
- สระบน/วรรณยุกต์ไทยถูกตัดถ้า line-height ต่ำแบบหัวข้อภาษาอังกฤษ (1.08) จึงปรับ `.display` เป็น 1.22
- บนมือถือ ย่อการ์ด orbit เหลือ 60% และวาง radial scrim ใต้หัวข้อ
