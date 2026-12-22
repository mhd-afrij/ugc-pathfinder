import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AlGradeValue } from "@/lib/eligibility-engine";
import { compareStudentZScore } from "@/lib/zscore-engine";
import {
  evaluateGeneralEligibility,
  evaluateProgrammeEligibility,
  GeneralRuleConfig,
  ProgrammeRuleConfig,
  ThreeSStudentInput,
} from "@/lib/three-s-engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const admissionYearLabel = String(body.admissionYearLabel || "2025/2026");

    const [admissionYear, subjectsList, district] = await Promise.all([
      prisma.admissionYear.findUnique({ where: { label: admissionYearLabel } }),
      prisma.subject.findMany({
        where: { id: { in: (body.subjects || []).map((s: { subjectId: string }) => s.subjectId) } },
      }),
      body.districtId
        ? prisma.district.findUnique({ where: { id: String(body.districtId) } })
        : Promise.resolve(null),
    ]);

    if (!admissionYear) {
      return NextResponse.json({ error: `Admission year ${admissionYearLabel} not found` }, { status: 404 });
    }

    const subMap = new Map(subjectsList.map((s) => [s.id, s]));
    const studentInput: ThreeSStudentInput = {
      examinationYear: body.examinationYear ? Number(body.examinationYear) : null,
      streamCode: body.streamCode ? String(body.streamCode) : null,
      attemptNumber:
        body.attemptNumber !== undefined && body.attemptNumber !== null && body.attemptNumber !== ""
          ? Number(body.attemptNumber)
          : null,
      obtainedInSameSitting:
        typeof body.obtainedInSameSitting === "boolean" ? body.obtainedInSameSitting : null,
      commonGeneralMarks:
        body.commonGeneralMarks !== undefined &&
        body.commonGeneralMarks !== null &&
        body.commonGeneralMarks !== ""
          ? Number(body.commonGeneralMarks)
          : null,
      commonGeneralPreviousPass: Boolean(body.commonGeneralPreviousPass),
      englishGrade: (body.englishGrade as AlGradeValue) || null,
      subjects: (body.subjects || [])
        .map((s: { subjectId: string; grade: AlGradeValue }) => {
          const found = subMap.get(s.subjectId);
          return found ? { subjectCode: found.code, subjectName: found.nameEn, grade: s.grade } : null;
        })
        .filter(Boolean),
    };

    const optionalZScore =
      body.officialZScore !== undefined && body.officialZScore !== null && body.officialZScore !== ""
        ? Number(body.officialZScore)
        : null;

    if (optionalZScore !== null && (Number.isNaN(optionalZScore) || optionalZScore < -4 || optionalZScore > 4)) {
      return NextResponse.json({ error: "Official Z-Score must be between -4.0000 and 4.0000" }, { status: 400 });
    }

    // 1. Load General Eligibility Rule for this admission year
    const genRuleDb = await prisma.generalEligibilityRule.findUnique({
      where: { admissionYearId: admissionYear.id },
      include: { sourceHandbook: { select: { title: true } } },
    });

    const genRuleConfig: GeneralRuleConfig = genRuleDb
      ? {
          admissionYear: admissionYear.label,
          minSubjectsRequired: genRuleDb.minSubjectsRequired,
          minSubjectGrade: genRuleDb.minSubjectGrade as AlGradeValue,
          requireSameSitting: genRuleDb.requireSameSitting,
          maxAttemptsAllowed: genRuleDb.maxAttemptsAllowed,
          minCommonGeneralMarks: genRuleDb.minCommonGeneralMarks,
          allowPriorCommonGeneral: genRuleDb.allowPriorCommonGeneral,
          officialRuleText: genRuleDb.officialRuleText,
          sourceHandbookTitle: genRuleDb.sourceHandbook?.title ?? "UGC Student Handbook 2025/2026",
          sourcePageNumber: genRuleDb.sourcePageNumber,
        }
      : {
          admissionYear: admissionYear.label,
          minSubjectsRequired: 3,
          minSubjectGrade: "S",
          requireSameSitting: true,
          maxAttemptsAllowed: 3,
          minCommonGeneralMarks: 30,
          allowPriorCommonGeneral: true,
          officialRuleText: "Section 1.2 Minimum requirements for university admission.",
          sourceHandbookTitle: "UGC Student Handbook 2025/2026",
          sourcePageNumber: 16,
        };

    const generalEligibility = evaluateGeneralEligibility(studentInput, genRuleConfig);

    // 2. Load published Uni-Codes & verified 2025/2026 Eligibility Rules
    const uniCodes = await prisma.uniCode.findMany({
      where: { deletedAt: null, isPublished: true },
      include: {
        university: true,
        campus: true,
        faculty: true,
        programme: {
          include: {
            stream: true,
            eligibilityRules: {
              where: {
                isPublished: true,
                verificationStatus: "VERIFIED",
                OR: [{ admissionYearId: admissionYear.id }, { admissionYearId: null }],
              },
              include: {
                stream: true,
                sourceHandbook: { select: { title: true } },
                subjectRequirements: { include: { subject: true } },
                aptitudeRequirements: true,
              },
            },
          },
        },
        eligibilityRules: {
          where: {
            isPublished: true,
            verificationStatus: "VERIFIED",
            OR: [{ admissionYearId: admissionYear.id }, { admissionYearId: null }],
          },
          include: {
            stream: true,
            sourceHandbook: { select: { title: true } },
            subjectRequirements: { include: { subject: true } },
            aptitudeRequirements: true,
          },
        },
        historicalCutoffs: {
          where: {
            districtId: district ? district.id : "__NONE__",
            isPublished: true,
            verificationStatus: "VERIFIED",
          },
          include: {
            admissionYear: { include: { examinationYear: true } },
            sourceHandbook: { select: { title: true } },
          },
          orderBy: { admissionYear: { startYear: "desc" } },
        },
      },
      orderBy: { code: "asc" },
    });

    const programmes = uniCodes.map((uc) => {
      const activeRule = uc.eligibilityRules[0] || uc.programme.eligibilityRules[0] || null;
      const ruleConfig: ProgrammeRuleConfig | null = activeRule
        ? {
            ruleId: activeRule.id,
            ruleName: activeRule.name,
            eligibleStreamCodes:
              activeRule.eligibleStreamCodes.length > 0
                ? activeRule.eligibleStreamCodes
                : activeRule.stream?.code
                ? [activeRule.stream.code]
                : uc.programme.stream?.code
                ? [uc.programme.stream.code]
                : [],
            minPassesRequired: activeRule.minPassesRequired,
            minGeneralTestMarks: activeRule.minGeneralTestMarks,
            minEnglishGrade: (activeRule.minEnglishGrade as AlGradeValue) || null,
            requiresManualCheck: activeRule.requiresManualCheck,
            generalConditionNotes: activeRule.generalConditionNotes,
            originalConditionText: activeRule.originalConditionText,
            subjectRequirements: activeRule.subjectRequirements.map((sr) => ({
              subjectCode: sr.subject.code,
              subjectName: sr.subject.nameEn,
              minimumGrade: sr.minimumGrade as AlGradeValue,
              requirementType: sr.requirementType,
              groupKey: sr.groupKey,
            })),
            aptitudeRequirements: activeRule.aptitudeRequirements.map((ar) => ({
              title: ar.title,
              description: ar.description,
              isPracticalTest: ar.isPracticalTest,
            })),
          }
        : null;

      const progResult = evaluateProgrammeEligibility(
        studentInput,
        generalEligibility.status,
        ruleConfig
      );

      // Optional historical Z-Score comparison (strictly separate from eligibility)
      const cutoffsList = Array.isArray(uc.historicalCutoffs) ? uc.historicalCutoffs : [];
      const historicalComparisons = district
        ? cutoffsList.map((c) => {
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
            return optionalZScore !== null
              ? compareStudentZScore(optionalZScore, base, {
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
                  status: base.valueType === "NQC" ? "NQC_NO_QUALIFIED_CANDIDATES" : "HISTORICAL_REFERENCE",
                };
          })
        : [];

      return {
        uniCodeId: uc.id,
        uniCode: uc.code,
        programmeId: uc.programme.id,
        programmeName: uc.programme.nameEn,
        universityId: uc.university.id,
        universityName: uc.university.nameEn,
        campusName: uc.campus?.nameEn ?? null,
        facultyName: uc.faculty?.nameEn ?? null,
        requiredStream: uc.programme.stream?.nameEn ?? null,
        eligibleStreamCodes: ruleConfig?.eligibleStreamCodes ?? [],
        requiredSubjects:
          ruleConfig?.subjectRequirements.map((sr) => `${sr.subjectName} (${sr.minimumGrade}+)`) ?? [],
        requiredSubjectDetails:
          ruleConfig?.subjectRequirements.map((sr) => ({
            subjectCode: sr.subjectCode,
            subjectName: sr.subjectName,
            minimumGrade: sr.minimumGrade,
            requirementType: sr.requirementType,
          })) ?? [],
        minimumGradeConditions: ruleConfig?.generalConditionNotes ?? null,
        status: progResult.status,
        reasons: progResult.reasons,
        additionalRequirements: progResult.additionalRequirements,
        sourceHandbookTitle:
          activeRule?.sourceHandbook?.title ?? "UGC Student Handbook 2025/2026",
        sourcePageNumber: activeRule?.sourcePageNumber ?? null,
        rulesAdmissionYear: admissionYear.label,
        admissionYear: admissionYear.label,
        historicalComparisons,
      };
    });

    return NextResponse.json({
      admissionYear: admissionYear.label,
      studentExaminationYear: studentInput.examinationYear,
      studentStreamCode: studentInput.streamCode,
      studentSubjects: studentInput.subjects,
      generalEligibility,
      zScoreProvided: optionalZScore !== null,
      officialZScore: optionalZScore,
      districtName: district?.nameEn ?? null,
      totalProgrammes: programmes.length,
      programmes,
    });
  } catch (error) {
    console.error("[COURSE_FINDER_ERROR]", error);
    return NextResponse.json({ error: "Failed to run 3S Course Finder" }, { status: 500 });
  }
}
