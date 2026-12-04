"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clientApi } from "@/lib/client-api";
import type { ShippingMethod } from "@/lib/types";
import { formatBaht } from "@/lib/utils";

type Data = { own: ShippingMethod[]; platform: ShippingMethod[]; usingPlatform: boolean };

const fee = (m: ShippingMethod) =>
  `${m.feeCents ? formatBaht(m.feeCents) : "ฟรี"}${m.freeOverCents != null ? ` · ส่งฟรีเมื่อซื้อครบ ${formatBaht(m.freeOverCents)}` : ""} · ${m.minDays}–${m.maxDays} วัน`;

/** Store's own delivery options: add, switch on/off. Baht in the form, satang in the API. */
export function ShippingMethods({ initial }: { initial: Data }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<unknown>, done: string) =>
    start(async () => {
      try {
        await fn();
        toast.success(done);
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });

  const onAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const baht = (k: string) => Math.round(Number(fd.get(k)) * 100);
    const freeOver = String(fd.get("freeOver") ?? "").trim();
    run(async () => {
      await clientApi("/api/seller/shipping-methods", {
        method: "POST",
        json: {
          name: String(fd.get("name")),
          feeCents: baht("fee"),
          freeOverCents: freeOver ? baht("freeOver") : null,
          minDays: Number(fd.get("minDays")),
          maxDays: Number(fd.get("maxDays")),
        },
      });
      form.reset();
    }, "เพิ่มวิธีจัดส่งแล้ว");
  };

  const toggle = (m: ShippingMethod) =>
    run(
      () =>
        clientApi(`/api/seller/shipping-methods/${m.id}`, {
          method: "PATCH",
          json: { name: m.name, feeCents: m.feeCents, freeOverCents: m.freeOverCents, minDays: m.minDays, maxDays: m.maxDays, active: !m.active },
        }),
      m.active ? "ปิดใช้แล้ว" : "เปิดใช้แล้ว",
    );

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-lg border bg-white p-4 text-sm">
        <h2 className="mb-2 text-lg font-bold">วิธีจัดส่งของร้าน</h2>
        {initial.own.length === 0 && <p className="text-muted-foreground">ยังไม่มี ร้านใช้ค่าเริ่มต้นของแพลตฟอร์มอยู่</p>}
        <ul className="flex flex-col divide-y">
          {initial.own.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2" data-testid="own-method">
              <span>
                <b>{m.name}</b> <span className="text-muted-foreground">{fee(m)}</span>
                {!m.active && <span className="ml-2 rounded bg-muted px-1.5 text-xs">ปิดอยู่</span>}
              </span>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => toggle(m)}>
                {m.active ? "ปิดใช้" : "เปิดใช้"}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <form onSubmit={onAdd} className="grid gap-3 rounded-lg border bg-white p-4 text-sm sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] sm:items-end">
        <label className="flex flex-col gap-1">ชื่อ<Input name="name" required maxLength={60} placeholder="เช่น ส่งด่วนในวัน" /></label>
        <label className="flex flex-col gap-1">ค่าส่ง (บาท)<Input name="fee" type="number" min={0} step="0.01" required defaultValue={40} /></label>
        <label className="flex flex-col gap-1">ส่งฟรีเมื่อครบ (บาท)<Input name="freeOver" type="number" min={0} step="0.01" placeholder="ไม่มี" /></label>
        <label className="flex flex-col gap-1">เร็วสุด (วัน)<Input name="minDays" type="number" min={0} max={60} required defaultValue={2} /></label>
        <label className="flex flex-col gap-1">ช้าสุด (วัน)<Input name="maxDays" type="number" min={0} max={60} required defaultValue={4} /></label>
        <Button type="submit" variant="cta" disabled={pending}>เพิ่ม</Button>
      </form>

      <section className="rounded-lg border bg-white p-4 text-sm">
        <h2 className="mb-1 font-bold">ค่าเริ่มต้นของแพลตฟอร์ม {initial.usingPlatform && <span className="text-success">(ใช้อยู่)</span>}</h2>
        <ul className="list-disc pl-5 text-muted-foreground">
          {initial.platform.map((m) => (
            <li key={m.id}><b className="text-foreground">{m.name}</b> {fee(m)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
