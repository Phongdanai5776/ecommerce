"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { clientApi } from "@/lib/client-api";
import type { ManageScope } from "@/lib/types";

/** Permanently deletes a product after a confirm dialog, then goes back to the product list. */
export function DeleteProductButton({ productId, title, scope = "admin" }: { productId: number; title: string; scope?: ManageScope }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      disabled={pending}
      className="w-fit border-deal text-deal hover:bg-deal/10 hover:text-deal"
      onClick={() => {
        if (!confirm(`ลบ "${title}" ถาวร? ลบแล้วกู้คืนไม่ได้`)) return;
        start(async () => {
          try {
            await clientApi(`/api/${scope}/products/${productId}`, { method: "DELETE" });
            toast.success("ลบสินค้าแล้ว");
            router.push(`/${scope}/products`);
            router.refresh();
          } catch (e) {
            toast.error((e as Error).message);
          }
        });
      }}
    >
      {pending ? "กำลังลบ…" : "ลบสินค้า"}
    </Button>
  );
}
