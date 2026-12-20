import { z } from "zod";

const passwordRules = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Za-z]/, "Password must include at least one letter")
  .regex(/[0-9]/, "Password must include at least one number");

const optionalPhone = z
  .string()
  .trim()
  .max(20, "Phone number is too long")
  .refine(
    (val) => val === "" || /^[+]?[\d\s()-]{7,20}$/.test(val),
    "Please enter a valid phone number"
  )
  .optional()
  .nullable()
  .transform((val) => (val && val.trim() !== "" ? val.trim() : null));

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  phone: optionalPhone,
  password: passwordRules,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, "Invalid or missing reset token"),
  password: passwordRules,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
  phone: optionalPhone,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: passwordRules,
});

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(40).default("Home"),
  fullName: z.string().trim().min(2, "Full name is required").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s()-]{10,16}$/, "Please enter a valid 10-digit phone number"),
  line1: z.string().trim().min(3, "Address line 1 is required").max(200),
  line2: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((val) => (val && val.trim() !== "" ? val.trim() : null)),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter a valid 6-digit PIN code"),
  country: z.string().trim().min(2).max(60).default("India"),
  isDefault: z.boolean().optional().default(false),
});

export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  phone: optionalPhone,
  password: passwordRules,
  role: z.enum(["CUSTOMER", "ADMIN"]).default("CUSTOMER"),
  isActive: z.boolean().default(true),
});

export const adminUpdateUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80).optional(),
  phone: optionalPhone,
  role: z.enum(["CUSTOMER", "ADMIN"]).optional(),
  isActive: z.boolean().optional(),
  password: passwordRules.optional(),
});

const stringListSchema = z
  .array(z.string().trim().min(1))
  .min(1, "Add at least one item");

export const adminCreateProductSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens"),
    sku: z
      .string()
      .trim()
      .min(2, "SKU is required")
      .max(60)
      .transform((v) => v.toUpperCase()),
    name: z.string().trim().min(2, "Product name is required").max(120),
    category: z.enum(["DOG", "CAT"]).default("DOG"),
    tagline: z.string().trim().min(2, "Tagline is required").max(200),
    description: z.string().trim().min(10, "Description must be at least 10 characters"),
    benefits: stringListSchema,
    ingredients: stringListSchema,
    image: z
      .string()
      .trim()
      .min(1, "Image URL or /images/... path is required")
      .refine(
        (v) => v.startsWith("/") || v.startsWith("https://") || v.startsWith("http://"),
        "Image must be a relative path (e.g. /images/...) or valid http(s) URL"
      ),
    volume: z.string().trim().min(1, "Volume/size is required").max(40).default("200 ml"),
    priceInr: z.coerce.number().int().min(1, "Price must be at least ₹1").max(1000000),
    mrpInr: z.coerce.number().int().min(1, "MRP must be at least ₹1").max(1000000),
    stock: z.coerce.number().int().min(0, "Stock cannot be negative").max(1000000).default(0),
    featured: z.boolean().default(false),
    isActive: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  })
  .refine((data) => data.mrpInr >= data.priceInr, {
    message: "MRP must be greater than or equal to the selling price",
    path: ["mrpInr"],
  });

export const adminUpdateProductSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens")
    .optional(),
  sku: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .transform((v) => v.toUpperCase())
    .optional(),
  name: z.string().trim().min(2).max(120).optional(),
  category: z.enum(["DOG", "CAT"]).optional(),
  tagline: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().min(10).optional(),
  benefits: stringListSchema.optional(),
  ingredients: stringListSchema.optional(),
  image: z
    .string()
    .trim()
    .min(1)
    .refine(
      (v) => v.startsWith("/") || v.startsWith("https://") || v.startsWith("http://"),
      "Image must be a relative path (e.g. /images/...) or valid http(s) URL"
    )
    .optional(),
  volume: z.string().trim().min(1).max(40).optional(),
  priceInr: z.coerce.number().int().min(1).max(1000000).optional(),
  mrpInr: z.coerce.number().int().min(1).max(1000000).optional(),
  stock: z.coerce.number().int().min(0).max(1000000).optional(),
  featured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
});

export const cartItemInputSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(20, "Maximum 20 units per item"),
});

export const cartUpdateInputSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required"),
  quantity: z.coerce.number().int().min(0).max(20, "Maximum 20 units per item"),
});

export const cartBatchInputSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(20),
      })
    )
    .max(50),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required").max(80),
  customerEmail: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s()-]{10,16}$/, "Please enter a valid 10-digit mobile number"),
  shipping: z.object({
    fullName: z.string().trim().min(2, "Recipient name is required").max(80),
    phone: z
      .string()
      .trim()
      .regex(/^[+]?[\d\s()-]{10,16}$/, "Please enter a valid shipping phone number"),
    line1: z.string().trim().min(3, "Address line 1 is required").max(200),
    line2: z
      .string()
      .trim()
      .max(200)
      .optional()
      .nullable()
      .transform((v) => (v && v.trim() !== "" ? v.trim() : null)),
    city: z.string().trim().min(2, "City is required").max(80),
    state: z.string().trim().min(2, "State is required").max(80),
    pincode: z.string().trim().regex(/^\d{6}$/, "Please enter a valid 6-digit PIN code"),
    country: z.string().trim().min(2).max(60).default("India"),
  }),
  saveAddress: z.boolean().optional().default(false),
  // Optional explicit cart items (used for guest checkout; server always looks up real DB prices)
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(10),
      })
    )
    .optional(),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1, "Missing razorpay_order_id"),
  razorpay_payment_id: z.string().trim().min(1, "Missing razorpay_payment_id"),
  razorpay_signature: z.string().trim().min(1, "Missing razorpay_signature"),
});

export const paymentFailedSchema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().max(100).optional().nullable(),
  code: z.string().trim().max(120).optional().nullable(),
  source: z.string().trim().max(120).optional().nullable(),
  step: z.string().trim().max(120).optional().nullable(),
  reason: z.string().trim().max(250).optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  rawError: z.unknown().optional(),
});

export const adminUpdateOrderSchema = z.object({
  orderStatus: z
    .enum(["PENDING_PAYMENT", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"])
    .optional(),
  courierName: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() !== "" ? v.trim() : null)),
  trackingNumber: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() !== "" ? v.trim() : null)),
  trackingUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() !== "" ? v.trim() : null)),
  adminNotes: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() !== "" ? v.trim() : null)),
  notifyCustomer: z.boolean().optional().default(false),
  resolveDuplicateAlert: z.boolean().optional().default(false),
});
