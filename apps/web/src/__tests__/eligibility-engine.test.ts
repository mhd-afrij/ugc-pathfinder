import { describe, expect, it } from "vitest";
import { evaluateEligibility, EligibilityRuleInput } from "../lib/eligibility-engine";

const medicineRule: EligibilityRuleInput = {
  ruleId: "rule-med",
  ruleName: "Medicine Standard UGC Rule",
  allowedStreamCode: "BIO",
  minPassesRequired: 3,
  minGeneralTestMarks: null,
  minEnglishGrade: null,
  requiresManualCheck: false,
  generalConditionNotes: "Minimum C in Biology and Chemistry, S in Physics.",
  subjectRequirements: [
    { subjectCode: "BIO", subjectName: "Biology", minimumGrade: "C", requirementType: "MANDATORY", groupKey: null },
    { subjectCode: "CHE", subjectName: "Chemistry", minimumGrade: "C", requirementType: "MANDATORY", groupKey: null },
    { subjectCode: "PHY", subjectName: "Physics", minimumGrade: "S", requirementType: "MANDATORY", groupKey: null },
  ],
  aptitudeRequirements: [],
};

describe("Eligibility Engine", () => {
  it("marks student ELIGIBLE when stream and all subject grades meet minimums", () => {
    const res = evaluateEligibility(
      {
        streamCode: "BIO",
        generalTestMarks: 65,
        englishGrade: "B",
        results: [
          { subjectCode: "BIO", subjectName: "Biology", grade: "A" },
          { subjectCode: "CHE", subjectName: "Chemistry", grade: "B" },
          { subjectCode: "PHY", subjectName: "Physics", grade: "S" },
        ],
      },
      medicineRule
    );
    expect(res.status).toBe("ELIGIBLE");
  });

  it("marks student NOT_ELIGIBLE when mandatory subject grade is below minimum", () => {
    const res = evaluateEligibility(
      {
        streamCode: "BIO",
        generalTestMarks: 65,
        englishGrade: "B",
        results: [
          { subjectCode: "BIO", subjectName: "Biology", grade: "S" },
          { subjectCode: "CHE", subjectName: "Chemistry", grade: "B" },
          { subjectCode: "PHY", subjectName: "Physics", grade: "C" },
        ],
      },
      medicineRule
    );
    expect(res.status).toBe("NOT_ELIGIBLE");
    expect(res.reasons.some((r) => r.includes("below required minimum grade C"))).toBe(true);
  });

  it("marks student ADDITIONAL_REQUIREMENT when aptitude test is required", () => {
    const res = evaluateEligibility(
      {
        streamCode: "ART",
        generalTestMarks: null,
        englishGrade: "B",
        results: [
          { subjectCode: "POL", subjectName: "Political Science", grade: "B" },
          { subjectCode: "GEO", subjectName: "Geography", grade: "C" },
          { subjectCode: "HIS", subjectName: "History", grade: "C" },
        ],
      },
      {
        ...medicineRule,
        allowedStreamCode: "ART",
        subjectRequirements: [],
        aptitudeRequirements: [
          { title: "Mass Media Aptitude Test", description: "Must pass aptitude test", isPracticalTest: true },
        ],
      }
    );
    expect(res.status).toBe("ADDITIONAL_REQUIREMENT");
  });

  it("marks INSUFFICIENT_INFORMATION when student profile has no subjects", () => {
    const res = evaluateEligibility(
      { streamCode: null, generalTestMarks: null, englishGrade: null, results: [] },
      medicineRule
    );
    expect(res.status).toBe("INSUFFICIENT_INFORMATION");
  });

  it("marks MANUAL_VERIFICATION_REQUIRED when rule is null", () => {
    const res = evaluateEligibility(
      { streamCode: "BIO", generalTestMarks: null, englishGrade: null, results: [] },
      null
    );
    expect(res.status).toBe("MANUAL_VERIFICATION_REQUIRED");
  });
});
