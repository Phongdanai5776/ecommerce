import { Clock, Store as StoreIcon, XCircle } from "lucide-react";
import Link from "next/link";
import { SellerApplyForm } from "@/components/seller/apply-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMyStore, serverApi } from "@/lib/api";
import { formatBaht, formatDate } from "@/lib/utils";

type Stats = { products: number; orders: number; revenueCents: number; itemsSold: number; toShip: number };

export default async function SellerHome() {
  const store = await getMyStore();

  if (!store)
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div className="flex items-center gap-3">
          <StoreIcon className="size-8" />
          <h1 className="text-3xl font-medium">เปิดร้านขายของกับ brand2.store</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          กรอกข้อมูลร้าน ผู้ดูแลจะตรวจสอบก่อนเปิดขาย เมื่ออนุมัติแล้วคุณเพิ่มสินค้า ดูคำสั่งซื้อ และแจ้งเลขพัสดุได้จากหน้านี้
        </p>
        <SellerApplyForm />
      </div>
    );

  if (store.status === "pending")
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-start gap-3 rounded-lg border bg-white p-6">
        <Clock className="size-8 text-[#c45500]" />
        <h1 className="text-2xl font-medium">ใบสมัครร้าน “{store.name}” รอตรวจสอบ</h1>
        <p className="text-sm text-muted-foreground">ส่งเมื่อ {formatDate(store.createdAt, { dateStyle: "long", timeStyle: "short" })} · เมื่อผู้ดูแลอนุมัติแล้วหน้านี้จะเปลี่ยนเป็น Seller Center</p>
      </div>
    );

  if (store.status === "rejected" || store.status === "suspended")
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div className="flex flex-col items-start gap-2 rounded-lg border border-deal/40 bg-white p-6">
          <XCircle className="size-8 text-deal" />
          <h1 className="text-2xl font-medium">
            {store.status === "rejected" ? `ใบสมัครร้าน “${store.name}” ไม่ได้รับอนุมัติ` : `ร้าน “${store.name}” ถูกระงับชั่วคราว`}
          </h1>
          {store.statusNote && <p className="text-sm">เหตุผล: {store.statusNote}</p>}
          <p className="text-sm text-muted-foreground">
            {store.status === "rejected" ? "แก้ข้อมูลแล้วส่งใบสมัครอีกครั้งได้ด้านล่าง" : "สินค้าของร้านถูกซ่อนจากหน้าร้าน ติดต่อผู้ดูแลเพื่อเปิดร้านอีกครั้ง"}
          </p>
        </div>
        {store.status === "rejected" && <SellerApplyForm store={store} />}
      </div>
    );

  const s = await serverApi<Stats>("/api/seller/stats");
  const kpis = [
    { label: "ยอดขาย (ชำระแล้ว)", value: formatBaht(s.revenueCents) },
    { label: "ขายแล้ว (ชิ้น)", value: s.itemsSold.toLocaleString() },
    { label: "คำสั่งซื้อ", value: s.orders.toLocaleString() },
    { label: "สินค้า", value: s.products.toLocaleString() },
  ];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-medium">ภาพรวมร้าน {store.name}</h1>
        <Button asChild variant="cta"><Link href="/seller/products/new">+ เพิ่มสินค้า</Link></Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((k, i) => (
          <Card key={k.label} className={`rounded-lg border ${i === 0 ? "sm:col-span-2" : ""}`}>
            <span className="text-sm text-muted-foreground">{k.label}</span>
            <span className="text-3xl font-bold tabular-nums">{k.value}</span>
          </Card>
        ))}
      </div>
      {s.toShip > 0 ? (
        <Link href="/seller/orders" className="rounded-lg border border-[#fbd8b4] bg-[#fcf5ee] p-4 text-sm hover:underline">
          <b>มี {s.toShip} คำสั่งซื้อรอจัดส่ง</b> · แจ้งเลขพัสดุได้ที่หน้าคำสั่งซื้อ
        </Link>
      ) : (
        <p className="text-sm text-muted-foreground">ไม่มีคำสั่งซื้อที่รอจัดส่ง</p>
      )}
    </div>
  );
}
