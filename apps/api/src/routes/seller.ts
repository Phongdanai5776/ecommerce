import {
  accountTotals,
  balanceOf,
  categories,
  COMMISSION_RATE,
  db,
  ledgerEntries,
  orderItems,
  orders,
  productImages,
  products,
  productVariants,
  sellerOrders,
  preparePart,
  shipPart,
  shippingMethods,
  SOLD_STATUSES,
  stores,
} from "@repo/db";
import { and, asc, count, desc, eq, ilike, inArray, isNull, sql, sum } from "drizzle-orm";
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
  slugify,
  stockReport,
  updateVariant,
  variantBody,
  uniqueSlug,
} from "../lib/product-manage";
import { queues } from "../lib/queues";
import { authPlugin } from "../plugins/auth";
import { productCard } from "./catalog";

const applyBody = t.Object({
  name: t.String({ minLength: 2, maxLength: 80 }),
  description: t.String({ maxLength: 1000 }),
  phone: t.String({ minLength: 6, maxLength: 20 }),
});

const methodBody = t.Object({
  name: t.String({ minLength: 1, maxLength: 60 }),
  feeCents: t.Integer({ minimum: 0, maximum: 1_000_000 }),
  freeOverCents: t.Optional(t.Nullable(t.Integer({ minimum: 0, maximum: 100_000_000 }))),
  minDays: t.Integer({ minimum: 0, maximum: 60 }),
  maxDays: t.Integer({ minimum: 0, maximum: 60 }),
});

function methodValues(b: { name: string; feeCents: number; freeOverCents?: number | null; minDays: number; maxDays: number }) {
  return {
    name: b.name.trim(),
    feeCents: b.feeCents,
    freeOverCents: b.freeOverCents ?? null,
    minDays: Math.min(b.minDays, b.maxDays),
    maxDays: Math.max(b.minDays, b.maxDays),
  };
}

const partWithShipments = (id: number) => db.query.sellerOrders.findFirst({ where: eq(sellerOrders.id, id), with: { items: true, shipments: true } });

