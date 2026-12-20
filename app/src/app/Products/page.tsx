import { getActiveProducts } from "@/lib/products";
import ProductsClient from "./ProductsClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const products = await getActiveProducts();
  return <ProductsClient products={products} />;
}
