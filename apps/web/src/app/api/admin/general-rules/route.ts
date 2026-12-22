import { NextRequest, NextResponse } from "next/server";
import { RoleCode } from "@prisma/client";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const rules = await prisma.generalEligibilityRule.findMany({
      include: {
        admissionYear: true,
        sourceHandbook: { select: { id: true, title: true } },
      },
      orderBy: { admissionYear: { startYear: "desc" } },
    });
    return NextResponse.json({ rules });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load general rules" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const body = await req.json();
    if (!body.admissionYearId) {
      return NextResponse.json({ error: "admissionYearId is required" }, { status: 400 });
    }

    const existing = await prisma.generalEligibilityRule.findUnique({
      where: { admissionYearId: body.admissionYearId },
    });

    const updated = await prisma.generalEligibilityRule.upsert({
      where: { admissionYearId: body.admissionYearId },
      update: {
        minSubjectsRequired: Number(body.minSubjectsRequired ?? 3),
        minSubjectGrade: body.minSubjectGrade || "S",
        requireSameSitting: Boolean(body.requireSameSitting ?? true),
        maxAttemptsAllowed: Number(body.maxAttemptsAllowed ?? 3),
        minCommonGeneralMarks: Number(body.minCommonGeneralMarks ?? 30),
        allowPriorCommonGeneral: Boolean(body.allowPriorCommonGeneral ?? true),
        officialRuleText: String(body.officialRuleText || ""),
        sourceHandbookId: body.sourceHandbookId || null,
        sourcePageNumber: body.sourcePageNumber ? Number(body.sourcePageNumber) : null,
        verificationStatus: body.verificationStatus || "VERIFIED",
        isPublished: Boolean(body.isPublished ?? true),
      },
      create: {
        admissionYearId: body.admissionYearId,
        minSubjectsRequired: Number(body.minSubjectsRequired ?? 3),
        minSubjectGrade: body.minSubjectGrade || "S",
        requireSameSitting: Boolean(body.requireSameSitting ?? true),
        maxAttemptsAllowed: Number(body.maxAttemptsAllowed ?? 3),
        minCommonGeneralMarks: Number(body.minCommonGeneralMarks ?? 30),
        allowPriorCommonGeneral: Boolean(body.allowPriorCommonGeneral ?? true),
        officialRuleText: String(body.officialRuleText || ""),
        sourceHandbookId: body.sourceHandbookId || null,
        sourcePageNumber: body.sourcePageNumber ? Number(body.sourcePageNumber) : null,
        verificationStatus: body.verificationStatus || "VERIFIED",
        isPublished: Boolean(body.isPublished ?? true),
      },
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      action: existing ? "UPDATE" : "CREATE",
      entityType: "GENERAL_ELIGIBILITY_RULE",
      entityId: updated.id,
      previousValue: existing,
      newValue: updated,
    });

    return NextResponse.json({ rule: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to save general eligibility rule" }, { status: 500 });
  }
}
