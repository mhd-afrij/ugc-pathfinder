import { NextRequest, NextResponse } from "next/server";
import { RoleCode } from "@prisma/client";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cutoffCreateSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const admissionYearId = searchParams.get("admissionYearId")?.trim();
  const districtId = searchParams.get("districtId")?.trim();
  const uniCode = searchParams.get("uniCode")?.trim().toUpperCase();
  const q = searchParams.get("q")?.trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") || 30)));

  const where = {
    isPublished: true,
    verificationStatus: "VERIFIED" as const,
    ...(admissionYearId ? { admissionYearId } : {}),
    ...(districtId ? { districtId } : {}),
    ...(uniCode ? { uniCode: { code: { contains: uniCode, mode: "insensitive" as const } } } : {}),
    ...(q
      ? {
          OR: [
            { uniCode: { code: { contains: q, mode: "insensitive" as const } } },
            { uniCode: { programme: { nameEn: { contains: q, mode: "insensitive" as const } } } },
            { uniCode: { university: { nameEn: { contains: q, mode: "insensitive" as const } } } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.historicalCutoff.count({ where }),
    prisma.historicalCutoff.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        admissionYear: true,
        district: true,
        uniCode: {
          include: {
            programme: true,
            university: true,
          },
        },
        sourceHandbook: { select: { id: true, title: true } },
      },
      orderBy: [
        { admissionYear: { startYear: "desc" } },
        { uniCode: { code: "asc" } },
        { district: { nameEn: "asc" } },
      ],
    }),
  ]);

  return NextResponse.json({
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    items,
  });
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const body = await req.json();
    const parsed = cutoffCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await prisma.historicalCutoff.create({
      data: {
        admissionYearId: d.admissionYearId,
        districtId: d.districtId,
        uniCodeId: d.uniCodeId,
        valueType: d.valueType,
        cutoffZScore:
          d.valueType === "NUMERIC" && d.cutoffZScore !== null && d.cutoffZScore !== undefined
            ? d.cutoffZScore.toFixed(4)
            : null,
        rawValue: d.rawValue,
        sourceHandbookId: d.sourceHandbookId ?? null,
        sourcePageNumber: d.sourcePageNumber ?? null,
        extractionMethod: "MANUAL",
        verificationStatus: "PENDING",
        isPublished: false,
      },
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      action: "CREATE",
      entityType: "HISTORICAL_CUTOFF",
      entityId: created.id,
      newValue: created,
    });

    return NextResponse.json({ cutoff: created }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[CREATE_CUTOFF_ERROR]", error);
    return NextResponse.json({ error: "Failed to create cut-off record" }, { status: 500 });
  }
}
