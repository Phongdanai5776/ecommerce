import {
  accountTotals,
  audit,
  auditLog,
  balanceOf,
  categories,
  COMMISSION_RATE,
  coupons,
  createRefund,
  db,
  ledgerEntries,
  normalizeCode,
  orderItems,
  orders,
  payments,
  productImages,
  products,
  productVariants,
  recordPayout,
  RefundError,
  refunds,
  restockOrder,
  session,
  SOLD_STATUSES,
  stores,
  user,
} from "@repo/db";
import { and, asc, count, desc, eq, getTableColumns, ilike, inArray, or, sql, sum } from "drizzle-orm";
import { Elysia, t } from "elysia";
import {
  createVariant,
  deleteVariant,
  patchProduct,
  presignBody,
  presignProductImage,
  productBody,
  refreshStorefront,
  registerProductImage,
  removeProductImage,
  stockReport,
  uniqueSlug,
  updateVariant,
  variantBody,
} from "../lib/product-manage";
import { queues } from "../lib/queues";
import { authPlugin } from "../plugins/auth";

/** Long text (descriptions, image keys) is cut so the log stays readable. */
function auditDetail(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object") return {};
  return Object.fromEntries(
    Object.entries(body as Record<string, unknown>).map(([k, v]) => [k, typeof v === "string" && v.length > 120 ? `${v.slice(0, 120)}…` : v]),
  );
}

