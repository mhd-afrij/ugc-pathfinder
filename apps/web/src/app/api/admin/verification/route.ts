import { NextRequest, NextResponse } from "next/server";
import { RoleCode } from "@prisma/client";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cutoffVerifySchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "PENDING";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") || 40)));

    const where = {
      verificationStatus: status as "PENDING" | "VERIFIED" | "REJECTED" | "NEEDS_REVIEW",
    };

    const [total, records] = await Promise.all([
      prisma.historicalCutoff.count({ where }),
      prisma.historicalCutoff.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          admissionYear: true,
          district: true,
          uniCode: { include: { programme: true, university: true } },
          sourceHandbook: { select: { id: true, title: true } },
        },
        orderBy: [{ updatedAt: "desc" }],
      }),
    ]);

    return NextResponse.json({ total, page, pageSize, records });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load verification queue" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const body = await req.json();
    const { cutoffId, ...rest } = body;
    if (!cutoffId || typeof cutoffId !== "string") {
      return NextResponse.json({ error: "cutoffId is required" }, { status: 400 });
    }

    const parsed = cutoffVerifySchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.historicalCutoff.findUnique({ where: { id: cutoffId } });
    if (!existing) {
      return NextResponse.json({ error: "Cut-off record not found" }, { status: 404 });
    }

    const d = parsed.data;
    const nextValueType = d.correctedValueType ?? existing.valueType;
    const nextZScore =
      nextValueType === "NUMERIC"
        ? d.correctedZScore !== undefined && d.correctedZScore !== null
          ? d.correctedZScore.toFixed(4)
          : existing.cutoffZScore
        : null;
    const nextRaw =
      nextValueType === "NQC"
        ? "NQC"
        : nextValueType === "NOT_OFFERED"
        ? "NOT_OFFERED"
        : nextZScore !== null
        ? String(nextZScore)
        : existing.rawValue;

    const updated = await prisma.$transaction(async (tx) => {
      const rec = await tx.historicalCutoff.update({
        where: { id: cutoffId },
        data: {
          valueType: nextValueType,
          cutoffZScore: nextZScore,
          rawValue: nextRaw,
          verificationStatus: d.status,
          isPublished: d.status === "VERIFIED" ? d.publish : false,
        },
      });

      await tx.dataVerificationRecord.create({
        data: {
          entityType: "HISTORICAL_CUTOFF",
          historicalCutoffId: cutoffId,
          status: d.status,
          reviewerId: admin.userId,
          notes: d.notes ?? null,
          previousValue: {
            valueType: existing.valueType,
            rawValue: existing.rawValue,
            verificationStatus: existing.verificationStatus,
            isPublished: existing.isPublished,
          },
          newValue: {
            valueType: rec.valueType,
            rawValue: rec.rawValue,
            verificationStatus: rec.verificationStatus,
            isPublished: rec.isPublished,
          },
        },
      });

      return rec;
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      action: d.status === "VERIFIED" ? "VERIFY" : "UPDATE",
      entityType: "HISTORICAL_CUTOFF",
      entityId: cutoffId,
      previousValue: { rawValue: existing.rawValue, status: existing.verificationStatus },
      newValue: { rawValue: updated.rawValue, status: updated.verificationStatus, isPublished: updated.isPublished },
    });

    return NextResponse.json({ cutoff: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Verification update failed" }, { status: 500 });
  }
}
