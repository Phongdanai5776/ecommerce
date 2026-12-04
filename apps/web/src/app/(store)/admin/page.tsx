import type { Metadata } from "next";
import { AutoRefresh } from "@/components/store/auto-refresh";
import { statusLabel } from "@/components/store/order-status";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { serverApi } from "@/lib/api";
import type { OrderStatus } from "@/lib/types";
import { formatBaht } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin" };

type Stats = {
  orders: number;
  revenueCents: number;
  users: number;
  products: number;
  itemsSold: number;
  ordersByStatus: { status: OrderStatus; count: number }[];
  queues: { name: string; waiting: number; active: number; delayed: number; completed: number; failed: number }[];
};

export default async function AdminDashboard() {
  const s = await serverApi<Stats>("/api/admin/stats");
  const kpis = [
    { label: "ยอดขาย (ชำระแล้ว)", value: formatBaht(s.revenueCents) },
    { label: "ขายแล้ว (ชิ้น)", value: s.itemsSold.toLocaleString() },
    { label: "คำสั่งซื้อ", value: s.orders.toLocaleString() },
    { label: "ลูกค้า", value: s.users.toLocaleString() },
    { label: "สินค้า", value: s.products.toLocaleString() },
  ];

  return (
    <div className="flex flex-col gap-5">
      <AutoRefresh intervalMs={5000} />
      <h1 className="text-3xl font-medium">ภาพรวมร้านค้า</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {kpis.map((k, i) => (
          <Card key={k.label} className={`rounded-lg border ${i === 0 ? "sm:col-span-2" : ""}`}>
            <span className="text-sm text-muted-foreground">{k.label}</span>
            <span className="text-3xl font-bold tabular-nums">{k.value}</span>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="rounded-lg border">
          <CardHeader><CardTitle className="text-lg">สถานะคำสั่งซื้อ</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {s.ordersByStatus.length === 0 && <p className="text-muted-foreground">ยังไม่มีคำสั่งซื้อ</p>}
            {s.ordersByStatus.map((o) => (
              <div key={o.status} className="flex justify-between border-b pb-1">
                <span>{statusLabel[o.status]}</span>
                <b className="tabular-nums">{o.count}</b>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-lg border">
          <CardHeader>
            <CardTitle className="text-lg">BullMQ Queues</CardTitle>
            <span className="text-xs text-muted-foreground">อัปเดตทุก 5 วินาที</span>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm tabular-nums">
              <thead className="text-left text-xs text-muted-foreground">
                <tr><th className="py-1">คิว</th><th>รอ</th><th>ทำงาน</th><th>หน่วงเวลา</th><th>สำเร็จ</th><th>ล้มเหลว</th></tr>
              </thead>
              <tbody>
                {s.queues.map((q) => (
                  <tr key={q.name} className="border-t">
                    <td className="py-1.5 font-bold">{q.name}</td>
                    <td>{q.waiting}</td>
                    <td>{q.active}</td>
                    <td>{q.delayed}</td>
                    <td className="text-success">{q.completed}</td>
                    <td className={q.failed ? "font-bold text-deal" : ""}>{q.failed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
