"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clientApi } from "@/lib/client-api";

export const CARRIERS = ["Kerry Express", "Flash Express", "ไปรษณีย์ไทย", "J&T Express", "อื่น ๆ"];

/** Paid part, not packed yet: the store marks it as being prepared (the customer sees it). */
export function PrepareButton({ sellerOrderId }: { sellerOrderId: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          try {
            await clientApi(`/api/seller/orders/${sellerOrderId}/prepare`, { method: "POST" });
            toast.success("เปลี่ยนเป็นกำลังเตรียมสินค้าแล้ว");
            router.refresh();
          } catch (err) {
            toast.error((err as Error).message);
          }
        })
      }
    >
      เริ่มเตรียมสินค้า
    </Button>
  );
}

/** Seller enters the carrier and tracking number for its part of an order. */
export function ShipForm({ sellerOrderId, carrier, trackingNumber }: { sellerOrderId: number; carrier?: string | null; trackingNumber?: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      try {
        await clientApi(`/api/seller/orders/${sellerOrderId}/ship`, {
          method: "POST",
          json: { carrier: String(fd.get("carrier")), trackingNumber: String(fd.get("trackingNumber")) },
        });
        toast.success("บันทึกเลขพัสดุแล้ว");
        router.refresh();
      } catch (err) {
        toast.error((err as Error).message);
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
      <select name="carrier" defaultValue={carrier ?? CARRIERS[0]} className="h-8 rounded-md border border-input bg-white px-2 text-sm" aria-label="ขนส่ง">
        {CARRIERS.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <Input name="trackingNumber" required minLength={4} maxLength={60} placeholder="เลขพัสดุ" defaultValue={trackingNumber ?? ""} className="h-8 w-44" />
      <Button type="submit" size="sm" variant="cta" disabled={pending}>
        {trackingNumber ? "แก้เลขพัสดุ" : "แจ้งจัดส่ง"}
      </Button>
    </form>
  );
}
