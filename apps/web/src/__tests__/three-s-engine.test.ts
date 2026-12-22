import { describe, expect, it } from "vitest";
import {
  evaluateGeneralEligibility,
  evaluateProgrammeEligibility,
  GeneralRuleConfig,
  ProgrammeRuleConfig,
  ThreeSStudentInput,
} from "../lib/three-s-engine";
import { compareStudentZScore } from "../lib/zscore-engine";

const rule2025: GeneralRuleConfig = {
  admissionYear: "2025/2026",
  minSubjectsRequired: 3,
  minSubjectGrade: "S",
  requireSameSitting: true,
  maxAttemptsAllowed: 3,
  minCommonGeneralMarks: 30,
  allowPriorCommonGeneral: true,
  officialRuleText: "Section 1.2 Minimum requirements for university admission",
  sourceHandbookTitle: "UGC Student Handbook 2025/2026",
  sourcePageNumber: 16,
};

const medicineRule: ProgrammeRuleConfig = {
  ruleId: "med-2025",
  ruleName: "Medicine Standard UGC Rule",
  eligibleStreamCodes: ["BIO"],
  minPassesRequired: 3,
  minGeneralTestMarks: null,
  minEnglishGrade: null,
  requiresManualCheck: false,
  generalConditionNotes: "Minimum C in Biology and Chemistry, S in Physics.",
  originalConditionText: null,
  subjectRequirements: [
    { subjectCode: "BIO", subjectName: "Biology", minimumGrade: "C", requirementType: "MANDATORY", groupKey: null },
    { subjectCode: "CHE", subjectName: "Chemistry", minimumGrade: "C", requirementType: "MANDATORY", groupKey: null },
    { subjectCode: "PHY", subjectName: "Physics", minimumGrade: "S", requirementType: "MANDATORY", groupKey: null },
  ],
  aptitudeRequirements: [],
};

const bioSciRule: ProgrammeRuleConfig = {
  ruleId: "biosci-2025",
  ruleName: "Biological Science Standard UGC Rule",
  eligibleStreamCodes: ["BIO"],
  minPassesRequired: 3,
  minGeneralTestMarks: null,
  minEnglishGrade: null,
  requiresManualCheck: false,
  generalConditionNotes: "Biology and Chemistry required with a third approved Science subject.",
  originalConditionText: null,
  subjectRequirements: [
    { subjectCode: "BIO", subjectName: "Biology", minimumGrade: "S", requirementType: "MANDATORY", groupKey: null },
    { subjectCode: "CHE", subjectName: "Chemistry", minimumGrade: "S", requirementType: "MANDATORY", groupKey: null },
  ],
  aptitudeRequirements: [],
};

const base3SStudent: ThreeSStudentInput = {
  examinationYear: 2025,
  streamCode: "BIO",
  attemptNumber: 1,
  obtainedInSameSitting: true,
  commonGeneralMarks: 45,
  commonGeneralPreviousPass: false,
  englishGrade: "C",
  subjects: [
    { subjectCode: "BIO", subjectName: "Biology", grade: "S" },
    { subjectCode: "CHE", subjectName: "Chemistry", grade: "S" },
    { subjectCode: "PHY", subjectName: "Physics", grade: "S" },
  ],
};

