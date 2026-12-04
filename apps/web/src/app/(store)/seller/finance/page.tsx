import { requireApprovedStore, serverApi } from "@/lib/api";
import { ledgerLabel } from "@/lib/payment";
import type { SellerFinance } from "@/lib/types";
import { formatBaht, formatDate } from "@/lib/utils";

export default async function SellerFinancePage() {
  await requireApprovedStore("/seller/finance");
  const f = await serverApi<SellerFinance>("/api/seller/finance");
  const cards = [
    { label: "ยอดขายสินค้า", value: f.totals.sale },
    { label: `ค่าธรรมเนียม ${f.commissionRate * 100}%`, value: f.totals.commission },
    { label: "คืนเงินลูกค้า", value: f.totals.refund },
    { label: "โอนให้ร้านแล้ว", value: f.totals.payout },
  ];
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-medium">การเงินของร้าน</h1>
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border bg-white p-5">
        <div>
          <p className="text-sm text-muted-foreground">ยอดคงเหลือที่รอโอน</p>
          <p className="text-4xl font-bold tabular-nums">{formatBaht(f.balance)}</p>
        </div>
        <p className="max-w-md text-xs text-muted-foreground">
          ยอดขายจะเข้าบัญชีเมื่อลูกค้าชำระเงิน หักค่าธรรมเนียมแพลตฟอร์ม {f.commissionRate * 100}% ถ้ามีการคืนเงิน ระบบจะหักตามสัดส่วนสินค้าของร้าน
          brand2.store โอนยอดคงเหลือให้ร้านเป็นรอบ
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border bg-white p-4">
            <p className="text-sm text-muted-foreground">{c.label}</p>
            <p className={`text-xl font-bold tabular-nums ${c.value < 0 ? "text-deal" : ""}`}>{formatBaht(c.value)}</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <h2 className="p-4 pb-2 font-bold">รายการเคลื่อนไหว</h2>
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr><th className="p-3">วันที่</th><th className="pr-3">รายการ</th><th className="pr-3">คำสั่งซื้อ</th><th className="pr-3 text-right">จำนวน</th></tr>
          </thead>
          <tbody>
            {f.entries.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">ยังไม่มีรายการ</td></tr>
            )}
            {f.entries.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="whitespace-nowrap p-3 text-xs">{formatDate(e.createdAt, { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="pr-3">
                  {ledgerLabel[e.account]}
                  {e.account === "payout" && e.memo && <span className="text-muted-foreground"> · {e.memo}</span>}
                </td>
                <td className="pr-3 font-mono">{e.orderId ? `#${e.orderId}` : "—"}</td>
                <td className={`pr-3 text-right font-bold tabular-nums ${e.amountCents < 0 ? "text-deal" : "text-success"}`}>
                  {e.amountCents > 0 ? "+" : ""}
                  {formatBaht(e.amountCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
