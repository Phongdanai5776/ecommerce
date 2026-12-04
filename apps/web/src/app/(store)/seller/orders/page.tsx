import Link from "next/link";
import { PrepareButton, ShipForm } from "@/components/seller/ship-form";
import { statusLabel } from "@/components/store/order-status";
import { requireApprovedStore, serverApi } from "@/lib/api";
import { fulfillmentLabel, paymentLabel } from "@/lib/payment";
import type { SellerOrder } from "@/lib/types";
import { formatBaht, formatDate } from "@/lib/utils";

function shipNote(p: SellerOrder) {
  const tracked = p.shipments?.find((s) => s.trackingNumber);
  if (tracked) return `${fulfillmentLabel[p.fulfillmentStatus]} · ${tracked.carrier} ${tracked.trackingNumber}`;
  if (p.fulfillmentStatus === "shipped" || p.fulfillmentStatus === "delivered") return `${fulfillmentLabel[p.fulfillmentStatus]} (ไม่มีเลขพัสดุ)`;
  if (p.order.status === "pending") return "รอลูกค้าชำระเงิน";
  if (p.order.status === "cancelled" || p.fulfillmentStatus === "cancelled") return "คำสั่งซื้อถูกยกเลิก";
  return fulfillmentLabel[p.fulfillmentStatus];
}

export default async function SellerOrdersPage() {
  await requireApprovedStore("/seller/orders");
  const parts = await serverApi<SellerOrder[]>("/api/seller/orders");
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-medium">คำสั่งซื้อของร้าน</h1>
      <p className="text-sm text-muted-foreground">แสดงเฉพาะสินค้าของร้านคุณในแต่ละคำสั่งซื้อ กด “เริ่มเตรียมสินค้า” เมื่อเริ่มแพ็ก และแจ้งเลขพัสดุเมื่อส่งแล้ว (ทำได้เมื่อลูกค้าชำระเงินแล้ว)</p>
      {parts.length === 0 && <div className="rounded-lg border bg-white p-8 text-center text-sm text-muted-foreground">ยังไม่มีคำสั่งซื้อ</div>}
      {parts.map((p) => {
        const a = p.order.shippingAddress;
        const canShip = p.order.status !== "pending" && p.order.status !== "cancelled" && p.fulfillmentStatus !== "cancelled";
        const shipment = p.shipments?.[0];
        return (
          <section key={p.id} className="flex flex-col gap-3 rounded-lg border bg-white p-4 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span>
                <b className="font-mono">#{String(p.order.id).padStart(8, "0")}</b> · {formatDate(p.order.createdAt, { dateStyle: "medium", timeStyle: "short" })}
              </span>
              <span className="flex items-center gap-3">
                <span>{paymentLabel(p.order.paymentMethod)}</span>
                <b>{statusLabel[p.order.status]}</b>
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-[1fr_260px]">
              <div className="flex flex-col gap-1">
                {p.items.map((i) => (
                  <Link key={i.id} href={`/dp/${i.slug}`} className="link line-clamp-1">
                    {i.quantity}× {i.title}
                    {i.variantName ? ` (${i.variantName}${i.sku ? ` · ${i.sku}` : ""})` : ""} · {formatBaht(i.priceCents * i.quantity)}
                  </Link>
                ))}
                <span className="mt-1 font-bold">รวมของร้าน {formatBaht(p.subtotalCents)}</span>
                <span className="text-xs text-muted-foreground">
                  จัดส่ง: {p.shippingMethodName ?? "-"} · ค่าส่ง {p.shippingCents ? formatBaht(p.shippingCents) : "ฟรี"}
                  {p.discountCents > 0 && <> · ส่วนลดที่แพลตฟอร์มออกให้ {formatBaht(p.discountCents)}</>}
                  {" · "}VAT ในยอดนี้ {formatBaht(p.taxCents)}
                </span>
              </div>
              <div className="text-xs leading-relaxed">
                <b className="text-sm">{a.fullName}</b> · {a.phone}
                <br />
                {[a.line1, a.line2, a.district, a.province, a.postalCode].filter(Boolean).join(" ")}
              </div>
            </div>
            {p.order.returnRequestedAt && (
              <p className="font-bold text-deal">ลูกค้าขอคืนสินค้า{p.order.returnReason ? `: ${p.order.returnReason}` : ""}</p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
              <span className={shipment ? "font-bold text-success" : "text-muted-foreground"} data-testid="ship-note">{shipNote(p)}</span>
              <span className="flex flex-wrap items-center gap-2">
                {p.order.status === "paid" && p.fulfillmentStatus === "unfulfilled" && <PrepareButton sellerOrderId={p.id} />}
                {canShip && <ShipForm sellerOrderId={p.id} carrier={shipment?.carrier} trackingNumber={shipment?.trackingNumber} />}
              </span>
            </div>
          </section>
        );
      })}
    </div>
  );
}
