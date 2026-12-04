"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { categoryLabel } from "@/lib/i18n/core";
import type { Category } from "@/lib/types";

export function SearchBar({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const { t, locale } = useI18n("common");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (category) p.set("category", category);
    router.push(`/s?${p.toString()}`);
  };

  return (
    <form onSubmit={submit} className="flex h-10 w-full overflow-hidden rounded-md focus-within:ring-3 focus-within:ring-buy">
      <select
        aria-label={t("search.category")}
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="hidden max-w-40 cursor-pointer border-r border-border bg-secondary px-2 text-xs text-muted-foreground outline-none hover:bg-[#dadada] md:block"
      >
        <option value="">{t("search.all")}</option>
        {categories.map((c) => (
          <option key={c.id} value={c.slug}>
            {categoryLabel(locale, c)}
          </option>
        ))}
      </select>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t("search.placeholder")}
        className="min-w-0 flex-1 bg-white px-3 text-[15px] text-foreground outline-none"
      />
      <button type="submit" aria-label={t("search.submit")} className="flex w-12 items-center justify-center bg-brand hover:bg-buy">
        <Search className="size-5 text-nav" />
      </button>
    </form>
  );
}
