import fs from "fs";
import path from "path";
import { PrismaClient, AlGrade, RequirementType, VerificationStatus } from "@prisma/client";

const prisma = new PrismaClient();

interface ExtractedCutoff {
  admission_year: string;
  examination_year: number | null;
  uni_code: string;
  programme_name: string;
  university_name: string;
  district: string;
  value_type: "NUMERIC" | "NQC";
  cutoff_z_score: number | null;
  raw_value: string;
  is_all_island_merit: boolean;
  has_aptitude_test: boolean;
  source_page_number: number;
  extraction_method: string;
  confidence: number;
}

interface ExtractedHandbook {
  file_name: string;
  sha256_hash: string;
  page_count: number;
  handbook_academic_year: string;
  cutoff_academic_year: string;
  cutoff_examination_year: number | null;
  uni_codes_discovered: Record<
    string,
    {
      uni_code: string;
      programme_name: string;
      university_name: string;
      is_all_island_merit: boolean;
      has_aptitude_test: boolean;
    }
  >;
  cutoff_records: ExtractedCutoff[];
  logs: { stage: string; status: string; page_number: number | null; message: string }[];
}

function inferStreamCode(programmeName: string): string | null {
  const u = programmeName.toUpperCase();
  if (
    u.includes("MEDICINE") ||
    u.includes("DENTAL") ||
    u.includes("VETERINARY") ||
    u.includes("BIOLOGICAL") ||
    u.includes("BIOCHEMISTRY") ||
    u.includes("AGRICULTURE") ||
    u.includes("FOOD SCIENCE") ||
    u.includes("NURSING") ||
    u.includes("PHARMACY") ||
    u.includes("PHYSIOTHERAPY")
  ) {
    return "BIO";
  }
  if (
    u.includes("ENGINEERING TECHNOLOGY") ||
    u.includes("INFORMATION COMMUNICATION TECHNOLOGY") ||
    u.includes("BICT")
  ) {
    return "ET";
  }
  if (u.includes("BIOSYSTEMS TECHNOLOGY")) {
    return "BST";
  }
  if (
    u.includes("ENGINEERING") ||
    u.includes("PHYSICAL SCIENCE") ||
    u.includes("COMPUTER SCIENCE") ||
    u.includes("QUANTITY SURVEYING") ||
    u.includes("SURVEYING SCIENCE") ||
    u.includes("ARCHITECTURE") ||
    u.includes("TOWN & COUNTRY")
  ) {
    return "PHY";
  }
  if (
    u.includes("MANAGEMENT") ||
    u.includes("COMMERCE") ||
    u.includes("FINANCIAL") ||
    u.includes("BANKING") ||
    u.includes("BUSINESS INFORMATION")
  ) {
    return "COM";
  }
  if (u.includes("ARTS") || u.includes("LAW") || u.includes("SOCIAL WORK") || u.includes("MASS MEDIA")) {
    return "ART";
  }
  return null;
}

function makeUniversityCode(name: string): string {
  const cleaned = name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .replace(/\b(UNIVERSITY|OF|SRI|LANKA|THE|INSTITUTE|CAMPUS)\b/g, " ")
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "UNIV_" + Math.random().toString(36).slice(2, 6).toUpperCase();
  const abbr = words.map((w) => w.slice(0, 3)).join("_");
  return abbr.slice(0, 20);
}

