import { NextRequest, NextResponse } from "next/server";
import { RoleCode } from "@prisma/client";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const { searchParams } = new URL(req.url);
    const limit = Math.min(200, Math.max(1, Number(searchParams.get("limit") || 50)));

    const logs = await prisma.auditLog.findMany({
      take: limit,
      include: {
        actorUser: { select: { id: true, email: true, fullName: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ logs });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load audit logs" }, { status: 500 });
  }
}
