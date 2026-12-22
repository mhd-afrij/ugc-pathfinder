import { NextRequest, NextResponse } from "next/server";
import { RoleCode } from "@prisma/client";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const rules = await prisma.eligibilityRule.findMany({
      include: {
        programme: true,
        uniCode: { include: { university: true } },
        stream: true,
        admissionYear: true,
        subjectRequirements: { include: { subject: true } },
        aptitudeRequirements: true,
      },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({ rules });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load eligibility rules" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const body = await req.json();
    if (!body.name || !body.programmeId) {
      return NextResponse.json({ error: "name and programmeId are required" }, { status: 400 });
    }

    const rule = await prisma.eligibilityRule.create({
      data: {
        name: String(body.name).trim(),
        programmeId: body.programmeId,
        uniCodeId: body.uniCodeId || null,
        streamId: body.streamId || null,
        admissionYearId: body.admissionYearId || null,
        minPassesRequired: Number(body.minPassesRequired ?? 3),
        minGeneralTestMarks:
          body.minGeneralTestMarks !== undefined && body.minGeneralTestMarks !== null
            ? Number(body.minGeneralTestMarks)
            : null,
        minEnglishGrade: body.minEnglishGrade || null,
        generalConditionNotes: body.generalConditionNotes || null,
        requiresManualCheck: Boolean(body.requiresManualCheck),
        isPublished: body.isPublished ?? true,
        subjectRequirements: Array.isArray(body.subjectRequirements)
          ? {
              create: body.subjectRequirements.map(
                (sr: {
                  subjectId: string;
                  minimumGrade?: "A" | "B" | "C" | "S" | "F";
                  requirementType?: "MANDATORY" | "ONE_OF_GROUP" | "OPTIONAL_BOOST";
                  groupKey?: string | null;
                }) => ({
                  subjectId: sr.subjectId,
                  minimumGrade: sr.minimumGrade || "S",
                  requirementType: sr.requirementType || "MANDATORY",
                  groupKey: sr.groupKey ?? null,
                })
              ),
            }
          : undefined,
        aptitudeRequirements: Array.isArray(body.aptitudeRequirements)
          ? {
              create: body.aptitudeRequirements.map(
                (ar: { title: string; description: string; isPracticalTest?: boolean }) => ({
                  title: ar.title,
                  description: ar.description,
                  isPracticalTest: Boolean(ar.isPracticalTest),
                })
              ),
            }
          : undefined,
      },
      include: {
        subjectRequirements: { include: { subject: true } },
        aptitudeRequirements: true,
      },
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      action: "CREATE",
      entityType: "ELIGIBILITY_RULE",
      entityId: rule.id,
      newValue: { name: rule.name, programmeId: rule.programmeId },
    });

    return NextResponse.json({ rule }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[CREATE_RULE_ERROR]", error);
    return NextResponse.json({ error: "Failed to create eligibility rule" }, { status: 500 });
  }
}
