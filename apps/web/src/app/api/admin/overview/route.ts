import { NextResponse } from "next/server";
import { RoleCode } from "@prisma/client";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);

    const [
      totalStudents,
      totalUniversities,
      totalProgrammes,
      totalUniCodes,
      admissionYears,
      totalCutoffs,
      pendingCutoffs,
      handbooksCount,
    ] = await Promise.all([
      prisma.user.count({ where: { role: { code: RoleCode.STUDENT }, deletedAt: null } }),
      prisma.university.count({ where: { deletedAt: null } }),
      prisma.degreeProgramme.count({ where: { deletedAt: null } }),
      prisma.uniCode.count({ where: { deletedAt: null } }),
      prisma.admissionYear.findMany({ orderBy: { startYear: "desc" } }),
      prisma.historicalCutoff.count(),
      prisma.historicalCutoff.count({
        where: { verificationStatus: { in: ["PENDING", "NEEDS_REVIEW"] } },
      }),
      prisma.handbookDocument.count(),
    ]);

    return NextResponse.json({
      stats: {
        totalStudents,
        totalUniversities,
        totalProgrammes,
        totalUniCodes,
        admissionYearsCount: admissionYears.length,
        totalCutoffs,
        pendingCutoffs,
        handbooksCount,
      },
      admissionYears,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load admin overview" }, { status: 500 });
  }
}
