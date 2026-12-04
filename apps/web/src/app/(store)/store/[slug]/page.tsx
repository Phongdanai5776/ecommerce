import { Store as StoreIcon } from "lucide-react";
import type { Metadata } from "next";
import { ProductCard } from "@/components/store/product-card";
import { serverApi, serverApiOr404 } from "@/lib/api";
import { getI18n } from "@/lib/i18n/server";
import type { ProductCard as Card } from "@/lib/types";

type StorePage = {
  store: { id: number; name: string; slug: string; description: string; approvedAt: string | null };
  items: Card[];
};

const path = (slug: string) => `/api/stores/${encodeURIComponent(decodeURIComponent(slug))}`;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { store } = await serverApi<StorePage>(path(slug));
    return { title: store.name, description: store.description.slice(0, 160) || undefined };
  } catch {
    const { t } = await getI18n("shop");
    return { title: t("store.notFound") };
  }
}

export default async function StorefrontPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ store, items }, { t, locale, formatDate }] = await Promise.all([serverApiOr404<StorePage>(path(slug)), getI18n("shop")]);
  return (
    <div className="mx-auto flex max-w-[1500px] flex-col gap-5 p-5">
      <header className="flex items-start gap-4 rounded-lg border bg-white p-5">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-nav-2 text-white">
          <StoreIcon className="size-7" />
        </span>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-medium">{store.name}</h1>
          <span className="text-sm text-muted-foreground">
            {t("store.itemCount", { count: items.length })}
            {store.approvedAt ? ` · ${t("store.since", { date: formatDate(store.approvedAt, { dateStyle: "long" }) })}` : ""}
          </span>
          {store.description && <p className="max-w-3xl text-sm whitespace-pre-line">{store.description}</p>}
        </div>
      </header>
      {items.length === 0 ? (
        <p className="rounded-lg border bg-white p-8 text-center text-sm text-muted-foreground">{t("store.empty")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}
