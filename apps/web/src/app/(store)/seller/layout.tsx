import type { Metadata } from "next";
import Link from "next/link";
import { getMyStore, requireSession } from "@/lib/api";

export const metadata: Metadata = { title: "Seller Center" };

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  await requireSession("/seller");
  const store = await getMyStore();
  const open = store?.status === "approved";
  return (
    <div className="mx-auto flex max-w-[1500px] gap-5 p-5">
      {open && (
        <aside className="hidden w-48 shrink-0 flex-col gap-1 text-sm md:flex">
          <h2 className="mb-2 text-xs font-bold tracking-wider text-muted-foreground uppercase">Seller Center</h2>
          <span className="mb-2 line-clamp-2 px-3 font-bold">{store.name}</span>
          <Link href="/seller" className="rounded-md px-3 py-2 hover:bg-white">ภาพรวม</Link>
          <Link href="/seller/products" className="rounded-md px-3 py-2 hover:bg-white">สินค้าของร้าน</Link>
          <Link href="/seller/products/new" className="rounded-md px-3 py-2 hover:bg-white">+ เพิ่มสินค้า</Link>
          <Link href="/seller/orders" className="rounded-md px-3 py-2 hover:bg-white">คำสั่งซื้อ</Link>
          <Link href="/seller/shipping" className="rounded-md px-3 py-2 hover:bg-white">การจัดส่ง</Link>
          <Link href="/seller/finance" className="rounded-md px-3 py-2 hover:bg-white">การเงิน</Link>
          <Link href={`/store/${store.slug}`} className="rounded-md px-3 py-2 hover:bg-white">ดูหน้าร้าน ↗</Link>
        </aside>
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
