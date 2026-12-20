import { NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword, sanitizeUser } from "@/lib/auth";
import { adminCreateUserSchema } from "@/lib/validators";

async function requireAdminUser() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (user.role !== "ADMIN") {
    return { error: NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 }) };
  }
  return { user };
}

export async function GET(request: Request) {
  const auth = await requireAdminUser();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const roleParam = searchParams.get("role")?.toUpperCase();
    const statusParam = searchParams.get("status")?.toLowerCase();

    const where: Prisma.UserWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    if (roleParam === "ADMIN" || roleParam === "CUSTOMER") {
      where.role = roleParam as Role;
    }

    if (statusParam === "active") {
      where.isActive = true;
    } else if (statusParam === "suspended") {
      where.isActive = false;
    }

    const [users, totalCount, activeCount, adminCount, customerCount] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: { addresses: true, sessions: true },
          },
        },
      }),
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { role: "ADMIN" } }),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
    ]);

    return NextResponse.json({
      users: users.map((u) => ({
        ...sanitizeUser(u),
        addressCount: u._count.addresses,
        activeSessionCount: u._count.sessions,
      })),
      stats: {
        total: totalCount,
        active: activeCount,
        suspended: totalCount - activeCount,
        admins: adminCount,
        customers: customerCount,
      },
    });
  } catch (error) {
    console.error("Admin list users error:", error);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = adminCreateUserSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);

    const created = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        passwordHash,
        role: parsed.data.role,
        isActive: parsed.data.isActive,
        emailVerified: new Date(),
      },
    });

    return NextResponse.json(
      {
        user: {
          ...sanitizeUser(created),
          addressCount: 0,
          activeSessionCount: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin create user error:", error);
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
  }
}
