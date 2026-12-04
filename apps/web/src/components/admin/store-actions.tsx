"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { clientApi } from "@/lib/client-api";
import type { StoreStatus } from "@/lib/types";

type Action = "approved" | "rejected" | "suspended";

const done: Record<Action, string> = { approved: "อนุมัติร้านแล้ว", rejected: "ปฏิเสธใบสมัครแล้ว", suspended: "ระงับร้านแล้ว" };

/** Approve / reject a pending store, suspend an approved one, or re-approve a suspended one. */
export function StoreActions({ storeId, status }: { storeId: number; status: StoreStatus }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const act = (next: Action) => {
    let note: string | undefined;
    if (next !== "approved") {
      const answer = prompt(next === "rejected" ? "เหตุผลที่ไม่อนุมัติ (ผู้สมัครจะเห็น)" : "เหตุผลที่ระงับร้าน (ผู้ขายจะเห็น)");
      if (answer === null) return;
      note = answer;
    }
    start(async () => {
      try {
        await clientApi(`/api/admin/stores/${storeId}/status`, { method: "POST", json: { status: next, note } });
        toast.success(done[next]);
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  };

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {status !== "approved" && (
        <Button size="sm" variant="cta" disabled={pending} onClick={() => act("approved")}>
          {status === "suspended" ? "เปิดร้านอีกครั้ง" : "อนุมัติ"}
        </Button>
      )}
      {status === "pending" && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => act("rejected")}>
          ไม่อนุมัติ
        </Button>
      )}
      {status === "approved" && (
        <Button size="sm" variant="outline" disabled={pending} className="border-deal text-deal hover:bg-deal/10 hover:text-deal" onClick={() => act("suspended")}>
          ระงับร้าน
        </Button>
      )}
    </div>
  );
}
