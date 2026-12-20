import { NextResponse } from "next/server";
import { getActiveProducts, getFeaturedProductsFromDb } from "@/lib/products";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const featured = searchParams.get("featured");
    const categoryParam = searchParams.get("category")?.toUpperCase();

    if (featured === "true") {
      const products = await getFeaturedProductsFromDb();
      return NextResponse.json({ products });
    }

    const category =
      categoryParam === "DOG" || categoryParam === "CAT" ? categoryParam : undefined;

    const products = await getActiveProducts(category);
    return NextResponse.json({ products });
  } catch (error) {
    console.error("List public products error:", error);
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}
