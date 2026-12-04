import { completeRefund, confirmPayment, db, deliverOrder, orders, shipOrder, user } from "@repo/db";
import type { OrderJob, OrderJobName } from "@repo/shared";
import type { Job } from "bullmq";
import { eq } from "drizzle-orm";
import { queues } from "../queues";

/** Simulated fulfilment timings so the order timeline is visible in the UI */
const SHIP_DELAY_MS = 30_000;
const DELIVER_DELAY_MS = 60_000;

async function customerOf(orderId: number) {
  const [row] = await db
    .select({ email: user.email, name: user.name })
    .from(orders)
    .innerJoin(user, eq(user.id, orders.userId))
    .where(eq(orders.id, orderId));
  return row;
}

export async function processOrder(job: Job<OrderJob, unknown, OrderJobName>) {
  const { orderId } = job.data;

  switch (job.name) {
    case "process-payment": {
      // Mock payment gateway — replace with Stripe/Omise/2C2P capture here. It charges pending
      // and expired payments alike; confirmPayment applies the late-payment policy to the latter.
      const out = await db.transaction((tx) => confirmPayment(tx, orderId));
      const c = await customerOf(orderId);
      if (out.result === "late_refunded") {
        await queues.orders.add("process-refund", { orderId, refundId: out.refundId });
        return out;
      }
      if (out.result === "skipped") return out;
      if (c) await queues.emails.add("order-paid", { type: "order-paid", to: c.email, name: c.name, orderId });
      await queues.orders.add("ship", { orderId }, { delay: SHIP_DELAY_MS });
      return out;
    }

    case "ship": {
      const shipped = await db.transaction((tx) => shipOrder(tx, orderId));
      if (!shipped) return { skipped: true };
      const c = await customerOf(orderId);
      if (c) await queues.emails.add("order-shipped", { type: "order-shipped", to: c.email, name: c.name, orderId });
      await queues.orders.add("deliver", { orderId }, { delay: DELIVER_DELAY_MS });
      return { status: "shipped" };
    }

    case "process-refund": {
      // Mock gateway refund — replace with the provider's refund API here.
      if (!job.data.refundId) return { skipped: true };
      const refund = await db.transaction((tx) => completeRefund(tx, job.data.refundId!));
      if (!refund) return { skipped: true };
      const c = await customerOf(orderId);
      if (c)
        await queues.emails.add("refund-issued", {
          type: "refund-issued",
          to: c.email,
          name: c.name,
          orderId,
          amountCents: refund.amountCents,
          kind: refund.kind,
        });
      return { refunded: refund.amountCents };
    }

    case "deliver": {
      const done = await db.transaction((tx) => deliverOrder(tx, orderId));
      return done ? { status: "delivered" } : { skipped: true };
    }
  }
}
