import Link from "next/link";
import { StoreActions } from "@/components/admin/store-actions";
import { Badge } from "@/components/ui/badge";
import { serverApi } from "@/lib/api";
import { storeStatusLabel } from "@/lib/store-status";
import type { AdminStore } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export default async function AdminStoresPage() {
  const stores = await serverApi<AdminStore[]>("/api/admin/stores");
  const waiting = stores.filter((s) => s.status === "pending").length;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-medium">ร้านค้าผู้ขาย ({stores.length})</h1>
      <p className="text-sm text-muted-foreground">
        {waiting ? `มี ${waiting} ใบสมัครรออนุมัติ` : "ไม่มีใบสมัครรออนุมัติ"} · ร้านที่ถูกระงับ สินค้าจะถูกซ่อนจากหน้าร้านทันที
      </p>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr><th className="p-3">ร้าน</th><th className="pr-3">เจ้าของ</th><th className="pr-3">สมัครเมื่อ</th><th className="pr-3">สินค้า</th><th className="pr-3">สถานะ</th><th /></tr>
          </thead>
          <tbody>
            {stores.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">ยังไม่มีผู้สมัครเป็นผู้ขาย</td></tr>
            )}
            {stores.map((s) => (
              <tr key={s.id} className="border-t align-top">
                <td className="max-w-xs p-3">
                  {s.status === "approved" ? <Link href={`/store/${s.slug}`} className="link font-bold">{s.name}</Link> : <b>{s.name}</b>}
                  {s.description && <p className="line-clamp-2 text-xs text-muted-foreground">{s.description}</p>}
                </td>
                <td className="py-3 pr-3">
                  {s.ownerName}
                  <br />
                  <span className="text-xs text-muted-foreground">{s.ownerEmail} · {s.phone}</span>
                </td>
                <td className="py-3 pr-3 whitespace-nowrap">{formatDate(s.createdAt, { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="py-3 pr-3">{s.productCount}</td>
                <td className="py-3 pr-3">
                  <Badge variant={s.status === "approved" ? "success" : s.status === "pending" ? "outline" : "muted"}>{storeStatusLabel[s.status]}</Badge>
                  {s.statusNote && <p className="mt-1 max-w-48 text-xs text-muted-foreground">{s.statusNote}</p>}
                </td>
                <td className="py-3 pr-3"><StoreActions storeId={s.id} status={s.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
