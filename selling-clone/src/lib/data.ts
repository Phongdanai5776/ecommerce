/** All people, numbers and images here are fictional placeholders. */
export const img = (seed: string, w = 600, h = w) => `https://picsum.photos/seed/b2-${seed}/${w}/${h}`;

export type Freelancer = { name: string; role: string; city: string; seed: string };

export const orbitPeople: Freelancer[] = [
  { name: "Nara P.", role: "ช่างภาพงานแต่ง", city: "เชียงใหม่", seed: "wed" },
  { name: "Ton K.", role: "AI video editor", city: "กรุงเทพฯ", seed: "vid" },
  { name: "Mali S.", role: "นักออกแบบแพ็กเกจ", city: "กรุงเทพฯ", seed: "pack" },
  { name: "Kenji A.", role: "Interior designer", city: "โตเกียว", seed: "int" },
  { name: "Ploy W.", role: "Illustrator", city: "ขอนแก่น", seed: "ill" },
  { name: "Arun D.", role: "Sound composer", city: "กรุงเทพฯ", seed: "snd" },
  { name: "Linh T.", role: "Graphic designer", city: "โฮจิมินห์", seed: "gfx" },
  { name: "Beam R.", role: "Web developer", city: "ภูเก็ต", seed: "web" },
  { name: "Maya C.", role: "Fashion photographer", city: "สิงคโปร์", seed: "fash" },
  { name: "Pete N.", role: "Travel content", city: "กระบี่", seed: "trv" },
  { name: "June L.", role: "Brand strategist", city: "จาการ์ตา", seed: "brd" },
  { name: "Kla M.", role: "3D artist", city: "กรุงเทพฯ", seed: "3d" },
  { name: "Fah J.", role: "Food stylist", city: "เชียงราย", seed: "food" },
  { name: "Omar Z.", role: "Motion designer", city: "กัวลาลัมเปอร์", seed: "mot" },
];

export type Showcase = {
  slug: string;
  label: string;
  name: string;
  handle: string;
  followers: string;
  bio: string;
  earned: string;
  orders: number;
  rehires: number;
  rating: string;
  cover: { kind: "type"; words: string[]; from: string; to: string } | { kind: "photo"; seed: string };
  seed: string;
};

export const showcases: Showcase[] = [
  {
    slug: "sound-composer",
    label: "นักแต่งเพลงประกอบ",
    name: "Arun Deesawat",
    handle: "@arun.score",
    followers: "98K",
    bio: "นักแต่งดนตรีประกอบภาพยนตร์และซีรีส์ ทำงานกับสตูดิโอทั่วเอเชียมากว่า 10 ปี",
    earned: "฿4.8M+",
    orders: 112,
    rehires: 51,
    rating: "4.9",
    cover: { kind: "type", words: ["MUSIC", "SCORE"], from: "#e0101b", to: "#3b0a6e" },
    seed: "snd",
  },
  {
    slug: "photographer",
    label: "ช่างภาพ",
    name: "Nara Pimchan",
    handle: "@nara.frames",
    followers: "52K",
    bio: "ภาพแฟชั่น / โฆษณา / งานแต่ง ถ่ายทั่วไทยและต่างประเทศ",
    earned: "฿3.6M",
    orders: 88,
    rehires: 34,
    rating: "5.0",
    cover: { kind: "photo", seed: "moto" },
    seed: "wed",
  },
  {
    slug: "video-editor",
    label: "ตัดต่อวิดีโอ",
    name: "Ton Kittisak",
    handle: "@ton.cuts",
    followers: "130K",
    bio: "ตัดต่อคอนเทนต์สายยาว + Shorts ด้วยเวิร์กโฟลว์ AI ส่งงานใน 48 ชม.",
    earned: "฿2.1M",
    orders: 240,
    rehires: 119,
    rating: "4.9",
    cover: { kind: "type", words: ["EDIT", "CUT", "PLAY"], from: "#0f172a", to: "#0ea5e9" },
    seed: "vid",
  },
  {
    slug: "graphic-designer",
    label: "นักออกแบบกราฟิก",
    name: "Linh Tran",
    handle: "@linh.makes",
    followers: "41K",
    bio: "โลโก้ แบรนด์ไอเดนติตี้ และแพ็กเกจจิ้งสำหรับแบรนด์ D2C",
    earned: "฿1.9M",
    orders: 156,
    rehires: 62,
    rating: "4.8",
    cover: { kind: "type", words: ["BRAND", "FORM"], from: "#f97316", to: "#facc15" },
    seed: "gfx",
  },
  {
    slug: "ai-automation",
    label: "AI Automation",
    name: "Kla Montri",
    handle: "@kla.flows",
    followers: "27K",
    bio: "สร้าง AI agent และ workflow อัตโนมัติให้ทีมขายและซัพพอร์ต",
    earned: "฿1.2M",
    orders: 64,
    rehires: 30,
    rating: "5.0",
    cover: { kind: "type", words: ["AGENT", "FLOW"], from: "#064e3b", to: "#34d399" },
    seed: "3d",
  },
  {
    slug: "web-developer",
    label: "นักพัฒนาเว็บ",
    name: "Beam Rattana",
    handle: "@beam.dev",
    followers: "64K",
    bio: "เว็บไซต์ แอปพลิเคชัน Full-Stack + AI ครบจบในทีมเดียว",
    earned: "฿5.2M+",
    orders: 104,
    rehires: 45,
    rating: "4.9",
    cover: { kind: "type", words: ["WEB", "DEV+"], from: "#1e1b4b", to: "#7c3aed" },
    seed: "web",
  },
];

export const painNotes = [
  { text: "ใช้แชท 3 แอป\nคุยกับลูกค้า\nคนละที่", color: "#b3efbd", x: -27, y: -2, r: -4 },
  { text: "ลูกค้ายัง\nไม่โอนเงินเลย…", color: "#d4c6ff", x: -7, y: -6, r: 4 },
  { text: "เอกสารงาน\nเก็บไว้ไหนดีนะ?", color: "#ffb4a2", x: 15, y: -10, r: -3 },
  { text: "ยังไม่มีรีวิว\nให้ลูกค้าเชื่อใจ…", color: "#ffe08a", x: -20, y: 24, r: 3 },
  { text: "ทำเว็บพอร์ต\nยังไงดี?", color: "#bfe6ff", x: 2, y: 22, r: -5 },
  { text: "ต้องทำใบเสนอราคา\nอีกแล้ว", color: "#ffc6e6", x: -38, y: 30, r: 6 },
  { text: "ลูกค้าหายไป\nกลางทาง…", color: "#ffd2a8", x: 22, y: 26, r: 2 },
] as const;
