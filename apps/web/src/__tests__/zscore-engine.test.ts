import { describe, expect, it } from "vitest";
import { compareStudentZScore } from "../lib/zscore-engine";

describe("Historical Z-Score Comparison Engine", () => {
  it("computes exact 4-decimal difference when student Z-Score >= historical cut-off", () => {
    const res = compareStudentZScore(
      2.4125,
      {
        admissionYear: "2023/2024",
        examinationYear: 2023,
        districtName: "COLOMBO",
        uniCode: "001A",
        valueType: "NUMERIC",
        cutoffZScore: 2.37,
        rawValue: "2.3700",
        isAllIslandMerit: false,
        hasAptitudeTest: false,
        sourceHandbookTitle: "UGC Student Handbook 2024/2025",
        sourcePageNumber: 179,
        verificationStatus: "VERIFIED",
      },
      { admissionYear: "2023/2024", districtName: "COLOMBO", uniCode: "001A" }
    );
    expect(res.status).toBe("ABOVE_OR_EQUAL_CUTOFF");
    expect(res.difference).toBe(0.0425);
  });

  it("computes negative difference when student Z-Score < historical cut-off", () => {
    const res = compareStudentZScore(
      1.85,
      {
        admissionYear: "2023/2024",
        examinationYear: 2023,
        districtName: "COLOMBO",
        uniCode: "008G",
        valueType: "NUMERIC",
        cutoffZScore: 2.0805,
        rawValue: "2.0805",
        isAllIslandMerit: false,
        hasAptitudeTest: false,
        sourceHandbookTitle: "UGC Student Handbook 2024/2025",
        sourcePageNumber: 180,
        verificationStatus: "VERIFIED",
      },
      { admissionYear: "2023/2024", districtName: "COLOMBO", uniCode: "008G" }
    );
    expect(res.status).toBe("BELOW_CUTOFF");
    expect(res.difference).toBe(-0.2305);
  });

  it("preserves NQC without treating it as zero", () => {
    const res = compareStudentZScore(
      1.5,
      {
        admissionYear: "2023/2024",
        examinationYear: 2023,
        districtName: "MULLAITIVU",
        uniCode: "001A",
        valueType: "NQC",
        cutoffZScore: null,
        rawValue: "NQC",
        isAllIslandMerit: false,
        hasAptitudeTest: false,
        sourceHandbookTitle: "UGC Student Handbook 2024/2025",
        sourcePageNumber: 179,
        verificationStatus: "VERIFIED",
      },
      { admissionYear: "2023/2024", districtName: "MULLAITIVU", uniCode: "001A" }
    );
    expect(res.status).toBe("NQC_NO_QUALIFIED_CANDIDATES");
    expect(res.difference).toBeNull();
  });

  it("returns NO_VERIFIED_DATA when record is null", () => {
    const res = compareStudentZScore(1.5, null, {
      admissionYear: "2025/2026",
      districtName: "COLOMBO",
      uniCode: "001A",
    });
    expect(res.status).toBe("NO_VERIFIED_DATA");
  });
});
