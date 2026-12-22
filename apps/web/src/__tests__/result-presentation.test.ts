import { describe, expect, it } from "vitest";
import {
  buildHistoricalSectionModel,
  ELIGIBILITY_STATUS_LABELS,
  HistoricalRecordInput,
} from "../lib/result-presentation";
import { evaluateProgrammeEligibility } from "../lib/three-s-engine";

const twoYearRecords: HistoricalRecordInput[] = [
  {
    admissionYear: "2024/2025",
    districtName: "AMPARA",
    historicalCutoff: 1.9514,
    rawCutoffValue: "1.9514",
    valueType: "NUMERIC",
    sourceHandbookTitle: "UGC Student Handbook 2025/2026",
    sourcePageNumber: 181,
    verificationStatus: "VERIFIED",
  },
  {
    admissionYear: "2023/2024",
    districtName: "AMPARA",
    historicalCutoff: 1.9463,
    rawCutoffValue: "1.9463",
    valueType: "NUMERIC",
    sourceHandbookTitle: "UGC Student Handbook 2024/2025",
    sourcePageNumber: 179,
    verificationStatus: "VERIFIED",
  },
];

describe("Student Result Visualization & Trilingual Explanations", () => {
  it("handles student BELOW historical cut-off with exact 4-decimal difference and English explanation", () => {
    const model = buildHistoricalSectionModel(twoYearRecords, 0.1869, "en");
    expect(model.hasStudentZScore).toBe(true);
    expect(model.showComparisonGraph).toBe(true);
    expect(model.rows[0].differenceDisplay).toBe("-1.7645");
    expect(model.rows[0].comparisonStatus).toBe("Below historical cut-off");
    expect(model.rows[1].differenceDisplay).toBe("-1.7594");
    expect(model.primaryExplanation).toContain(
      "Your Z-Score is 0.1869. The 2024/2025 historical cut-off for this programme in AMPARA was 1.9514. Your score is 1.7645 lower than that historical cut-off."
    );
  });

  it("handles student ABOVE historical cut-off", () => {
    const model = buildHistoricalSectionModel(twoYearRecords, 2.0514, "en");
    expect(model.rows[0].differenceDisplay).toBe("+0.1000");
    expect(model.rows[0].comparisonStatus).toBe("Above historical cut-off");
    expect(model.primaryExplanation).toContain("0.1000 higher than that historical cut-off");
  });

  it("handles student EQUAL to historical cut-off", () => {
    const model = buildHistoricalSectionModel(twoYearRecords, 1.9514, "en");
    expect(model.rows[0].differenceDisplay).toBe("0.0000");
    expect(model.rows[0].comparisonStatus).toBe("Equal to historical cut-off");
    expect(model.primaryExplanation).toContain("equal to that historical cut-off");
  });

  it("handles NO Z-Score entered without calculating differences or showing graph", () => {
    const model = buildHistoricalSectionModel(twoYearRecords, null, "en");
    expect(model.hasStudentZScore).toBe(false);
    expect(model.showComparisonGraph).toBe(false);
    expect(model.rows[0].difference).toBeNull();
    expect(model.rows[0].differenceDisplay).toBe("-");
    expect(model.rows[0].comparisonStatus).toBe("Student Z-Score not provided");
    expect(model.promptToEnterZScore).toBe(
      "Enter your official Z-Score to view historical comparisons."
    );
  });

  it("handles NO historical records available", () => {
    const model = buildHistoricalSectionModel([], 1.5, "en");
    expect(model.emptyMessage).toContain("No historical data available");
    expect(model.showComparisonGraph).toBe(false);
  });

  it("computes chronological multi-year trend deltas without inventing years", () => {
    const model = buildHistoricalSectionModel(twoYearRecords, 0.1869, "en");
    expect(model.trendPoints).toHaveLength(2);
    expect(model.trendPoints[0].admissionYear).toBe("2023/2024");
    expect(model.trendPoints[0].changeFromPrevious).toBeNull();
    expect(model.trendPoints[1].admissionYear).toBe("2024/2025");
    expect(model.trendPoints[1].changeFromPrevious).toBe(0.0051);
    expect(model.trendPoints[1].changeDirection).toBe("increase");
  });

  it("marks unverified historical records and missing source info explicitly", () => {
    const unverified: HistoricalRecordInput[] = [
      {
        admissionYear: "2024/2025",
        districtName: "AMPARA",
        historicalCutoff: 1.9514,
        rawCutoffValue: "1.9514",
        valueType: "NUMERIC",
        sourceHandbookTitle: null,
        sourcePageNumber: null,
        verificationStatus: "PENDING",
      },
    ];
    const model = buildHistoricalSectionModel(unverified, null, "en");
    expect(model.rows[0].isVerified).toBe(false);
    expect(model.rows[0].verificationLabel).toBe("Unverified");
    expect(model.rows[0].sourceHandbookTitle).toBe("Source not specified");
    expect(model.rows[0].sourcePageDisplay).toBe("Page not specified");
  });

  it("generates Tamil and Sinhala localized explanations and non-guarantee notices", () => {
    const taModel = buildHistoricalSectionModel(twoYearRecords, 0.1869, "ta");
    expect(taModel.primaryExplanation).toContain("0.1869");
    expect(taModel.primaryExplanation).toContain("குறைவாக உள்ளது");
    expect(taModel.nonGuaranteeNotice).toContain("உத்தரவாதம் அளிக்காது");

    const siModel = buildHistoricalSectionModel(twoYearRecords, 0.1869, "si");
    expect(siModel.primaryExplanation).toContain("0.1869");
    expect(siModel.primaryExplanation).toContain("අඩුය");
    expect(siModel.nonGuaranteeNotice).toContain("සහතික නොකරයි");
  });

  it("shows clear previous-year match summary clarifying current year is not yet published", () => {
    const metAll = buildHistoricalSectionModel(twoYearRecords, 2.0, "en");
    expect(metAll.previousYearsSummary.status).toBe("MET_ALL_PREVIOUS_YEARS");
    expect(metAll.previousYearsSummary.summaryText).toContain("Not for the current year");
    expect(metAll.previousYearsSummary.summaryText).toContain("2024/2025, 2023/2024");

    const metSome = buildHistoricalSectionModel(twoYearRecords, 1.948, "en");
    expect(metSome.previousYearsSummary.status).toBe("MET_SOME_PREVIOUS_YEARS");
    expect(metSome.previousYearsSummary.metYears).toEqual(["2023/2024"]);
    expect(metSome.previousYearsSummary.belowYears).toEqual(["2024/2025"]);

    const belowAll = buildHistoricalSectionModel(twoYearRecords, 0.1869, "en");
    expect(belowAll.previousYearsSummary.status).toBe("BELOW_ALL_PREVIOUS_YEARS");
    expect(belowAll.previousYearsSummary.summaryText).toContain("Not for the current year");
  });

  it("keeps eligibility strictly separate from Z-Score", () => {
    const res = evaluateProgrammeEligibility(
      {
        examinationYear: 2025,
        streamCode: "BIO",
        attemptNumber: 1,
        obtainedInSameSitting: true,
        commonGeneralMarks: 60,
        commonGeneralPreviousPass: false,
        englishGrade: "B",
        subjects: [
          { subjectCode: "BIO", subjectName: "Biology", grade: "S" },
          { subjectCode: "CHE", subjectName: "Chemistry", grade: "S" },
          { subjectCode: "PHY", subjectName: "Physics", grade: "S" },
        ],
      },
      "MEETS_GENERAL_MINIMUM_ELIGIBILITY",
      {
        ruleId: "med",
        ruleName: "Medicine",
        eligibleStreamCodes: ["BIO"],
        minPassesRequired: 3,
        minGeneralTestMarks: null,
        minEnglishGrade: null,
        requiresManualCheck: false,
        generalConditionNotes: null,
        originalConditionText: null,
        subjectRequirements: [
          {
            subjectCode: "BIO",
            subjectName: "Biology",
            minimumGrade: "C",
            requirementType: "MANDATORY",
            groupKey: null,
          },
        ],
        aptitudeRequirements: [],
      }
    );
    expect(res.status).toBe("NOT_ELIGIBLE");
    expect(ELIGIBILITY_STATUS_LABELS[res.status]).toBe("Not eligible");
  });
});
