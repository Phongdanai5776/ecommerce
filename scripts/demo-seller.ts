/**
 * Creates a demo seller with an approved store, two products, a T-shirt with colour/size
 * options and the coupon WELCOME10 (safe to rerun).
 *   bun scripts/demo-seller.ts
 * Needs the API running. Login: seller@brand2.local / seller12345
 */
const API = process.env.API ?? "http://localhost:4000";
const WEB = process.env.WEB ?? "http://localhost:3000";

async function session(email: string, password: string, name?: string) {
  let cookie = "";
  const send = async (path: string, json?: unknown, method = json ? "POST" : "GET") => {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: { origin: WEB, cookie, ...(json ? { "content-type": "application/json" } : {}) },
      body: json ? JSON.stringify(json) : undefined,
    });
    const set = res.headers.getSetCookie();
    if (set.length) cookie = set.map((c) => c.split(";")[0]).join("; ");
    return { status: res.status, body: (await res.json().catch(() => null)) as any };
  };
  const signIn = await send("/api/auth/sign-in/email", { email, password });
  if (signIn.status !== 200) {
    if (!name) throw new Error(`cannot sign in as ${email}`);
    const up = await send("/api/auth/sign-up/email", { email, password, name });
    if (up.status !== 200) throw new Error(`sign up failed: ${JSON.stringify(up.body)}`);
  }
  return send;
}

const seller = await session("seller@brand2.local", "seller12345", "ผู้ขายตัวอย่าง");
let { store } = (await seller("/api/seller/store")).body;
if (!store) {
  store = (
    await seller("/api/seller/apply", {
      name: "ร้านของใช้ดีดี",
      description: "ร้านตัวอย่างสำหรับทดลอง Seller Center ของใช้ในบ้านคัดมาแล้ว ส่งไวทุกวัน",
      phone: "0812345678",
    })
  ).body;
}

const admin = await session("admin@brand2.local", "admin12345");
if (store.status !== "approved") await admin(`/api/admin/stores/${store.id}/status`, { status: "approved" });

const categories = (await seller("/api/categories")).body as { id: number; slug: string }[];
const homeKitchen = categories.find((c) => c.slug === "home-kitchen")?.id ?? categories[0]!.id;
const { total } = (await seller("/api/seller/products")).body;
if (total === 0) {
  const items = [
    { title: "แก้วเก็บความเย็นสแตนเลส 600 มล.", brand: "ดีดีโฮม", priceCents: 29000, stock: 40, bullets: ["เก็บเย็นได้นาน 12 ชั่วโมง", "ฝาปิดกันหก"] },
    { title: "กล่องเก็บของพับได้ ผ้าแคนวาส ชุด 3 ใบ", brand: "ดีดีโฮม", priceCents: 45900, stock: 25, bullets: ["พับเก็บได้เมื่อไม่ใช้", "มีหูจับสองด้าน"] },
  ];
  for (const p of items)
    await seller("/api/seller/products", { ...p, description: "สินค้าจากร้านตัวอย่างใน Seller Center", categoryId: homeKitchen, status: "active" });
}

// A product with colour / size options (phase 2)
const fashion = categories.find((c) => c.slug === "fashion")?.id ?? homeKitchen;
const list = (await seller("/api/seller/products?q=" + encodeURIComponent("เสื้อยืดคอกลม"))).body;
if (list.total === 0) {
  const tee = (
    await seller("/api/seller/products", {
      title: "เสื้อยืดคอกลม Cotton 100% ใส่สบาย",
      brand: "ดีดีโฮม",
      description: "ผ้าฝ้ายแท้ ระบายอากาศดี ซักแล้วไม่ย้วย",
      bullets: ["ผ้าฝ้าย 100%", "มี 2 สี 3 ขนาด"],
      priceCents: 19900,
      stock: 0,
      categoryId: fashion,
      status: "active",
    })
  ).body;
  const options = [
    ["ขาว", "S", 19900, 10],
    ["ขาว", "M", 19900, 8],
    ["ขาว", "L", 21900, 0],
    ["ดำ", "S", 19900, 5],
    ["ดำ", "M", 19900, 12],
    ["ดำ", "L", 21900, 3],
  ] as const;
  for (const [color, size, priceCents, stock] of options)
    await seller(`/api/seller/products/${tee.id}/variants`, {
      color,
      size,
      sku: `DD-TEE-${color === "ขาว" ? "WHT" : "BLK"}-${size}`,
      priceCents,
      stock,
    });
}

// A coupon to try at checkout (409 when it already exists)
await admin("/api/admin/coupons", {
  code: "WELCOME10",
  description: "ลด 10% สูงสุด ฿100 สำหรับลูกค้าใหม่",
  type: "percent",
  value: 10,
  maxDiscountCents: 10000,
  minSubtotalCents: 0,
  perUserLimit: 1,
});

console.log(`Demo seller ready: seller@brand2.local / seller12345 → ${WEB}/seller · store ${WEB}/store/${store.slug}`);
