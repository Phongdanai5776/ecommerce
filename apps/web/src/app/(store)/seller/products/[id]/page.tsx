import Link from "next/link";
import { ImageUploader } from "@/components/admin/image-uploader";
import { ProductEditor } from "@/components/admin/product-editor";
import { StockPanel } from "@/components/admin/stock-panel";
import { VariantManager } from "@/components/admin/variant-manager";
import { requireApprovedStore, serverApi, serverApiOr404 } from "@/lib/api";
import type { Category, Product, StockReport } from "@/lib/types";

export default async function SellerEditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireApprovedStore(`/seller/products/${id}`);
  const [product, categories, stock] = await Promise.all([
    serverApiOr404<Product>(`/api/seller/products/${id}`),
    serverApi<Category[]>("/api/categories"),
    serverApi<StockReport>(`/api/seller/products/${id}/stock`),
  ]);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-medium">แก้ไขสินค้า #{product.id}</h1>
        <Link href={`/dp/${product.slug}`} className="link text-sm">ดูหน้าสินค้า ↗</Link>
      </div>
      <ImageUploader productId={product.id} images={product.images} scope="seller" />
      <ProductEditor categories={categories} product={product} scope="seller" />
      <VariantManager productId={product.id} variants={product.variants ?? []} scope="seller" />
      <StockPanel report={stock} productStock={product.stock} />
    </div>
  );
}
