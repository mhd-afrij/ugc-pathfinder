import { NextRequest, NextResponse } from "next/server";
import { RoleCode } from "@prisma/client";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();

  const universities = await prisma.university.findMany({
    where: {
      deletedAt: null,
      isPublished: true,
      ...(q
        ? {
            OR: [
              { nameEn: { contains: q, mode: "insensitive" } },
              { code: { contains: q, mode: "insensitive" } },
              { city: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      campuses: { where: { deletedAt: null } },
      faculties: { where: { deletedAt: null } },
      _count: { select: { uniCodes: true } },
    },
    orderBy: { nameEn: "asc" },
  });

  return NextResponse.json({ universities });
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const body = await req.json();
    if (!body.code || !body.nameEn) {
      return NextResponse.json({ error: "code and nameEn are required" }, { status: 400 });
    }

    const university = await prisma.university.create({
      data: {
        code: String(body.code).toUpperCase().trim(),
        nameEn: String(body.nameEn).trim(),
        nameTa: body.nameTa ?? null,
        nameSi: body.nameSi ?? null,
        shortName: body.shortName ?? null,
        website: body.website ?? null,
        city: body.city ?? null,
        isPublished: body.isPublished ?? true,
      },
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      action: "CREATE",
      entityType: "UNIVERSITY",
      entityId: university.id,
      newValue: university,
    });

    return NextResponse.json({ university }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[CREATE_UNIVERSITY_ERROR]", error);
    return NextResponse.json({ error: "Failed to create university" }, { status: 500 });
  }
}
