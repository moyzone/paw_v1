/**
 * Seed product data for Pawthentic shampoos.
 * Live catalog data (prices, stock, visibility) is stored in MySQL and managed via /admin/products.
 */

export interface SeedProduct {
  slug: string;
  sku: string;
  name: string;
  category: "DOG" | "CAT";
  tagline: string;
  description: string;
  benefits: string[];
  ingredients: string[];
  image: string;
  volume: string;
  priceInr: number;
  mrpInr: number;
  stock: number;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
}

export const seedProducts: SeedProduct[] = [
  {
    slug: "indie-dog-shampoo",
    sku: "PAW-INDIE-200",
    name: "Indie Dog Shampoo",
    category: "DOG",
    tagline: "Indie-Specific Formula with Allantoin",
    description:
      "Specially formulated for Indian dog breeds, this gentle shampoo features allantoin to soothe and heal sensitive skin. Perfect for maintaining coat health and natural shine.",
    benefits: [
      "Soothes sensitive skin with allantoin",
      "Maintains natural coat shine",
      "Gentle on Indian dog breeds",
      "Promotes skin healing",
      "Long-lasting freshness",
    ],
    ingredients: [
      "Allantoin",
      "Natural Oat Extract",
      "Aloe Vera",
      "Coconut Oil",
      "pH-balanced formula",
    ],
    image: "/images/pawthentic_indie_bottle.png",
    volume: "200 ml",
    priceInr: 499,
    mrpInr: 599,
    stock: 50,
    featured: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    slug: "advanced-dog-shampoo",
    sku: "PAW-ADV-200",
    name: "Advanced Dog Coat Shampoo",
    category: "DOG",
    tagline: "5-in-1 Formula: Clean, Detangle, Condition, Moisturize, Nourish",
    description:
      "Our premium 5-in-1 formula eliminates the need for multiple products. This advanced shampoo cleans, detangles, conditions, moisturizes, and nourishes your dog's coat in one wash.",
    benefits: [
      "All-in-one 5-in-1 formula",
      "Deep conditioning action",
      "Detangles effortlessly",
      "Moisturizes dry coats",
      "Enhances coat nutrition",
      "Reduces grooming time",
    ],
    ingredients: [
      "Coconut Oil",
      "Aloe Vera",
      "Oatmeal",
      "Natural Conditioners",
      "Vitamin E",
    ],
    image: "/images/pawthentic_breed_bottle.png",
    volume: "200 ml",
    priceInr: 549,
    mrpInr: 649,
    stock: 50,
    featured: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    slug: "foaming-cat-shampoo",
    sku: "PAW-CAT-200",
    name: "Foaming Cat Shampoo",
    category: "CAT",
    tagline: "Feline-Specific, Cat Safe pH",
    description:
      "Specially formulated with cat-safe pH levels, this gentle foaming shampoo is perfect for feline friends. The natural foam makes washing easier while being completely safe for cats.",
    benefits: [
      "Cat-safe pH formula",
      "Gentle and safe foaming action",
      "Reduces water stress for cats",
      "Protects sensitive feline skin",
      "Natural and mild ingredients",
      "Easy rinsing formula",
    ],
    ingredients: [
      "Cat-Safe pH Balancers",
      "Aloe Vera",
      "Oatmeal",
      "Coconut Extract",
      "Natural Foam Enhancers",
      "Hypoallergenic blend",
    ],
    image: "/images/pawthentic_cat_bottle.png",
    volume: "200 ml",
    priceInr: 499,
    mrpInr: 599,
    stock: 50,
    featured: true,
    isActive: true,
    sortOrder: 3,
  },
];