describe("2025/2026 3S General & Programme Eligibility Engines", () => {
  it("meets general minimum eligibility with 3 S passes in 1 sitting, attempt 1, Common General >= 30%", () => {
    const gen = evaluateGeneralEligibility(base3SStudent, rule2025);
    expect(gen.status).toBe("MEETS_GENERAL_MINIMUM_ELIGIBILITY");
  });

  it("rejects 4th attempt under UGC 3-attempt limit", () => {
    const gen = evaluateGeneralEligibility({ ...base3SStudent, attemptNumber: 4 }, rule2025);
    expect(gen.status).toBe("DOES_NOT_MEET_GENERAL_MINIMUM_ELIGIBILITY");
  });

  it("rejects results not obtained in the same sitting", () => {
    const gen = evaluateGeneralEligibility({ ...base3SStudent, obtainedInSameSitting: false }, rule2025);
    expect(gen.status).toBe("DOES_NOT_MEET_GENERAL_MINIMUM_ELIGIBILITY");
  });

  it("rejects Common General Paper < 30% without prior pass exception", () => {
    const gen = evaluateGeneralEligibility(
      { ...base3SStudent, commonGeneralMarks: 25, commonGeneralPreviousPass: false },
      rule2025
    );
    expect(gen.status).toBe("DOES_NOT_MEET_GENERAL_MINIMUM_ELIGIBILITY");
  });

  it("flags ADDITIONAL_VERIFICATION_REQUIRED when Common General Paper passed in prior attempt", () => {
    const gen = evaluateGeneralEligibility(
      { ...base3SStudent, attemptNumber: 2, commonGeneralMarks: 22, commonGeneralPreviousPass: true },
      rule2025
    );
    expect(gen.status).toBe("ADDITIONAL_VERIFICATION_REQUIRED");
  });

  it("returns INSUFFICIENT_INFORMATION when student subjects are missing", () => {
    const gen = evaluateGeneralEligibility({ ...base3SStudent, subjects: [] }, rule2025);
    expect(gen.status).toBe("INSUFFICIENT_INFORMATION");
  });

  it("does NOT label Medicine eligible for 3 S passes (requires C in BIO & CHE), while Biological Science IS eligible", () => {
    const gen = evaluateGeneralEligibility(base3SStudent, rule2025);
    const med = evaluateProgrammeEligibility(base3SStudent, gen.status, medicineRule);
    const bioSci = evaluateProgrammeEligibility(base3SStudent, gen.status, bioSciRule);

    expect(med.status).toBe("NOT_ELIGIBLE");
    expect(bioSci.status).toBe("ELIGIBLE_TO_APPLY");
  });

  it("rejects mismatched A/L stream", () => {
    const gen = evaluateGeneralEligibility(base3SStudent, rule2025);
    const engRule: ProgrammeRuleConfig = {
      ...bioSciRule,
      eligibleStreamCodes: ["PHY"],
      subjectRequirements: [],
    };
    const res = evaluateProgrammeEligibility(base3SStudent, gen.status, engRule);
    expect(res.status).toBe("NOT_ELIGIBLE");
  });

  it("returns APTITUDE_TEST_REQUIRED when programme has aptitude/practical test", () => {
    const gen = evaluateGeneralEligibility(base3SStudent, rule2025);
    const aptRule: ProgrammeRuleConfig = {
      ...bioSciRule,
      aptitudeRequirements: [
        { title: "Aptitude Test", description: "Must pass aptitude test", isPracticalTest: true },
      ],
    };
    const res = evaluateProgrammeEligibility(base3SStudent, gen.status, aptRule);
    expect(res.status).toBe("APTITUDE_TEST_REQUIRED");
  });

  it("compares optional Z-Score against historical cut-offs and handles missing records", () => {
    const withData = compareStudentZScore(
      1.65,
      {
        admissionYear: "2024/2025",
        examinationYear: 2024,
        districtName: "COLOMBO",
        uniCode: "006A",
        valueType: "NUMERIC",
        cutoffZScore: 1.5978,
        rawValue: "1.5978",
        isAllIslandMerit: false,
        hasAptitudeTest: false,
        sourceHandbookTitle: "UGC Student Handbook 2025/2026",
        sourcePageNumber: 181,
        verificationStatus: "VERIFIED",
      },
      { admissionYear: "2024/2025", districtName: "COLOMBO", uniCode: "006A" }
    );
    expect(withData.difference).toBe(0.0522);

    const missing = compareStudentZScore(1.65, null, {
      admissionYear: "2024/2025",
      districtName: "COLOMBO",
      uniCode: "999X",
    });
    expect(missing.status).toBe("NO_VERIFIED_DATA");
  });
});