async function ingestHandbookFile(jsonPath: string, originalPdfPath: string) {
  const raw = fs.readFileSync(jsonPath, "utf-8");
  const data: ExtractedHandbook = JSON.parse(raw);

  console.log(`Ingesting ${data.file_name} (${data.handbook_academic_year})...`);

  const handbookYear = await prisma.admissionYear.findUnique({
    where: { label: data.handbook_academic_year },
  });
  const cutoffYear = await prisma.admissionYear.findUnique({
    where: { label: data.cutoff_academic_year },
  });

  if (!cutoffYear) {
    throw new Error(`AdmissionYear ${data.cutoff_academic_year} not found in DB`);
  }

  const fileStat = fs.existsSync(originalPdfPath) ? fs.statSync(originalPdfPath) : { size: 0 };

  // Create or update HandbookDocument
  const existingDoc = await prisma.handbookDocument.findFirst({
    where: { sha256Hash: data.sha256_hash },
  });

  const handbookDoc = existingDoc
    ? await prisma.handbookDocument.update({
        where: { id: existingDoc.id },
        data: {
          pageCount: data.page_count,
          extractionStatus: "EXTRACTED",
          verificationStatus: "VERIFIED",
        },
      })
    : await prisma.handbookDocument.create({
        data: {
          title: `UGC Student Handbook ${data.handbook_academic_year}`,
          fileName: data.file_name,
          filePath: originalPdfPath,
          fileSizeBytes: fileStat.size,
          mimeType: "application/pdf",
          sha256Hash: data.sha256_hash,
          pageCount: data.page_count,
          admissionYearId: handbookYear?.id ?? null,
          extractionStatus: "EXTRACTED",
          verificationStatus: "VERIFIED",
        },
      });

  // Store extraction logs
  await prisma.handbookExtractionLog.deleteMany({
    where: { handbookDocumentId: handbookDoc.id },
  });
  if (data.logs.length > 0) {
    await prisma.handbookExtractionLog.createMany({
      data: data.logs.map((l) => ({
        handbookDocumentId: handbookDoc.id,
        stage: l.stage,
        status: l.status,
        pageNumber: l.page_number,
        message: l.message,
      })),
    });
  }

  // Load reference maps
  const districts = await prisma.district.findMany();
  const districtMap = new Map(districts.map((d) => [d.nameEn.toUpperCase(), d.id]));

  const streams = await prisma.alStream.findMany();
  const streamMap = new Map(streams.map((s) => [s.code, s.id]));

  const universities = await prisma.university.findMany();
  const univByName = new Map(universities.map((u) => [u.nameEn.toUpperCase(), u]));
  const univByCode = new Map(universities.map((u) => [u.code.toUpperCase(), u]));

  const programmes = await prisma.degreeProgramme.findMany();
  const progByName = new Map(programmes.map((p) => [p.nameEn.toUpperCase(), p]));

  const uniCodes = await prisma.uniCode.findMany();
  const uniCodeMap = new Map(uniCodes.map((uc) => [uc.code.toUpperCase(), uc]));

  // Ensure universities, programmes, and official Uni-Codes exist
  for (const [code, info] of Object.entries(data.uni_codes_discovered)) {
    if (code.startsWith("UNK_")) continue;

    const univNameClean = info.university_name.replace(/\s+/g, " ").trim();
    const univKey = univNameClean.toUpperCase();
    let univ = univByName.get(univKey);
    if (!univ) {
      let uCode = makeUniversityCode(univNameClean);
      while (univByCode.has(uCode)) {
        uCode = uCode.slice(0, 16) + "_" + Math.floor(Math.random() * 99);
      }
      univ = await prisma.university.create({
        data: {
          code: uCode,
          nameEn: univNameClean,
          isPublished: true,
        },
      });
      univByName.set(univKey, univ);
      univByCode.set(uCode, univ);
    }

    const progNameClean = info.programme_name.replace(/\s+/g, " ").trim();
    const progKey = progNameClean.toUpperCase();
    let prog = progByName.get(progKey);
    const inferredStream = inferStreamCode(progNameClean);
    if (!prog) {
      prog = await prisma.degreeProgramme.create({
        data: {
          courseCode: code.slice(0, 3),
          nameEn: progNameClean,
          streamId: inferredStream ? streamMap.get(inferredStream) ?? null : null,
          isAllIslandMerit: info.is_all_island_merit,
          hasAptitudeTest: info.has_aptitude_test,
          isPublished: true,
        },
      });
      progByName.set(progKey, prog);
    }

    if (!uniCodeMap.has(code.toUpperCase())) {
      const uc = await prisma.uniCode.create({
        data: {
          code: code.toUpperCase(),
          programmeId: prog.id,
          universityId: univ.id,
          isPublished: true,
        },
      });
      uniCodeMap.set(code.toUpperCase(), uc);
    }
  }

  // Batch upsert historical cut-off records
  let inserted = 0;
  let skippedUnk = 0;
  const rowsToInsert: {
    admissionYearId: string;
    districtId: string;
    uniCodeId: string;
    valueType: "NUMERIC" | "NQC";
    cutoffZScore: string | null;
    rawValue: string;
    isAllIslandMerit: boolean;
    hasAptitudeTest: boolean;
    sourceHandbookId: string;
    sourcePageNumber: number;
    extractionMethod: string;
    verificationStatus: VerificationStatus;
    isPublished: boolean;
  }[] = [];

  const seenKeys = new Set<string>();
  for (const rec of data.cutoff_records) {
    if (rec.uni_code.startsWith("UNK_")) {
      skippedUnk++;
      continue;
    }
    const districtId = districtMap.get(rec.district.toUpperCase());
    const uc = uniCodeMap.get(rec.uni_code.toUpperCase());
    if (!districtId || !uc) continue;

    const dedupKey = `${cutoffYear.id}:${districtId}:${uc.id}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    const isHighConfidence = rec.confidence >= 0.95;
    rowsToInsert.push({
      admissionYearId: cutoffYear.id,
      districtId,
      uniCodeId: uc.id,
      valueType: rec.value_type,
      cutoffZScore:
        rec.value_type === "NUMERIC" && rec.cutoff_z_score !== null
          ? rec.cutoff_z_score.toFixed(4)
          : null,
      rawValue: rec.raw_value,
      isAllIslandMerit: rec.is_all_island_merit,
      hasAptitudeTest: rec.has_aptitude_test,
      sourceHandbookId: handbookDoc.id,
      sourcePageNumber: rec.source_page_number,
      extractionMethod: rec.extraction_method,
      verificationStatus: isHighConfidence ? "VERIFIED" : "NEEDS_REVIEW",
      isPublished: isHighConfidence,
    });
  }

  // Delete existing for this admission year before bulk createMany (idempotent re-run)
  await prisma.historicalCutoff.deleteMany({
    where: { admissionYearId: cutoffYear.id },
  });

  const CHUNK_SIZE = 1000;
  for (let i = 0; i < rowsToInsert.length; i += CHUNK_SIZE) {
    const chunk = rowsToInsert.slice(i, i + CHUNK_SIZE);
    const res = await prisma.historicalCutoff.createMany({
      data: chunk,
      skipDuplicates: true,
    });
    inserted += res.count;
  }

  console.log(
    `  -> Inserted ${inserted} cut-off records for ${data.cutoff_academic_year} (skipped ${skippedUnk} unresolved columns).`
  );
}

async function seedCoreEligibilityRules() {
  console.log("Seeding core UGC eligibility rules for major programmes...");
  const streams = await prisma.alStream.findMany();
  const streamMap = new Map(streams.map((s) => [s.code, s.id]));

  const subjects = await prisma.subject.findMany();
  const subMap = new Map(subjects.map((s) => [s.code, s.id]));

  const programmes = await prisma.degreeProgramme.findMany();

  const ruleTemplates: {
    match: string;
    streamCode: string;
    minPasses: number;
    minEnglish?: AlGrade;
    minGeneralTest?: number;
    notes: string;
    mandatory: { code: string; grade: AlGrade }[];
    aptitude?: { title: string; description: string; practical: boolean };
  }[] = [
    {
      match: "MEDICINE",
      streamCode: "BIO",
      minPasses: 3,
      notes: "Must obtain at least 'C' in Chemistry and Biology, and 'S' in Physics in one sitting.",
      mandatory: [
        { code: "BIO", grade: "C" },
        { code: "CHE", grade: "C" },
        { code: "PHY", grade: "S" },
      ],
    },
    {
      match: "DENTAL SURGERY",
      streamCode: "BIO",
      minPasses: 3,
      notes: "Must obtain at least 'C' in Chemistry and Biology, and 'S' in Physics in one sitting.",
      mandatory: [
        { code: "BIO", grade: "C" },
        { code: "CHE", grade: "C" },
        { code: "PHY", grade: "S" },
      ],
    },
    {
      match: "VETERINARY SCIENCE",
      streamCode: "BIO",
      minPasses: 3,
      notes: "Biological Science stream with Biology, Chemistry, and Physics.",
      mandatory: [
        { code: "BIO", grade: "S" },
        { code: "CHE", grade: "S" },
        { code: "PHY", grade: "S" },
      ],
    },
    {
      match: "ENGINEERING",
      streamCode: "PHY",
      minPasses: 3,
      notes: "Physical Science stream: Combined Mathematics, Physics, and Chemistry.",
      mandatory: [
        { code: "CM", grade: "S" },
        { code: "PHY", grade: "S" },
        { code: "CHE", grade: "S" },
      ],
    },
    {
      match: "COMPUTER SCIENCE",
      streamCode: "PHY",
      minPasses: 3,
      notes: "Combined Mathematics and Physics required (plus Chemistry or ICT).",
      mandatory: [
        { code: "CM", grade: "S" },
        { code: "PHY", grade: "S" },
      ],
    },
    {
      match: "BIOLOGICAL SCIENCE",
      streamCode: "BIO",
      minPasses: 3,
      notes: "Biology and Chemistry required with a third approved Science subject.",
      mandatory: [
        { code: "BIO", grade: "S" },
        { code: "CHE", grade: "S" },
      ],
    },
    {
      match: "PHYSICAL SCIENCE",
      streamCode: "PHY",
      minPasses: 3,
      notes: "Combined Mathematics and Physics required.",
      mandatory: [
        { code: "CM", grade: "S" },
        { code: "PHY", grade: "S" },
      ],
    },
    {
      match: "MANAGEMENT",
      streamCode: "COM",
      minPasses: 3,
      notes: "Commerce stream subjects (Accounting, Business Studies, Economics).",
      mandatory: [],
    },
    {
      match: "COMMERCE",
      streamCode: "COM",
      minPasses: 3,
      notes: "Commerce stream subjects (Accounting, Business Studies, Economics).",
      mandatory: [],
    },
    {
      match: "LAW",
      streamCode: "ART",
      minPasses: 3,
      minEnglish: "C",
      notes: "At least 'C' in General English or G.C.E. O/L English credit pass per UGC handbook.",
      mandatory: [],
    },
    {
      match: "ARTS",
      streamCode: "ART",
      minPasses: 3,
      notes: "Three passes in approved Arts stream subjects.",
      mandatory: [],
    },
    {
      match: "ENGINEERING TECHNOLOGY",
      streamCode: "ET",
      minPasses: 3,
      notes: "Engineering Technology, Science for Technology, and third approved subject.",
      mandatory: [
        { code: "ET_SUB", grade: "S" },
        { code: "SFT", grade: "S" },
      ],
    },
    {
      match: "BIOSYSTEMS TECHNOLOGY",
      streamCode: "BST",
      minPasses: 3,
      notes: "Biosystems Technology, Science for Technology, and third approved subject.",
      mandatory: [
        { code: "BST_TECH", grade: "S" },
        { code: "SFT", grade: "S" },
      ],
    },
  ];

  let rulesCreated = 0;
  for (const prog of programmes) {
    const existingCount = await prisma.eligibilityRule.count({
      where: { programmeId: prog.id },
    });
    if (existingCount > 0) continue;

    const pUpper = prog.nameEn.toUpperCase();
    const tpl = ruleTemplates.find((t) => pUpper.includes(t.match));
    if (!tpl) continue;

    await prisma.eligibilityRule.create({
      data: {
        name: `${prog.nameEn} Standard UGC Rule`,
        programmeId: prog.id,
        streamId: streamMap.get(tpl.streamCode) ?? null,
        minPassesRequired: tpl.minPasses,
        minEnglishGrade: tpl.minEnglish ?? null,
        minGeneralTestMarks: tpl.minGeneralTest ?? null,
        generalConditionNotes: tpl.notes,
        isPublished: true,
        subjectRequirements: {
          create: tpl.mandatory
            .map((m) => {
              const subjectId = subMap.get(m.code);
              return subjectId
                ? {
                    subjectId,
                    minimumGrade: m.grade,
                    requirementType: RequirementType.MANDATORY,
                  }
                : null;
            })
            .filter(Boolean) as {
            subjectId: string;
            minimumGrade: AlGrade;
            requirementType: RequirementType;
          }[],
        },
        aptitudeRequirements: prog.hasAptitudeTest
          ? {
              create: [
                {
                  title: "University Aptitude / Practical Test",
                  description:
                    "Candidates must pass the subject-oriented Aptitude/Practical Test conducted by the respective university.",
                  isPracticalTest: true,
                },
              ],
            }
          : undefined,
      },
    });
    rulesCreated++;
  }

  console.log(`  -> Created ${rulesCreated} eligibility rules.`);
}

async function main() {
  const rootDir = path.resolve(process.cwd(), "../..");
  await ingestHandbookFile(
    path.join(rootDir, "apps/pdf-service/extracted_2024_2025.json"),
    path.join(rootDir, "doc/student_handbook_english (1).pdf")
  );
  await ingestHandbookFile(
    path.join(rootDir, "apps/pdf-service/extracted_2025_2026.json"),
    path.join(rootDir, "doc/student_handbook_english.pdf")
  );
  await seedCoreEligibilityRules();
}

main()
  .catch((e) => {
    console.error("Ingestion failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
