import { getActiveProducts, getProductBySlug } from "@/lib/products";
import ProductDetails from "./ProductDetails";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [product, allActive] = await Promise.all([
    getProductBySlug(id),
    getActiveProducts(),
  ]);

  const relatedProducts = product
    ? allActive.filter((p) => p.id !== product.id).slice(0, 3)
    : [];

  return <ProductDetails product={product} relatedProducts={relatedProducts} />;
}
