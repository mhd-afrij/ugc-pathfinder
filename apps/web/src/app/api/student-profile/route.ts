import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentProfileSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const user = await requireAuth();
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.userId },
      include: {
        examinationYear: true,
        district: true,
        stream: true,
        results: { include: { subject: true }, orderBy: { subject: { nameEn: "asc" } } },
        savedCourses: {
          include: {
            uniCode: {
              include: {
                programme: { include: { stream: true } },
                university: true,
              },
            },
          },
        },
        preferenceLists: {
          where: { deletedAt: null },
          include: {
            preferences: {
              orderBy: { rankOrder: "asc" },
              include: {
                uniCode: {
                  include: {
                    programme: true,
                    university: true,
                  },
                },
              },
            },
          },
          orderBy: { updatedAt: "desc" },
        },
      },
    });

    return NextResponse.json({ profile });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[GET_PROFILE_ERROR]", error);
    return NextResponse.json({ error: "Failed to load student profile" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = studentProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      const profile = await tx.studentProfile.upsert({
        where: { userId: user.userId },
        update: {
          examinationYearId: data.examinationYearId ?? undefined,
          districtId: data.districtId ?? undefined,
          streamId: data.streamId ?? undefined,
          officialZScore:
            data.officialZScore !== undefined
              ? data.officialZScore === null
                ? null
                : data.officialZScore.toFixed(4)
              : undefined,
          generalTestMarks: data.generalTestMarks ?? undefined,
          englishGrade: data.englishGrade ?? undefined,
        },
        create: {
          userId: user.userId,
          examinationYearId: data.examinationYearId ?? null,
          districtId: data.districtId ?? null,
          streamId: data.streamId ?? null,
          officialZScore:
            data.officialZScore !== undefined && data.officialZScore !== null
              ? data.officialZScore.toFixed(4)
              : null,
          generalTestMarks: data.generalTestMarks ?? null,
          englishGrade: data.englishGrade ?? null,
        },
      });

      if (data.results) {
        await tx.studentResult.deleteMany({
          where: { studentProfileId: profile.id },
        });
        if (data.results.length > 0) {
          await tx.studentResult.createMany({
            data: data.results.map((r) => ({
              studentProfileId: profile.id,
              subjectId: r.subjectId,
              grade: r.grade,
            })),
          });
        }
      }

      return tx.studentProfile.findUnique({
        where: { id: profile.id },
        include: {
          examinationYear: true,
          district: true,
          stream: true,
          results: { include: { subject: true } },
        },
      });
    });

    await recordAuditLog({
      actorUserId: user.userId,
      action: "UPDATE",
      entityType: "STUDENT_PROFILE",
      entityId: updated?.id || user.userId,
      newValue: {
        districtId: data.districtId,
        streamId: data.streamId,
        officialZScore: data.officialZScore,
        subjectCount: data.results?.length ?? 0,
      },
    });

    return NextResponse.json({ profile: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[PUT_PROFILE_ERROR]", error);
    return NextResponse.json({ error: "Failed to update student profile" }, { status: 500 });
  }
}
