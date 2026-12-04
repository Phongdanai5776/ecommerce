import {
  categories,
  db,
  orderItems,
  orders,
  productImages,
  products,
  productVariants,
  reviews,
  user,
} from "@repo/db";
import { and, asc, count, desc, eq, gte, ilike, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { cached } from "../lib/cache";
import { storeVisible } from "../lib/product-manage";
import { queues } from "../lib/queues";
import { authPlugin } from "../plugins/auth";

/** Columns returned for product cards everywhere in the storefront */
export const productCard = {
  id: products.id,
  slug: products.slug,
  title: products.title,
  brand: products.brand,
  priceCents: products.priceCents,
  imageUrl: products.imageUrl,
  ratingAvg: products.ratingAvg,
  ratingCount: products.ratingCount,
  soldCount: products.soldCount,
  stock: products.stock,
};

// Active and not from a suspended or unapproved store
const active = and(eq(products.status, "active"), storeVisible)!;

const sorts = {
  relevance: [desc(products.soldCount), desc(products.id)],
  "price-asc": [asc(products.priceCents), desc(products.id)],
  "price-desc": [desc(products.priceCents), desc(products.id)],
  rating: [desc(products.ratingAvg), desc(products.ratingCount)],
  newest: [desc(products.createdAt), desc(products.id)],
} as const;

export const catalogRoutes = new Elysia({ prefix: "/api" })
  .use(authPlugin)

  .get(
    "/categories",
    () => cached("categories", 300, () => db.select().from(categories).orderBy(asc(categories.position))),
    { detail: { tags: ["Catalog"] } },
  )

  .get(
    "/home",
    () =>
      cached("home", 60, async () => {
        const [bestSellers, topRated, cats] = await Promise.all([
          db.select(productCard).from(products).where(active).orderBy(desc(products.soldCount)).limit(12),
          db.select(productCard).from(products)
            .where(and(active, gte(products.ratingCount, 3)))
            .orderBy(desc(products.ratingAvg), desc(products.ratingCount)).limit(12),
          db.select().from(categories).orderBy(asc(categories.position)),
        ]);

        // Four products per category for the "shop by category" cards
        const categoryCards = await Promise.all(
          cats.map(async (c) => ({
            ...c,
            products: await db
              .select({ id: products.id, slug: products.slug, title: products.title, imageUrl: products.imageUrl })
              .from(products)
              .where(and(active, eq(products.categoryId, c.id)))
              .orderBy(desc(products.soldCount))
              .limit(4),
          })),
        );
        return { bestSellers, topRated, categories: categoryCards };
      }),
    { detail: { tags: ["Catalog"] } },
  )

  .get(
    "/products",
    async ({ query }) => {
      const page = query.page ?? 1;
      const limit = Math.min(query.limit ?? 24, 60);
      const filters: SQL[] = [active];

      if (query.q?.trim()) {
        const words = query.q.trim().split(/\s+/).slice(0, 6);
        for (const w of words) {
          filters.push(or(ilike(products.title, `%${w}%`), ilike(products.brand, `%${w}%`))!);
        }
      }
      let category: typeof categories.$inferSelect | undefined;
      if (query.category) {
        [category] = await db.select().from(categories).where(eq(categories.slug, query.category));
        filters.push(eq(products.categoryId, category?.id ?? -1));
      }
      if (query.minPrice != null) filters.push(gte(products.priceCents, query.minPrice * 100));
      if (query.maxPrice != null) filters.push(lte(products.priceCents, query.maxPrice * 100));
      if (query.rating != null) filters.push(gte(products.ratingAvg, query.rating));

      // Brand facet is computed before applying the brand filter itself
      const facetWhere = and(...filters);
      const brands = query.brand?.split(",").filter(Boolean) ?? [];
      if (brands.length) filters.push(inArray(products.brand, brands));
      const where = and(...filters);

      const [items, [{ total } = { total: 0 }], brandFacet] = await Promise.all([
        db.select(productCard).from(products).where(where)
          .orderBy(...sorts[query.sort ?? "relevance"])
          .limit(limit).offset((page - 1) * limit),
        db.select({ total: count() }).from(products).where(where),
        db.select({ brand: products.brand, count: count() }).from(products)
          .where(facetWhere).groupBy(products.brand).orderBy(desc(count())).limit(20),
      ]);

      return { items, total, page, pageSize: limit, totalPages: Math.ceil(total / limit), category, facets: { brands: brandFacet } };
    },
    {
      query: t.Object({
        q: t.Optional(t.String({ maxLength: 200 })),
        category: t.Optional(t.String()),
        brand: t.Optional(t.String()),
        minPrice: t.Optional(t.Numeric({ minimum: 0 })),
        maxPrice: t.Optional(t.Numeric({ minimum: 0 })),
        rating: t.Optional(t.Numeric({ minimum: 0, maximum: 5 })),
        sort: t.Optional(t.UnionEnum(["relevance", "price-asc", "price-desc", "rating", "newest"])),
        page: t.Optional(t.Numeric({ minimum: 1 })),
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 60 })),
      }),
      detail: { tags: ["Catalog"] },
    },
  )

  .get(
    "/products/:slug",
    async ({ params, status }) => {
      const product = await db.query.products.findFirst({
        where: and(eq(products.slug, params.slug), ne(products.status, "archived"), storeVisible),
        with: {
          category: true,
          store: { columns: { name: true, slug: true } },
          variants: {
            where: eq(productVariants.active, true),
            orderBy: asc(productVariants.position),
            columns: { id: true, sku: true, color: true, size: true, priceCents: true, stock: true },
          },
          images: {
            where: eq(productImages.status, "ready"),
            orderBy: asc(productImages.position),
          },
        },
      });
      if (!product) return status(404, { message: "Product not found" });

      const [related, histogram] = await Promise.all([
        db.select(productCard).from(products)
          .where(and(active, eq(products.categoryId, product.categoryId), ne(products.id, product.id)))
          .orderBy(desc(products.soldCount)).limit(12),
        db.select({ rating: reviews.rating, count: count() }).from(reviews)
          .where(eq(reviews.productId, product.id)).groupBy(reviews.rating),
      ]);
      return { product, related, histogram };
    },
    { params: t.Object({ slug: t.String() }), detail: { tags: ["Catalog"] } },
  )

  .get(
    "/reviews/:id",
    async ({ params, query }) => {
      const page = query.page ?? 1;
      const limit = 10;
      const rows = await db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          title: reviews.title,
          body: reviews.body,
          verifiedPurchase: reviews.verifiedPurchase,
          createdAt: reviews.createdAt,
          author: user.name,
          authorImage: user.image,
        })
        .from(reviews)
        .innerJoin(user, eq(user.id, reviews.userId))
        .where(eq(reviews.productId, params.id))
        .orderBy(desc(reviews.createdAt))
        .limit(limit)
        .offset((page - 1) * limit);
      return { items: rows, page };
    },
    {
      params: t.Object({ id: t.Numeric() }),
      query: t.Object({ page: t.Optional(t.Numeric({ minimum: 1 })) }),
      detail: { tags: ["Reviews"] },
    },
  )

  .post(
    "/reviews/:id",
    async ({ params, body, user: me, status }) => {
      const [product] = await db.select({ id: products.id }).from(products).where(eq(products.id, params.id));
      if (!product) return status(404, { message: "Product not found" });

      const [purchase] = await db
        .select({ id: orderItems.id })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .where(and(eq(orders.userId, me.id), eq(orderItems.productId, params.id), ne(orders.status, "cancelled")))
        .limit(1);

      const [review] = await db
        .insert(reviews)
        .values({ productId: params.id, userId: me.id, ...body, verifiedPurchase: !!purchase })
        .onConflictDoUpdate({
          target: [reviews.productId, reviews.userId],
          set: { rating: body.rating, title: body.title, body: body.body, createdAt: new Date() },
        })
        .returning();

      // Recompute the product's average rating asynchronously
      await queues.reviews.add("recompute-rating", { productId: params.id });
      return review;
    },
    {
      auth: true,
      params: t.Object({ id: t.Numeric() }),
      body: t.Object({
        rating: t.Integer({ minimum: 1, maximum: 5 }),
        title: t.String({ minLength: 1, maxLength: 120 }),
        body: t.String({ minLength: 1, maxLength: 5000 }),
      }),
      detail: { tags: ["Reviews"] },
    },
  );
