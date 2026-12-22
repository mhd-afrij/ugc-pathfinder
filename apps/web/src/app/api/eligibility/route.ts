import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  AlGradeValue,
  EligibilityRuleInput,
  evaluateEligibility,
  StudentEligibilityInput,
} from "@/lib/eligibility-engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const session = await getSessionUser();

    let studentInput: StudentEligibilityInput = {
      streamCode: null,
      generalTestMarks: null,
      englishGrade: null,
      results: [],
    };

    if (body.useProfile && session) {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: session.userId },
        include: {
          stream: true,
          results: { include: { subject: true } },
        },
      });
      if (profile) {
        studentInput = {
          streamCode: profile.stream?.code ?? null,
          generalTestMarks: profile.generalTestMarks,
          englishGrade: (profile.englishGrade as AlGradeValue) ?? null,
          results: profile.results.map((r) => ({
            subjectCode: r.subject.code,
            subjectName: r.subject.nameEn,
            grade: r.grade as AlGradeValue,
          })),
        };
      }
    } else if (body.streamCode || Array.isArray(body.results)) {
      const subjectIds = (body.results || []).map((r: { subjectId: string }) => r.subjectId);
      const subjects = await prisma.subject.findMany({
        where: { id: { in: subjectIds } },
      });
      const subMap = new Map(subjects.map((s) => [s.id, s]));

      studentInput = {
        streamCode: body.streamCode ?? null,
        generalTestMarks:
          typeof body.generalTestMarks === "number" ? body.generalTestMarks : null,
        englishGrade: body.englishGrade ?? null,
        results: (body.results || [])
          .map((r: { subjectId: string; grade: AlGradeValue }) => {
            const s = subMap.get(r.subjectId);
            return s
              ? { subjectCode: s.code, subjectName: s.nameEn, grade: r.grade }
              : null;
          })
          .filter(Boolean),
      };
    }

    const uniCodes = await prisma.uniCode.findMany({
      where: {
        deletedAt: null,
        isPublished: true,
        ...(body.uniCode ? { code: String(body.uniCode).toUpperCase() } : {}),
        ...(body.streamId ? { programme: { streamId: body.streamId } } : {}),
      },
      include: {
        university: true,
        programme: {
          include: {
            stream: true,
            eligibilityRules: {
              where: { isPublished: true },
              include: {
                stream: true,
                subjectRequirements: { include: { subject: true } },
                aptitudeRequirements: true,
              },
            },
          },
        },
        eligibilityRules: {
          where: { isPublished: true },
          include: {
            stream: true,
            subjectRequirements: { include: { subject: true } },
            aptitudeRequirements: true,
          },
        },
      },
      orderBy: { code: "asc" },
      take: 150,
    });

    const results = uniCodes.map((uc) => {
      const activeRule = uc.eligibilityRules[0] || uc.programme.eligibilityRules[0] || null;
      const ruleInput: EligibilityRuleInput | null = activeRule
        ? {
            ruleId: activeRule.id,
            ruleName: activeRule.name,
            allowedStreamCode: activeRule.stream?.code ?? uc.programme.stream?.code ?? null,
            minPassesRequired: activeRule.minPassesRequired,
            minGeneralTestMarks: activeRule.minGeneralTestMarks,
            minEnglishGrade: (activeRule.minEnglishGrade as AlGradeValue) ?? null,
            requiresManualCheck: activeRule.requiresManualCheck,
            generalConditionNotes: activeRule.generalConditionNotes,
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

      const decision = evaluateEligibility(studentInput, ruleInput);
      return {
        uniCodeId: uc.id,
        uniCode: uc.code,
        programmeName: uc.programme.nameEn,
        universityName: uc.university.nameEn,
        streamName: uc.programme.stream?.nameEn ?? null,
        hasAptitudeTest: uc.programme.hasAptitudeTest,
        isAllIslandMerit: uc.programme.isAllIslandMerit,
        ...decision,
      };
    });

    return NextResponse.json({
      studentInput,
      totalEvaluated: results.length,
      results,
    });
  } catch (error) {
    console.error("[ELIGIBILITY_CHECK_ERROR]", error);
    return NextResponse.json({ error: "Eligibility check failed" }, { status: 500 });
  }
}
