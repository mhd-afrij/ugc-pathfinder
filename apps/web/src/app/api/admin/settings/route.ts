import { NextRequest, NextResponse } from "next/server";
import { Prisma, RoleCode } from "@prisma/client";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const settings = await prisma.systemSetting.findMany({ orderBy: { key: "asc" } });
    return NextResponse.json({ settings });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireRole([RoleCode.SUPER_ADMIN]);
    const { key, value, description } = await req.json();
    if (!key || value === undefined) {
      return NextResponse.json({ error: "key and value are required" }, { status: 400 });
    }

    const existing = await prisma.systemSetting.findUnique({ where: { key } });
    const updated = await prisma.systemSetting.upsert({
      where: { key },
      update: {
        value: value as Prisma.InputJsonValue,
        ...(description !== undefined ? { description } : {}),
      },
      create: {
        key,
        value: value as Prisma.InputJsonValue,
        description: description ?? null,
      },
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      action: "UPDATE",
      entityType: "SYSTEM_SETTING",
      entityId: updated.id,
      previousValue: existing?.value ?? null,
      newValue: updated.value,
    });

    return NextResponse.json({ setting: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update setting" }, { status: 500 });
  }
}
