import { ShippingMethods } from "@/components/seller/shipping-methods";
import { requireApprovedStore, serverApi } from "@/lib/api";
import type { ShippingMethod } from "@/lib/types";

export default async function SellerShippingPage() {
  await requireApprovedStore("/seller/shipping");
  const data = await serverApi<{ own: ShippingMethod[]; platform: ShippingMethod[]; usingPlatform: boolean }>("/api/seller/shipping-methods");
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-medium">วิธีจัดส่งของร้าน</h1>
      <p className="text-sm text-muted-foreground">
        ลูกค้าเลือกวิธีจัดส่งแยกตามร้านตอนชำระเงิน ค่าส่งเป็นรายได้ของร้าน (ไม่หักค่าธรรมเนียม) ถ้าร้านยังไม่มีวิธีที่เปิดใช้ ระบบจะใช้ค่าเริ่มต้นของแพลตฟอร์ม
      </p>
      <ShippingMethods initial={data} />
    </div>
  );
}
