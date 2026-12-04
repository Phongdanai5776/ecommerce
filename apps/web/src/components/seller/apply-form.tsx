"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { clientApi } from "@/lib/client-api";
import type { Store } from "@/lib/types";

/** Apply to open a store (or send a rejected application again). An admin approves it. */
export function SellerApplyForm({ store }: { store?: Store | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      try {
        await clientApi("/api/seller/apply", {
          method: "POST",
          json: { name: String(fd.get("name")), description: String(fd.get("description") ?? ""), phone: String(fd.get("phone")) },
        });
        toast.success("ส่งใบสมัครแล้ว รอผู้ดูแลตรวจสอบ");
        router.refresh();
      } catch (err) {
        toast.error((err as Error).message);
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-lg border bg-white p-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">ชื่อร้าน</Label>
        <Input id="name" name="name" required minLength={2} maxLength={80} defaultValue={store?.name} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="phone">เบอร์ติดต่อ</Label>
        <Input id="phone" name="phone" required minLength={6} maxLength={20} inputMode="tel" defaultValue={store?.phone} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">แนะนำร้าน (ไม่บังคับ)</Label>
        <Textarea id="description" name="description" rows={4} maxLength={1000} defaultValue={store?.description} />
      </div>
      <Button type="submit" variant="cta" disabled={pending} className="w-fit">
        {store ? "ส่งใบสมัครอีกครั้ง" : "ส่งใบสมัคร"}
      </Button>
    </form>
  );
}
