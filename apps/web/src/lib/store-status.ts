import type { StoreStatus } from "./types";

export const storeStatusLabel: Record<StoreStatus, string> = {
  pending: "รอตรวจสอบ",
  approved: "เปิดขายแล้ว",
  rejected: "ไม่อนุมัติ",
  suspended: "ถูกระงับ",
};