export const sellerRoutes = new Elysia({ prefix: "/api" })
  .use(authPlugin)

  /* ---------------- Public store page ---------------- */
  .get(
    "/stores/:slug",
    async ({ params, status }) => {
      const [store] = await db
        .select({ id: stores.id, name: stores.name, slug: stores.slug, description: stores.description, approvedAt: stores.approvedAt })
        .from(stores)
        .where(and(eq(stores.slug, params.slug), eq(stores.status, "approved")));
      if (!store) return status(404, { message: "Store not found" });
      const items = await db
        .select(productCard)
        .from(products)
        .where(and(eq(products.storeId, store.id), eq(products.status, "active")))
        .orderBy(desc(products.soldCount), desc(products.id))
        .limit(60);
      return { store, items };
    },
    { params: t.Object({ slug: t.String() }), detail: { tags: ["Stores"] } },
  )

  /* ---------------- Applying to sell ---------------- */
  .guard({ auth: true, detail: { tags: ["Seller"] } }, (app) =>
    app
      .get("/seller/store", async ({ user }) => {
        const [store] = await db.select().from(stores).where(eq(stores.ownerId, user.id));
        return { store: store ?? null };
      })
      .post(
        "/seller/apply",
        async ({ user, body, status }) => {
          const [existing] = await db.select().from(stores).where(eq(stores.ownerId, user.id));
          const values = { name: body.name.trim(), description: body.description.trim(), phone: body.phone.trim() };
          if (existing) {
            // Only a rejected application can be sent again
            if (existing.status !== "rejected") return status(409, { message: "คุณมีร้านค้าอยู่แล้ว" });
            const [row] = await db
              .update(stores)
              .set({ ...values, status: "pending", statusNote: null })
              .where(eq(stores.id, existing.id))
              .returning();
            return row;
          }
          const [row] = await db
            .insert(stores)
            .values({ ...values, ownerId: user.id, slug: uniqueSlug(slugify(values.name) || "store") })
            .returning();
          return row;
        },
        { body: applyBody },
      ),
  )

  /* ---------------- Seller Center (approved stores only) ---------------- */
  .guard({ seller: true, detail: { tags: ["Seller"] } }, (app) =>
    app
      .get("/seller/stats", async ({ store }) => {
        const mine = eq(sellerOrders.storeId, store.id);
        const [[p], [sales], [toShip]] = await Promise.all([
          db.select({ products: count() }).from(products).where(eq(products.storeId, store.id)),
          db
            .select({ orders: count(), revenueCents: sum(sellerOrders.subtotalCents) })
            .from(sellerOrders)
            .innerJoin(orders, eq(orders.id, sellerOrders.orderId))
            .where(and(mine, inArray(orders.status, [...SOLD_STATUSES]))),
          db
            .select({ count: count() })
            .from(sellerOrders)
            .innerJoin(orders, eq(orders.id, sellerOrders.orderId))
            .where(and(mine, eq(orders.status, "paid"), inArray(sellerOrders.fulfillmentStatus, ["unfulfilled", "preparing"]))),
        ]);
        const [sold] = await db
          .select({ items: sum(orderItems.quantity) })
          .from(orderItems)
          .innerJoin(sellerOrders, eq(sellerOrders.id, orderItems.sellerOrderId))
          .innerJoin(orders, eq(orders.id, sellerOrders.orderId))
          .where(and(mine, inArray(orders.status, [...SOLD_STATUSES])));
        return {
          products: p?.products ?? 0,
          orders: sales?.orders ?? 0,
          revenueCents: Number(sales?.revenueCents ?? 0),
          itemsSold: Number(sold?.items ?? 0),
          toShip: toShip?.count ?? 0,
        };
      })

      .get(
        "/seller/products",
        async ({ store, query }) => {
          const page = query.page ?? 1;
          const limit = 25;
          const where = and(eq(products.storeId, store.id), query.q ? ilike(products.title, `%${query.q}%`) : undefined);
          const [items, [{ total } = { total: 0 }]] = await Promise.all([
            db.select().from(products).where(where).orderBy(desc(products.updatedAt)).limit(limit).offset((page - 1) * limit),
            db.select({ total: count() }).from(products).where(where),
          ]);
          return { items, total, page, totalPages: Math.ceil(total / limit) };
        },
        { query: t.Object({ q: t.Optional(t.String()), page: t.Optional(t.Numeric({ minimum: 1 })) }) },
      )

      .get(
        "/seller/products/:id",
        async ({ store, params, status }) => {
          const product = await db.query.products.findFirst({
            where: and(eq(products.id, params.id), eq(products.storeId, store.id)),
            with: { images: { orderBy: asc(productImages.position) }, variants: { orderBy: asc(productVariants.position) } },
          });
          return product ?? status(404, { message: "Not found" });
        },
        { params: t.Object({ id: t.Numeric() }) },
      )

      .post(
        "/seller/products",
        async ({ store, user, body, status }) => {
          const [cat] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, body.categoryId));
          if (!cat) return status(400, { message: "Invalid category" });
          const [created] = await db
            .insert(products)
            .values({ ...body, slug: uniqueSlug(body.title), sellerId: user.id, storeId: store.id })
            .returning();
          await refreshStorefront();
          return created;
        },
        { body: productBody },
      )

      .patch(
        "/seller/products/:id",
        async ({ store, params, body, status }) => {
          const updated = await patchProduct(params.id, eq(products.storeId, store.id), body);
          if (!updated) return status(404, { message: "Not found" });
          await refreshStorefront();
          return updated;
        },
        { params: t.Object({ id: t.Numeric() }), body: t.Partial(productBody) },
      )

      .delete(
        "/seller/products/:id",
        async ({ store, params, status }) => {
          const [gone] = await db
            .delete(products)
            .where(and(eq(products.id, params.id), eq(products.storeId, store.id)))
            .returning({ id: products.id });
          if (!gone) return status(404, { message: "Not found" });
          await refreshStorefront();
          return { ok: true };
        },
        { params: t.Object({ id: t.Numeric() }) },
      )


      /* ---------- Variants (colour / size, own SKU, price and stock) ---------- */
      .post(
        "/seller/products/:id/variants",
        async ({ store, params, body, status }) => {
          if (!(await owns(store.id, params.id))) return status(404, { message: "Not found" });
          const res = await createVariant(params.id, body);
          if ("error" in res) return status(400, { message: res.error });
          await refreshStorefront();
          return res.variant;
        },
        { params: t.Object({ id: t.Numeric() }), body: variantBody },
      )
      .patch(
        "/seller/products/:id/variants/:variantId",
        async ({ store, params, body, status }) => {
          if (!(await owns(store.id, params.id))) return status(404, { message: "Not found" });
          const res = await updateVariant(params.id, params.variantId, body);
          if ("error" in res) return status(res.code ?? 400, { message: res.error });
          await refreshStorefront();
          return res.variant;
        },
        { params: t.Object({ id: t.Numeric(), variantId: t.Numeric() }), body: t.Partial(variantBody) },
      )
      .delete(
        "/seller/products/:id/variants/:variantId",
        async ({ store, params, status }) => {
          if (!(await owns(store.id, params.id))) return status(404, { message: "Not found" });
          if (!(await deleteVariant(params.id, params.variantId))) return status(404, { message: "Not found" });
          await refreshStorefront();
          return { ok: true };
        },
        { params: t.Object({ id: t.Numeric(), variantId: t.Numeric() }) },
      )
      .get(
        "/seller/products/:id/stock",
        async ({ store, params, status }) => {
          if (!(await owns(store.id, params.id))) return status(404, { message: "Not found" });
          return stockReport(params.id);
        },
        { params: t.Object({ id: t.Numeric() }) },
      )

      /* Images: same presigned flow as the admin, limited to the store's own products */
      .post(
        "/seller/uploads/presign",
        async ({ store, body, status }) => {
          if (!(await owns(store.id, body.productId))) return status(404, { message: "Not found" });
          const res = presignProductImage(body);
          return "error" in res ? status(400, { message: res.error }) : res;
        },
        { body: presignBody },
      )
      .post(
        "/seller/products/:id/images",
        async ({ store, params, body, status }) => {
          if (!(await owns(store.id, params.id))) return status(404, { message: "Not found" });
          const image = await registerProductImage(params.id, body.key);
          return image ?? status(400, { message: "Invalid key" });
        },
        { params: t.Object({ id: t.Numeric() }), body: t.Object({ key: t.String() }) },
      )
      .delete(
        "/seller/products/:id/images/:imageId",
        async ({ store, params, status }) => {
          if (!(await owns(store.id, params.id))) return status(404, { message: "Not found" });
          await removeProductImage(params.id, params.imageId);
          return { ok: true };
        },
        { params: t.Object({ id: t.Numeric(), imageId: t.Numeric() }) },
      )

      /* Orders: only this store's part of each order */
      /* What the store earned: sales − platform fee − refunds − payouts */
      .get("/seller/finance", async ({ store }) => {
        const [totals, balance, entries] = await Promise.all([
          accountTotals(db, store.id),
          balanceOf(db, store.id),
          db
            .select()
            .from(ledgerEntries)
            .where(eq(ledgerEntries.storeId, store.id))
            .orderBy(desc(ledgerEntries.createdAt), desc(ledgerEntries.id))
            .limit(100),
        ]);
        return { commissionRate: COMMISSION_RATE, totals, balance, entries };
      })

      .get("/seller/orders", ({ store }) =>
        db.query.sellerOrders.findMany({
          where: eq(sellerOrders.storeId, store.id),
          with: {
            items: true,
            shipments: true,
            order: {
              columns: {
                id: true,
                status: true,
                shippingAddress: true,
                paymentMethod: true,
                createdAt: true,
                paidAt: true,
                returnRequestedAt: true,
                returnReason: true,
              },
            },
          },
          orderBy: desc(sellerOrders.id),
          limit: 50,
        }),
      )

      /* Packing: the customer sees "กำลังเตรียมสินค้า" */
      .post(
        "/seller/orders/:id/prepare",
        async ({ store, params, status }) => {
          const [row] = await db
            .select({ so: sellerOrders, orderStatus: orders.status })
            .from(sellerOrders)
            .innerJoin(orders, eq(orders.id, sellerOrders.orderId))
            .where(and(eq(sellerOrders.id, params.id), eq(sellerOrders.storeId, store.id)));
          if (!row) return status(404, { message: "Not found" });
          if (row.orderStatus !== "paid") return status(409, { message: "เตรียมสินค้าได้เมื่อชำระเงินแล้วเท่านั้น" });
          if (!(await preparePart(db, row.so.id))) return status(409, { message: "สถานะนี้เปลี่ยนเป็นกำลังเตรียมไม่ได้" });
          return partWithShipments(row.so.id);
        },
        { params: t.Object({ id: t.Numeric() }) },
      )

      /* Sent: one shipment with the part's items; sending again corrects the tracking number */
      .post(
        "/seller/orders/:id/ship",
        async ({ store, params, body, status }) => {
          const [row] = await db
            .select({ so: sellerOrders, orderStatus: orders.status })
            .from(sellerOrders)
            .innerJoin(orders, eq(orders.id, sellerOrders.orderId))
            .where(and(eq(sellerOrders.id, params.id), eq(sellerOrders.storeId, store.id)));
          if (!row) return status(404, { message: "Not found" });
          if (row.orderStatus === "pending") return status(409, { message: "คำสั่งซื้อยังไม่ได้ชำระเงิน" });
          if (row.orderStatus === "cancelled" || row.so.fulfillmentStatus === "cancelled")
            return status(409, { message: "คำสั่งซื้อถูกยกเลิกแล้ว" });
          const { allShipped } = await db.transaction((tx) =>
            shipPart(tx, row.so, { carrier: body.carrier.trim(), trackingNumber: body.trackingNumber.trim() }),
          );
          // When every store in the order has shipped, move the whole order to "shipped" now
          if (row.orderStatus === "paid" && allShipped) await queues.orders.add("ship", { orderId: row.so.orderId });
          return partWithShipments(row.so.id);
        },
        {
          params: t.Object({ id: t.Numeric() }),
          body: t.Object({
            carrier: t.String({ minLength: 1, maxLength: 60 }),
            trackingNumber: t.String({ minLength: 4, maxLength: 60 }),
          }),
        },
      )

      /* ---------------- Delivery options ---------------- */
      .get("/seller/shipping-methods", async ({ store }) => {
        const [own, platform] = await Promise.all([
          db.select().from(shippingMethods).where(eq(shippingMethods.storeId, store.id)).orderBy(asc(shippingMethods.position), asc(shippingMethods.id)),
          db
            .select()
            .from(shippingMethods)
            .where(and(isNull(shippingMethods.storeId), eq(shippingMethods.active, true)))
            .orderBy(asc(shippingMethods.position), asc(shippingMethods.id)),
        ]);
        // With no active method of its own, the store offers the platform's
        return { own, platform, usingPlatform: !own.some((m) => m.active) };
      })
      .post(
        "/seller/shipping-methods",
        async ({ store, body }) => {
          const [n] = await db.select({ n: count() }).from(shippingMethods).where(eq(shippingMethods.storeId, store.id));
          const [row] = await db
            .insert(shippingMethods)
            .values({ ...methodValues(body), storeId: store.id, position: n?.n ?? 0 })
            .returning();
          return row;
        },
        { body: methodBody },
      )
      .patch(
        "/seller/shipping-methods/:id",
        async ({ store, params, body, status }) => {
          const [row] = await db
            .update(shippingMethods)
            .set({ ...methodValues({ ...body }), ...(body.active === undefined ? {} : { active: body.active }) })
            .where(and(eq(shippingMethods.id, params.id), eq(shippingMethods.storeId, store.id)))
            .returning();
          return row ?? status(404, { message: "Not found" });
        },
        { params: t.Object({ id: t.Numeric() }), body: t.Composite([methodBody, t.Object({ active: t.Optional(t.Boolean()) })]) },
      ),
  );


async function owns(storeId: number, productId: number) {
  const [p] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.id, productId), eq(products.storeId, storeId)));
  return !!p;
}
