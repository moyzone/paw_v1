import { PrismaClient, ProductCategory, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedProducts } from "../src/data/products";

const prisma = new PrismaClient();

async function main() {
  // 1. Seed initial Admin account
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@getpawthentic.com").trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
  const name = process.env.SEED_ADMIN_NAME || "Pawthentic Admin";

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      role: Role.ADMIN,
      isActive: true,
    },
    create: {
      email,
      name,
      passwordHash,
      role: Role.ADMIN,
      isActive: true,
      emailVerified: new Date(),
    },
  });

  console.log(`Seeded admin user: ${admin.email} (role: ${admin.role})`);

  // 2. Seed initial Pawthentic product catalog (without overwriting admin-edited rows)
  for (const item of seedProducts) {
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {},
      create: {
        slug: item.slug,
        sku: item.sku,
        name: item.name,
        category: item.category === "CAT" ? ProductCategory.CAT : ProductCategory.DOG,
        tagline: item.tagline,
        description: item.description,
        benefits: item.benefits,
        ingredients: item.ingredients,
        image: item.image,
        volume: item.volume,
        priceInr: item.priceInr,
        mrpInr: item.mrpInr,
        stock: item.stock,
        featured: item.featured,
        isActive: item.isActive,
        sortOrder: item.sortOrder,
      },
    });
    console.log(
      `Seeded product: ${product.name} (${product.slug}) — ₹${product.priceInr} (MRP ₹${product.mrpInr}, stock: ${product.stock})`
    );
  }
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
