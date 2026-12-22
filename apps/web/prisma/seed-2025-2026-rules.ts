import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const year2025 = await prisma.admissionYear.findUnique({ where: { label: "2025/2026" } });
  const handbook2025 = await prisma.handbookDocument.findFirst({
    where: { title: { contains: "2025/2026" } },
  });

  if (!year2025) {
    throw new Error("AdmissionYear 2025/2026 not found");
  }

  // 1. Seed General Eligibility Rule for 2025/2026 (Section 1.2, p. 16 of PDF / p. 9 of handbook)
  await prisma.generalEligibilityRule.upsert({
    where: { admissionYearId: year2025.id },
    update: {
      minSubjectsRequired: 3,
      minSubjectGrade: "S",
      requireSameSitting: true,
      maxAttemptsAllowed: 3,
      minCommonGeneralMarks: 30,
      allowPriorCommonGeneral: true,
      officialRuleText:
        "Section 1.2 Minimum requirements for university admission (AY 2025/2026): (a) At least 'S' grades in all three approved subjects in one sitting, within a maximum of three attempts. (b) A minimum mark of 30% for the Common General Paper (or 30% obtained in a previous attempt within the three allowed attempts).",
      sourceHandbookId: handbook2025?.id ?? null,
      sourcePageNumber: 16,
      verificationStatus: "VERIFIED",
      isPublished: true,
    },
    create: {
      admissionYearId: year2025.id,
      minSubjectsRequired: 3,
      minSubjectGrade: "S",
      requireSameSitting: true,
      maxAttemptsAllowed: 3,
      minCommonGeneralMarks: 30,
      allowPriorCommonGeneral: true,
      officialRuleText:
        "Section 1.2 Minimum requirements for university admission (AY 2025/2026): (a) At least 'S' grades in all three approved subjects in one sitting, within a maximum of three attempts. (b) A minimum mark of 30% for the Common General Paper (or 30% obtained in a previous attempt within the three allowed attempts).",
      sourceHandbookId: handbook2025?.id ?? null,
      sourcePageNumber: 16,
      verificationStatus: "VERIFIED",
      isPublished: true,
    },
  });

  // 2. Tag existing EligibilityRules with 2025/2026 admissionYearId, sourceHandbookId, and eligibleStreamCodes
  const rules = await prisma.eligibilityRule.findMany({
    include: { stream: true, programme: true },
  });

  for (const r of rules) {
    const pName = r.programme.nameEn.toUpperCase();
    let eligibleStreamCodes = r.stream ? [r.stream.code] : [];

    // Official multi-stream programmes per UGC handbook
    if (pName.includes("LAW")) {
      eligibleStreamCodes = ["ART", "COM", "BIO", "PHY"];
    } else if (pName.includes("COMPUTER SCIENCE")) {
      eligibleStreamCodes = ["PHY", "ET"];
    } else if (pName.includes("MANAGEMENT") || pName.includes("COMMERCE")) {
      eligibleStreamCodes = ["COM"];
    }

    await prisma.eligibilityRule.update({
      where: { id: r.id },
      data: {
        admissionYearId: r.admissionYearId ?? year2025.id,
        sourceHandbookId: r.sourceHandbookId ?? handbook2025?.id ?? null,
        eligibleStreamCodes,
        verificationStatus: "VERIFIED",
        originalConditionText: r.originalConditionText ?? r.generalConditionNotes,
      },
    });
  }

  console.log(`Updated ${rules.length} eligibility rules for 2025/2026 and seeded GeneralEligibilityRule.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
