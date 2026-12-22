export type HistoricalComparisonStatus =
  | "ABOVE_OR_EQUAL_CUTOFF"
  | "BELOW_CUTOFF"
  | "NQC_NO_QUALIFIED_CANDIDATES"
  | "NOT_OFFERED"
  | "NO_VERIFIED_DATA";

export interface HistoricalCutoffInput {
  admissionYear: string;
  examinationYear: number | null;
  districtName: string;
  uniCode: string;
  valueType: "NUMERIC" | "NQC" | "NOT_OFFERED";
  cutoffZScore: number | null;
  rawValue: string;
  isAllIslandMerit: boolean;
  hasAptitudeTest: boolean;
  sourceHandbookTitle: string | null;
  sourcePageNumber: number | null;
  verificationStatus: string;
}

export interface ZScoreComparisonResult {
  admissionYear: string;
  examinationYear: number | null;
  districtName: string;
  uniCode: string;
  studentZScore: number;
  historicalCutoff: number | null;
  rawCutoffValue: string | null;
  difference: number | null;
  status: HistoricalComparisonStatus;
  isAllIslandMerit: boolean;
  hasAptitudeTest: boolean;
  sourceHandbookTitle: string | null;
  sourcePageNumber: number | null;
  verificationStatus: string | null;
}

/**
 * Pure historical Z-Score comparison.
 * Formula: Student Z-Score Difference = Student Z-Score - Historical Cut-off
 * Never computes or returns an admission probability.
 */
export function compareStudentZScore(
  studentZScore: number,
  record: HistoricalCutoffInput | null,
  context: { admissionYear: string; districtName: string; uniCode: string }
): ZScoreComparisonResult {
  if (!record) {
    return {
      admissionYear: context.admissionYear,
      examinationYear: null,
      districtName: context.districtName,
      uniCode: context.uniCode,
      studentZScore,
      historicalCutoff: null,
      rawCutoffValue: null,
      difference: null,
      status: "NO_VERIFIED_DATA",
      isAllIslandMerit: false,
      hasAptitudeTest: false,
      sourceHandbookTitle: null,
      sourcePageNumber: null,
      verificationStatus: null,
    };
  }

  if (record.valueType === "NQC") {
    return {
      admissionYear: record.admissionYear,
      examinationYear: record.examinationYear,
      districtName: record.districtName,
      uniCode: record.uniCode,
      studentZScore,
      historicalCutoff: null,
      rawCutoffValue: "NQC",
      difference: null,
      status: "NQC_NO_QUALIFIED_CANDIDATES",
      isAllIslandMerit: record.isAllIslandMerit,
      hasAptitudeTest: record.hasAptitudeTest,
      sourceHandbookTitle: record.sourceHandbookTitle,
      sourcePageNumber: record.sourcePageNumber,
      verificationStatus: record.verificationStatus,
    };
  }

  if (record.valueType === "NOT_OFFERED" || record.cutoffZScore === null) {
    return {
      admissionYear: record.admissionYear,
      examinationYear: record.examinationYear,
      districtName: record.districtName,
      uniCode: record.uniCode,
      studentZScore,
      historicalCutoff: null,
      rawCutoffValue: record.rawValue,
      difference: null,
      status: "NOT_OFFERED",
      isAllIslandMerit: record.isAllIslandMerit,
      hasAptitudeTest: record.hasAptitudeTest,
      sourceHandbookTitle: record.sourceHandbookTitle,
      sourcePageNumber: record.sourcePageNumber,
      verificationStatus: record.verificationStatus,
    };
  }

  const diff = Number((studentZScore - record.cutoffZScore).toFixed(4));
  return {
    admissionYear: record.admissionYear,
    examinationYear: record.examinationYear,
    districtName: record.districtName,
    uniCode: record.uniCode,
    studentZScore,
    historicalCutoff: record.cutoffZScore,
    rawCutoffValue: record.rawValue,
    difference: diff,
    status: diff >= 0 ? "ABOVE_OR_EQUAL_CUTOFF" : "BELOW_CUTOFF",
    isAllIslandMerit: record.isAllIslandMerit,
    hasAptitudeTest: record.hasAptitudeTest,
    sourceHandbookTitle: record.sourceHandbookTitle,
    sourcePageNumber: record.sourcePageNumber,
    verificationStatus: record.verificationStatus,
  };
}
