import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { compareStudentZScore } from "@/lib/zscore-engine";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const districtId = searchParams.get("districtId")?.trim();
  const uniCode = searchParams.get("uniCode")?.trim().toUpperCase();
  const admissionYearId = searchParams.get("admissionYearId")?.trim();
  const studentZScoreStr = searchParams.get("studentZScore")?.trim();

  if (!districtId || !uniCode) {
    return NextResponse.json(
      { error: "districtId and uniCode are required parameters" },
      { status: 400 }
    );
  }

  const studentZScore = studentZScoreStr ? Number(studentZScoreStr) : null;
  if (studentZScoreStr && (Number.isNaN(studentZScore) || studentZScore! < -4 || studentZScore! > 4)) {
    return NextResponse.json({ error: "Invalid studentZScore" }, { status: 400 });
  }

  const [district, uc] = await Promise.all([
    prisma.district.findUnique({ where: { id: districtId } }),
    prisma.uniCode.findUnique({
      where: { code: uniCode },
      include: { programme: true, university: true },
    }),
  ]);

  if (!district || !uc) {
    return NextResponse.json({ error: "District or Uni-Code not found" }, { status: 404 });
  }

  const cutoffs = await prisma.historicalCutoff.findMany({
    where: {
      districtId,
      uniCodeId: uc.id,
      isPublished: true,
      verificationStatus: "VERIFIED",
      ...(admissionYearId ? { admissionYearId } : {}),
    },
    include: {
      admissionYear: { include: { examinationYear: true } },
      sourceHandbook: { select: { id: true, title: true } },
    },
    orderBy: { admissionYear: { startYear: "asc" } },
  });

  const comparisons = cutoffs.map((c) => {
    const base = {
      admissionYear: c.admissionYear.label,
      examinationYear: c.admissionYear.examinationYear?.year ?? null,
      districtName: district.nameEn,
      uniCode: uc.code,
      valueType: c.valueType,
      cutoffZScore: c.cutoffZScore ? Number(c.cutoffZScore) : null,
      rawValue: c.rawValue,
      isAllIslandMerit: c.isAllIslandMerit,
      hasAptitudeTest: c.hasAptitudeTest,
      sourceHandbookTitle: c.sourceHandbook?.title ?? null,
      sourcePageNumber: c.sourcePageNumber,
      verificationStatus: c.verificationStatus,
    };

    return studentZScore !== null
      ? compareStudentZScore(studentZScore, base, {
          admissionYear: c.admissionYear.label,
          districtName: district.nameEn,
          uniCode: uc.code,
        })
      : {
          ...base,
          studentZScore: null,
          historicalCutoff: base.cutoffZScore,
          rawCutoffValue: base.rawValue,
          difference: null,
          status:
            base.valueType === "NQC"
              ? "NQC_NO_QUALIFIED_CANDIDATES"
              : base.valueType === "NOT_OFFERED"
              ? "NOT_OFFERED"
              : "VERIFIED_CUTOFF_ONLY",
        };
  });

  return NextResponse.json({
    district,
    uniCode: {
      id: uc.id,
      code: uc.code,
      programmeName: uc.programme.nameEn,
      universityName: uc.university.nameEn,
    },
    studentZScore,
    comparisons,
  });
}
