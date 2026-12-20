import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  hashPassword,
  revokeAllUserSessions,
  sanitizeUser,
} from "@/lib/auth";
import { adminUpdateUserSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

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

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdminUser();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = adminUpdateUserSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const { name, phone, role, isActive, password } = parsed.data;

    // Safeguard: prevent admin from demoting or suspending themselves
    if (target.id === auth.user.id) {
      if (role && role !== "ADMIN") {
        return NextResponse.json(
          { error: "You cannot remove your own Admin role." },
          { status: 400 }
        );
      }
      if (isActive === false) {
        return NextResponse.json(
          { error: "You cannot suspend your own account." },
          { status: 400 }
        );
      }
    }

    // Safeguard: ensure at least one active admin remains
    const wouldLoseAdmin =
      target.role === "ADMIN" &&
      target.isActive &&
      (role === "CUSTOMER" || isActive === false);

    if (wouldLoseAdmin) {
      const activeAdmins = await prisma.user.count({
        where: { role: "ADMIN", isActive: true },
      });
      if (activeAdmins <= 1) {
        return NextResponse.json(
          { error: "Cannot demote or suspend the last active admin." },
          { status: 400 }
        );
      }
    }

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name;
    if (phone !== undefined) data.phone = phone;
    if (role !== undefined) data.role = role;
    if (isActive !== undefined) data.isActive = isActive;
    if (password !== undefined) {
      data.passwordHash = await hashPassword(password);
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      include: {
        _count: { select: { addresses: true, sessions: true } },
      },
    });

    // Revoke sessions immediately if suspended, demoted, or password reset by admin
    if (isActive === false || role === "CUSTOMER" || password !== undefined) {
      await revokeAllUserSessions(id);
    }

    return NextResponse.json({
      user: {
        ...sanitizeUser(updated),
        addressCount: updated._count.addresses,
        activeSessionCount:
          isActive === false || role === "CUSTOMER" || password !== undefined
            ? 0
            : updated._count.sessions,
      },
    });
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAdminUser();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (target.id === auth.user.id) {
      return NextResponse.json(
        { error: "You cannot delete your own account from the admin panel." },
        { status: 400 }
      );
    }

    if (target.role === "ADMIN" && target.isActive) {
      const activeAdmins = await prisma.user.count({
        where: { role: "ADMIN", isActive: true },
      });
      if (activeAdmins <= 1) {
        return NextResponse.json(
          { error: "Cannot delete the last active admin." },
          { status: 400 }
        );
      }
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin delete user error:", error);
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 });
  }
}
