import { getFeaturedProductsFromDb } from "@/lib/products";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featuredProducts = await getFeaturedProductsFromDb();
  return <HomeClient featuredProducts={featuredProducts} />;
}