export const adminRoutes = new Elysia({ prefix: "/api/admin" })
  .use(authPlugin)
  .guard({ admin: true, detail: { tags: ["Admin"] } }, (app) =>
    app
      // Audit log: every successful change made in the back office (GETs and presigned uploads are not logged)
      .onAfterResponse(async (ctx) => {
        const { request, route, params, body, set } = ctx;
        const actor = (ctx as unknown as { user?: { id: string } }).user;
        const code = typeof set.status === "number" ? set.status : 200;
        if (request.method === "GET" || code >= 400 || !actor || route.endsWith("/uploads/presign")) return;
        const response = (ctx as unknown as { responseValue?: unknown }).responseValue;
        const p = (params ?? {}) as Record<string, string>;
        const createdId = response && typeof response === "object" && "id" in response ? (response as { id: unknown }).id : null;
        const targetId = p.id ?? createdId ?? "-";
        const targetType = route.replace("/api/admin/", "").split("/")[0] ?? "admin";
        await audit(db, actor.id, `${request.method} ${route.replace("/api/admin", "")}`, { type: targetType, id: String(targetId) }, {
          ...auditDetail(body),
          ...(p.variantId ? { variantId: p.variantId } : {}),
          ...(p.imageId ? { imageId: p.imageId } : {}),
        }).catch((e) => console.error("[audit]", e));
      })

      /* ---------- Users: search, role, suspend ---------- */
      .get(
        "/users",
        async ({ query }) => {
          const page = query.page ?? 1;
          const limit = 25;
          const q = query.q?.trim();
          const where = q ? or(ilike(user.email, `%${q}%`), ilike(user.name, `%${q}%`)) : undefined;
          const [items, [{ total } = { total: 0 }]] = await Promise.all([
            db
              .select({
                id: user.id,
                name: user.name,
                email: user.email,
                emailVerified: user.emailVerified,
                role: user.role,
                bannedAt: user.bannedAt,
                banReason: user.banReason,
                createdAt: user.createdAt,
                orderCount: sql<number>`(select count(*)::int from ${orders} o where o.user_id = "user"."id")`,
                storeName: sql<string | null>`(select s.name from ${stores} s where s.owner_id = "user"."id" limit 1)`,
              })
              .from(user)
              .where(where)
              .orderBy(desc(user.createdAt))
              .limit(limit)
              .offset((page - 1) * limit),
            db.select({ total: count() }).from(user).where(where),
          ]);
          return { items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
        },
        { query: t.Object({ q: t.Optional(t.String()), page: t.Optional(t.Numeric({ minimum: 1 })) }) },
      )

      .patch(
        "/users/:id/role",
        async ({ params, body, user: me, status }) => {
          if (params.id === me.id) return status(409, { message: "เปลี่ยนสิทธิ์ของตัวเองไม่ได้" });
          // Removing admin rights: an owner of an approved store goes back to seller
          const role =
            body.role === "admin"
              ? "admin"
              : (await db.select({ id: stores.id }).from(stores).where(and(eq(stores.ownerId, params.id), eq(stores.status, "approved"))))
                    .length
                ? "seller"
                : "customer";
          const [row] = await db.update(user).set({ role }).where(eq(user.id, params.id)).returning({ id: user.id, role: user.role });
          return row ?? status(404, { message: "Not found" });
        },
        { params: t.Object({ id: t.String() }), body: t.Object({ role: t.UnionEnum(["admin", "customer"]) }) },
      )

      .post(
        "/users/:id/ban",
        async ({ params, body, user: me, status }) => {
          if (params.id === me.id) return status(409, { message: "ระงับบัญชีของตัวเองไม่ได้" });
          const [target] = await db.select({ role: user.role }).from(user).where(eq(user.id, params.id));
          if (!target) return status(404, { message: "Not found" });
          if (target.role === "admin") return status(409, { message: "ต้องถอนสิทธิ์แอดมินก่อนระงับบัญชี" });
          const row = await db.transaction(async (tx) => {
            const [u] = await tx
              .update(user)
              .set({ bannedAt: new Date(), banReason: body.reason?.trim() || null })
              .where(eq(user.id, params.id))
              .returning({ id: user.id, bannedAt: user.bannedAt });
            // Signs the account out everywhere
            await tx.delete(session).where(eq(session.userId, params.id));
            return u;
          });
          return row;
        },
        { params: t.Object({ id: t.String() }), body: t.Object({ reason: t.Optional(t.String({ maxLength: 300 })) }) },
      )

      .post(
        "/users/:id/unban",
        async ({ params, status }) => {
          const [row] = await db
            .update(user)
            .set({ bannedAt: null, banReason: null })
            .where(eq(user.id, params.id))
            .returning({ id: user.id, bannedAt: user.bannedAt });
          return row ?? status(404, { message: "Not found" });
        },
        { params: t.Object({ id: t.String() }) },
      )

      .get(
        "/audit",
        async ({ query }) => {
          const page = query.page ?? 1;
          const limit = 50;
          const [items, [{ total } = { total: 0 }]] = await Promise.all([
            db
              .select({
                ...getTableColumns(auditLog),
                actorName: user.name,
                actorEmail: user.email,
                // Readable target for user actions (the id alone means nothing to a person)
                targetEmail: sql<string | null>`(select u.email from "user" u where "audit_log"."target_type" = 'users' and u.id = "audit_log"."target_id")`,
              })
              .from(auditLog)
              .leftJoin(user, eq(user.id, auditLog.actorId))
              .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
              .limit(limit)
              .offset((page - 1) * limit),
            db.select({ total: count() }).from(auditLog),
          ]);
          return { items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
        },
        { query: t.Object({ page: t.Optional(t.Numeric({ minimum: 1 })) }) },
      )

      .get("/stats", async () => {
        const [[o], [u], [p], [sold], byStatus, jobCounts] = await Promise.all([
          db
            .select({
              orders: count(),
              revenueCents: sum(sql`case when ${orders.status} in ('paid','shipped','delivered') then ${orders.totalCents} else 0 end`),
            })
            .from(orders),
          db.select({ users: count() }).from(user),
          db.select({ products: count() }).from(products),
          db
            .select({ items: sum(orderItems.quantity) })
            .from(orderItems)
            .innerJoin(orders, eq(orders.id, orderItems.orderId))
            // only products still in the store, so it equals the sum of "ขายแล้ว" in the product list
            .innerJoin(products, eq(products.id, orderItems.productId))
            .where(inArray(orders.status, [...SOLD_STATUSES])),
          db.select({ status: orders.status, count: count() }).from(orders).groupBy(orders.status),
          Promise.all(
            Object.entries(queues).map(async ([name, q]) => ({
              name,
              ...(await q.getJobCounts("waiting", "active", "delayed", "completed", "failed")),
            })),
          ),
        ]);
        return {
          orders: o?.orders ?? 0,
          revenueCents: Number(o?.revenueCents ?? 0),
          users: u?.users ?? 0,
          products: p?.products ?? 0,
          itemsSold: Number(sold?.items ?? 0),
          ordersByStatus: byStatus,
          queues: jobCounts,
        };
      })

      .get("/orders", () =>
        db.query.orders.findMany({
          with: { items: true, sellerOrders: { with: { shipments: true } }, payment: true, refunds: true, user: { columns: { name: true, email: true } } },
          orderBy: desc(orders.createdAt),
          limit: 50,
        }),
      )

      .get(
        "/products",
        async ({ query }) => {
          const page = query.page ?? 1;
          const limit = 25;
          const where = query.q ? ilike(products.title, `%${query.q}%`) : undefined;
          const [items, [{ total } = { total: 0 }]] = await Promise.all([
            db
              .select({ ...getTableColumns(products), storeName: stores.name })
              .from(products)
              .leftJoin(stores, eq(stores.id, products.storeId))
              .where(where)
              .orderBy(desc(products.updatedAt))
              .limit(limit)
              .offset((page - 1) * limit),
            db.select({ total: count() }).from(products).where(where),
          ]);
          return { items, total, page, totalPages: Math.ceil(total / limit) };
        },
        { query: t.Object({ q: t.Optional(t.String()), page: t.Optional(t.Numeric({ minimum: 1 })) }) },
      )

      .get(
        "/products/:id",
        async ({ params, status }) => {
          const product = await db.query.products.findFirst({
            where: eq(products.id, params.id),
            with: { images: { orderBy: asc(productImages.position) }, variants: { orderBy: asc(productVariants.position) } },
          });
          return product ?? status(404, { message: "Not found" });
        },
        { params: t.Object({ id: t.Numeric() }) },
      )

      .post(
        "/products",
        async ({ body, user: me, status }) => {
          const [cat] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, body.categoryId));
          if (!cat) return status(400, { message: "Invalid category" });
          const [created] = await db
            .insert(products)
            .values({ ...body, slug: uniqueSlug(body.title), sellerId: me.id })
            .returning();
          await refreshStorefront();
          return created;
        },
        { body: productBody },
      )

      .patch(
        "/products/:id",
        async ({ params, body, status }) => {
          const updated = await patchProduct(params.id, undefined, body);
          if (!updated) return status(404, { message: "Not found" });
          await refreshStorefront();
          return updated;
        },
        { params: t.Object({ id: t.Numeric() }), body: t.Partial(productBody) },
      )

      .delete(
        "/products/:id",
        async ({ params, status }) => {
          // Hard delete: images, reviews, cart and wishlist rows cascade;
          // order history keeps its own title/price snapshot (product_id → null).
          const [gone] = await db.delete(products).where(eq(products.id, params.id)).returning({ id: products.id });
          if (!gone) return status(404, { message: "Not found" });
          await refreshStorefront();
          return { ok: true };
        },
        { params: t.Object({ id: t.Numeric() }) },
      )


      /* ---------- Variants (colour / size, own SKU, price and stock) ---------- */
      .post(
        "/products/:id/variants",
        async ({ params, body, status }) => {
          
          const res = await createVariant(params.id, body);
          if ("error" in res) return status(400, { message: res.error });
          await refreshStorefront();
          return res.variant;
        },
        { params: t.Object({ id: t.Numeric() }), body: variantBody },
      )
      .patch(
        "/products/:id/variants/:variantId",
        async ({ params, body, status }) => {
          
          const res = await updateVariant(params.id, params.variantId, body);
          if ("error" in res) return status(res.code ?? 400, { message: res.error });
          await refreshStorefront();
          return res.variant;
        },
        { params: t.Object({ id: t.Numeric(), variantId: t.Numeric() }), body: t.Partial(variantBody) },
      )
      .delete(
        "/products/:id/variants/:variantId",
        async ({ params, status }) => {
          
          if (!(await deleteVariant(params.id, params.variantId))) return status(404, { message: "Not found" });
          await refreshStorefront();
          return { ok: true };
        },
        { params: t.Object({ id: t.Numeric(), variantId: t.Numeric() }) },
      )
      .get(
        "/products/:id/stock",
        async ({ params, status }) => {
          
          return stockReport(params.id);
        },
        { params: t.Object({ id: t.Numeric() }) },
      )

      /* ---------- Image uploads: browser → R2 (presigned) → worker ---------- */
      .post(
        "/uploads/presign",
        ({ body, status }) => {
          const res = presignProductImage(body);
          return "error" in res ? status(400, { message: res.error }) : res;
        },
        { body: presignBody },
      )

      .post(
        "/products/:id/images",
        async ({ params, body, status }) => {
          const image = await registerProductImage(params.id, body.key);
          return image ?? status(400, { message: "Invalid key" });
        },
        { params: t.Object({ id: t.Numeric() }), body: t.Object({ key: t.String() }) },
      )

      .delete(
        "/products/:id/images/:imageId",
        async ({ params }) => {
          await removeProductImage(params.id, params.imageId);
          return { ok: true };
        },
        { params: t.Object({ id: t.Numeric(), imageId: t.Numeric() }) },
      )

      /* ---------- Coupons ---------- */
      .get("/coupons", () => db.select().from(coupons).orderBy(desc(coupons.createdAt)))

      .post(
        "/coupons",
        async ({ body, status }) => {
          if (body.type === "percent" && body.value > 100) return status(400, { message: "ส่วนลดเปอร์เซ็นต์ต้องไม่เกิน 100" });
          if (body.endsAt && body.startsAt && new Date(body.endsAt) <= new Date(body.startsAt))
            return status(400, { message: "วันสิ้นสุดต้องอยู่หลังวันเริ่ม" });
          try {
            const [row] = await db
              .insert(coupons)
              .values({
                ...body,
                code: normalizeCode(body.code),
                startsAt: body.startsAt ? new Date(body.startsAt) : null,
                endsAt: body.endsAt ? new Date(body.endsAt) : null,
              })
              .returning();
            return row;
          } catch (e) {
            const code = (e as { code?: string; cause?: { code?: string } }).code ?? (e as { cause?: { code?: string } }).cause?.code;
            if (code === "23505") return status(409, { message: "มีโค้ดนี้อยู่แล้ว" });
            throw e;
          }
        },
        {
          body: t.Object({
            code: t.String({ minLength: 3, maxLength: 30, pattern: "^[A-Za-z0-9_-]+$" }),
            description: t.String({ maxLength: 200 }),
            type: t.UnionEnum(["percent", "fixed"]),
            value: t.Integer({ minimum: 1 }),
            minSubtotalCents: t.Integer({ minimum: 0 }),
            maxDiscountCents: t.Optional(t.Nullable(t.Integer({ minimum: 1 }))),
            startsAt: t.Optional(t.Nullable(t.String({ format: "date-time" }))),
            endsAt: t.Optional(t.Nullable(t.String({ format: "date-time" }))),
            usageLimit: t.Optional(t.Nullable(t.Integer({ minimum: 1 }))),
            perUserLimit: t.Integer({ minimum: 1, maximum: 100 }),
          }),
        },
      )

      .patch(
        "/coupons/:id",
        async ({ params, body, status }) => {
          const [row] = await db.update(coupons).set({ active: body.active }).where(eq(coupons.id, params.id)).returning();
          return row ?? status(404, { message: "Not found" });
        },
        { params: t.Object({ id: t.Numeric() }), body: t.Object({ active: t.Boolean() }) },
      )

      /* ---------- Seller stores: approve / reject / suspend ---------- */
      .get("/stores", () =>
        db
          .select({
            ...getTableColumns(stores),
            ownerName: user.name,
            ownerEmail: user.email,
            productCount: sql<number>`(select count(*)::int from ${products} p where p.store_id = ${stores.id})`,
          })
          .from(stores)
          .innerJoin(user, eq(user.id, stores.ownerId))
          .orderBy(sql`case ${stores.status} when 'pending' then 0 else 1 end`, desc(stores.createdAt)),
      )

      .post(
        "/stores/:id/status",
        async ({ params, body, status }) => {
          const updated = await db.transaction(async (tx) => {
            const [row] = await tx
              .update(stores)
              .set({
                status: body.status,
                statusNote: body.status === "approved" ? null : body.note?.trim() || null,
                ...(body.status === "approved" ? { approvedAt: sql`coalesce(${stores.approvedAt}, now())` } : {}),
              })
              .where(eq(stores.id, params.id))
              .returning();
            if (!row) return null;
            // An approved store's owner becomes a seller (admins keep their role)
            if (body.status === "approved")
              await tx.update(user).set({ role: "seller" }).where(sql`${user.id} = ${row.ownerId} and ${user.role} = 'customer'`);
            return row;
          });
          if (!updated) return status(404, { message: "Not found" });
          await refreshStorefront();
          return updated;
        },
        {
          params: t.Object({ id: t.Numeric() }),
          body: t.Object({
            status: t.UnionEnum(["approved", "rejected", "suspended"]),
            note: t.Optional(t.String({ maxLength: 500 })),
          }),
        },
      )

      /* ---------- Returns: approve (refund, optional restock) or reject ---------- */
      .post(
        "/orders/:id/return",
        async ({ params, body, user: me, status }) => {
          try {
            const result = await db.transaction(async (tx) => {
              const [order] = await tx
                .update(orders)
                .set({
                  returnStatus: body.action === "approve" ? "approved" : "rejected",
                  returnNote: body.note?.trim() || null,
                  returnResolvedAt: new Date(),
                })
                .where(and(eq(orders.id, params.id), eq(orders.returnStatus, "requested")))
                .returning();
              if (!order) return null;
              if (body.action === "reject") return { order, refund: null, restocked: 0 };
              const refund = await createRefund(tx, {
                orderId: order.id,
                amountCents: body.amountCents,
                kind: "return",
                reason: order.returnReason ?? "รับคืนสินค้า",
                createdBy: me.id,
              });
              const restocked = body.restock ? await restockOrder(tx, order.id) : 0;
              return { order, refund, restocked };
            });
            if (!result) return status(409, { message: "ไม่มีคำขอคืนสินค้าที่รอดำเนินการ" });
            const { order, refund } = result;
            if (refund) {
              await queues.orders.add("process-refund", { orderId: order.id, refundId: refund.id }, { delay: 2_000 });
            } else {
              const [c] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, order.userId));
              if (c)
                await queues.emails.add("return-rejected", { type: "return-rejected", to: c.email, name: c.name, orderId: order.id, note: order.returnNote });
            }
            return result;
          } catch (e) {
            if (e instanceof RefundError) return status(409, { message: e.message });
            throw e;
          }
        },
        {
          params: t.Object({ id: t.Numeric() }),
          body: t.Object({
            action: t.UnionEnum(["approve", "reject"]),
            /** satang; omitted = everything not yet refunded */
            amountCents: t.Optional(t.Integer({ minimum: 1 })),
            note: t.Optional(t.String({ maxLength: 500 })),
            restock: t.Optional(t.Boolean()),
          }),
        },
      )

      /* ---------- Finance: payments, refunds, platform revenue, store balances ---------- */
      .get("/finance", async () => {
        const [[paid], [refunded], platform, platformBalance, storeBalances, recentPayments, recentRefunds] = await Promise.all([
          db
            .select({ count: count(), total: sum(payments.amountCents) })
            .from(payments)
            .where(eq(payments.status, "succeeded")),
          db
            .select({
              count: count(),
              total: sql<number>`coalesce(sum(${refunds.amountCents}) filter (where ${refunds.status} = 'succeeded'), 0)::int`,
              pending: sql<number>`coalesce(sum(${refunds.amountCents}) filter (where ${refunds.status} = 'pending'), 0)::int`,
            })
            .from(refunds),
          accountTotals(db, null),
          balanceOf(db, null),
          db
            .select({
              id: stores.id,
              name: stores.name,
              slug: stores.slug,
              status: stores.status,
              balance: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int`,
              sales: sql<number>`coalesce(sum(${ledgerEntries.amountCents}) filter (where ${ledgerEntries.account} = 'sale'), 0)::int`,
              paidOut: sql<number>`coalesce(-sum(${ledgerEntries.amountCents}) filter (where ${ledgerEntries.account} = 'payout'), 0)::int`,
            })
            .from(stores)
            .leftJoin(ledgerEntries, eq(ledgerEntries.storeId, stores.id))
            .groupBy(stores.id)
            .orderBy(desc(sql`coalesce(sum(${ledgerEntries.amountCents}), 0)`), asc(stores.name)),
          db
            .select({ ...getTableColumns(payments), customer: user.name })
            .from(payments)
            .innerJoin(orders, eq(orders.id, payments.orderId))
            .innerJoin(user, eq(user.id, orders.userId))
            .orderBy(desc(payments.createdAt))
            .limit(15),
          db
            .select({ ...getTableColumns(refunds), customer: user.name })
            .from(refunds)
            .innerJoin(orders, eq(orders.id, refunds.orderId))
            .innerJoin(user, eq(user.id, orders.userId))
            .orderBy(desc(refunds.createdAt))
            .limit(15),
        ]);
        return {
          commissionRate: COMMISSION_RATE,
          paid: { count: paid?.count ?? 0, totalCents: Number(paid?.total ?? 0) },
          refunded: { count: refunded?.count ?? 0, totalCents: refunded?.total ?? 0, pendingCents: refunded?.pending ?? 0 },
          platform: { ...platform, balance: platformBalance },
          storeBalances,
          owedToStoresCents: storeBalances.reduce((n, s) => n + Math.max(0, s.balance), 0),
          recentPayments,
          recentRefunds,
        };
      })

      .post(
        "/stores/:id/payouts",
        async ({ params, body, user: me, status }) => {
          try {
            return await db.transaction((tx) => recordPayout(tx, params.id, body.amountCents, body.memo ?? null, me.id));
          } catch (e) {
            if (e instanceof RefundError) return status(409, { message: e.message });
            throw e;
          }
        },
        {
          params: t.Object({ id: t.Numeric() }),
          body: t.Object({ amountCents: t.Integer({ minimum: 1 }), memo: t.Optional(t.String({ maxLength: 200 })) }),
        },
      )

      .post(
        "/orders/:id/advance",
        async ({ params, status }) => {
          const [order] = await db.select().from(orders).where(eq(orders.id, params.id));
          if (!order) return status(404, { message: "Not found" });
          const next = { pending: "process-payment", paid: "ship", shipped: "deliver" } as const;
          const job = next[order.status as keyof typeof next];
          if (!job) return status(409, { message: `Order is ${order.status}` });
          await queues.orders.add(job, { orderId: order.id });
          return { queued: job };
        },
        { params: t.Object({ id: t.Numeric() }) },
      ),
  );
