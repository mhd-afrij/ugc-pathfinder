import { AlGradeValue, gradeMeetsMinimum } from "./eligibility-engine";

export type GeneralEligibilityStatus =
  | "MEETS_GENERAL_MINIMUM_ELIGIBILITY"
  | "DOES_NOT_MEET_GENERAL_MINIMUM_ELIGIBILITY"
  | "ADDITIONAL_VERIFICATION_REQUIRED"
  | "INSUFFICIENT_INFORMATION";

export type ProgrammeEligibilityStatus =
  | "ELIGIBLE_TO_APPLY"
  | "NOT_ELIGIBLE"
  | "ADDITIONAL_REQUIREMENT"
  | "APTITUDE_TEST_REQUIRED"
  | "MANUAL_VERIFICATION_REQUIRED"
  | "INSUFFICIENT_INFORMATION";

export interface GeneralRuleConfig {
  admissionYear: string;
  minSubjectsRequired: number;
  minSubjectGrade: AlGradeValue;
  requireSameSitting: boolean;
  maxAttemptsAllowed: number;
  minCommonGeneralMarks: number;
  allowPriorCommonGeneral: boolean;
  officialRuleText: string;
  sourceHandbookTitle: string | null;
  sourcePageNumber: number | null;
}

export interface ThreeSStudentInput {
  examinationYear: number | null;
  streamCode: string | null;
  attemptNumber: number | null;
  obtainedInSameSitting: boolean | null;
  commonGeneralMarks: number | null;
  commonGeneralPreviousPass: boolean;
  englishGrade: AlGradeValue | null;
  subjects: {
    subjectCode: string;
    subjectName: string;
    grade: AlGradeValue;
  }[];
}

export interface GeneralEligibilityResult {
  status: GeneralEligibilityStatus;
  reasons: string[];
  admissionYear: string;
  sourceHandbookTitle: string | null;
  sourcePageNumber: number | null;
}

export function evaluateGeneralEligibility(
  student: ThreeSStudentInput,
  rule: GeneralRuleConfig
): GeneralEligibilityResult {
  const reasons: string[] = [];

  if (
    !student.examinationYear ||
    !student.streamCode ||
    student.subjects.length < rule.minSubjectsRequired
  ) {
    return {
      status: "INSUFFICIENT_INFORMATION",
      reasons: [
        `Please provide your A/L examination year, stream, and all ${rule.minSubjectsRequired} A/L subject grades.`,
      ],
      admissionYear: rule.admissionYear,
      sourceHandbookTitle: rule.sourceHandbookTitle,
      sourcePageNumber: rule.sourcePageNumber,
    };
  }

  let failed = false;
  let needsVerification = false;
  let insufficient = false;

  // 1. Check 3 subjects with minimum grade S
  const passingSubjects = student.subjects.filter((s) =>
    gradeMeetsMinimum(s.grade, rule.minSubjectGrade)
  );
  if (passingSubjects.length < rule.minSubjectsRequired) {
    failed = true;
    reasons.push(
      `Requires at least ${rule.minSubjectsRequired} approved subjects with grade '${rule.minSubjectGrade}' or above; found ${passingSubjects.length}.`
    );
  } else {
    reasons.push(
      `Obtained '${rule.minSubjectGrade}' or above in ${passingSubjects.length} A/L subjects.`
    );
  }

  // 2. Check same sitting requirement
  if (rule.requireSameSitting) {
    if (student.obtainedInSameSitting === null) {
      insufficient = true;
      reasons.push("Missing confirmation of whether all three passes were obtained in one sitting.");
    } else if (!student.obtainedInSameSitting) {
      failed = true;
      reasons.push("All three A/L passes must be obtained in one sitting (single examination attempt).");
    } else {
      reasons.push("All three A/L passes were obtained in one sitting.");
    }
  }

  // 3. Check maximum attempts allowed (3 attempts)
  if (student.attemptNumber === null) {
    insufficient = true;
    reasons.push("Examination attempt number (1, 2, or 3) is required.");
  } else if (student.attemptNumber > rule.maxAttemptsAllowed) {
    failed = true;
    reasons.push(
      `Attempt #${student.attemptNumber} exceeds the UGC maximum of ${rule.maxAttemptsAllowed} attempts for university admission.`
    );
  } else if (student.attemptNumber < 1) {
    failed = true;
    reasons.push("Attempt number must be at least 1.");
  } else {
    reasons.push(`Attempt #${student.attemptNumber} is within the maximum ${rule.maxAttemptsAllowed} allowed attempts.`);
  }

  // 4. Check Common General Paper >= 30% (with prior attempt exception)
  if (student.commonGeneralMarks === null && !student.commonGeneralPreviousPass) {
    insufficient = true;
    reasons.push(
      `Common General Paper result (minimum ${rule.minCommonGeneralMarks}%) is required under Section 1.2(b).`
    );
  } else if (
    student.commonGeneralMarks !== null &&
    student.commonGeneralMarks >= rule.minCommonGeneralMarks
  ) {
    reasons.push(
      `Common General Paper mark (${student.commonGeneralMarks}%) meets the minimum ${rule.minCommonGeneralMarks}% requirement.`
    );
  } else if (rule.allowPriorCommonGeneral && student.commonGeneralPreviousPass) {
    needsVerification = true;
    reasons.push(
      `Candidate indicated >= ${rule.minCommonGeneralMarks}% in Common General Paper in a previous attempt within the 3 allowed attempts (requires official certificate verification).`
    );
  } else {
    failed = true;
    reasons.push(
      `Common General Paper mark (${student.commonGeneralMarks ?? 0}%) is below the required ${rule.minCommonGeneralMarks}%.`
    );
  }

  let status: GeneralEligibilityStatus = "MEETS_GENERAL_MINIMUM_ELIGIBILITY";
  if (failed) {
    status = "DOES_NOT_MEET_GENERAL_MINIMUM_ELIGIBILITY";
  } else if (insufficient) {
    status = "INSUFFICIENT_INFORMATION";
  } else if (needsVerification) {
    status = "ADDITIONAL_VERIFICATION_REQUIRED";
  }

  return {
    status,
    reasons,
    admissionYear: rule.admissionYear,
    sourceHandbookTitle: rule.sourceHandbookTitle,
    sourcePageNumber: rule.sourcePageNumber,
  };
}

export interface ProgrammeRuleConfig {
  ruleId: string;
  ruleName: string;
  eligibleStreamCodes: string[];
  minPassesRequired: number;
  minGeneralTestMarks: number | null;
  minEnglishGrade: AlGradeValue | null;
  requiresManualCheck: boolean;
  generalConditionNotes: string | null;
  originalConditionText: string | null;
  subjectRequirements: {
    subjectCode: string;
    subjectName: string;
    minimumGrade: AlGradeValue;
    requirementType: "MANDATORY" | "ONE_OF_GROUP" | "OPTIONAL_BOOST";
    groupKey: string | null;
  }[];
  aptitudeRequirements: {
    title: string;
    description: string;
    isPracticalTest: boolean;
  }[];
}

export interface ProgrammeEligibilityResult {
  status: ProgrammeEligibilityStatus;
  reasons: string[];
  additionalRequirements: string[];
}

export function evaluateProgrammeEligibility(
  student: ThreeSStudentInput,
  generalStatus: GeneralEligibilityStatus,
  rule: ProgrammeRuleConfig | null
): ProgrammeEligibilityResult {
  if (!rule) {
    return {
      status: "MANUAL_VERIFICATION_REQUIRED",
      reasons: [
        "No verified 2025/2026 programme-specific rule is configured in the system yet. Verify against the official UGC Student Handbook.",
      ],
      additionalRequirements: [],
    };
  }

  if (!student.streamCode || student.subjects.length === 0) {
    return {
      status: "INSUFFICIENT_INFORMATION",
      reasons: ["Student A/L stream or subjects are missing."],
      additionalRequirements: [],
    };
  }

  const reasons: string[] = [];
  const additionalRequirements: string[] = [];
  let failed = false;
  let insufficient = false;
  let hasAdditional = false;

  if (generalStatus === "DOES_NOT_MEET_GENERAL_MINIMUM_ELIGIBILITY") {
    failed = true;
    reasons.push("General university admission minimum requirements are not met.");
  }

  // 1. Stream check (supports multi-stream programmes)
  if (
    rule.eligibleStreamCodes.length > 0 &&
    !rule.eligibleStreamCodes.includes(student.streamCode)
  ) {
    failed = true;
    reasons.push(
      `Requires A/L stream in [${rule.eligibleStreamCodes.join(", ")}], but student stream is ${student.streamCode}.`
    );
  } else if (rule.eligibleStreamCodes.length > 0) {
    reasons.push(`A/L stream (${student.streamCode}) is accepted for this programme.`);
  }

  // 2. Subject requirements
  const resultMap = new Map(student.subjects.map((s) => [s.subjectCode, s]));
  const mandatoryReqs = rule.subjectRequirements.filter((r) => r.requirementType === "MANDATORY");
  for (const req of mandatoryReqs) {
    const stuSub = resultMap.get(req.subjectCode);
    if (!stuSub) {
      failed = true;
      reasons.push(`Missing required subject: ${req.subjectName}.`);
    } else if (!gradeMeetsMinimum(stuSub.grade, req.minimumGrade)) {
      failed = true;
      reasons.push(
        `${req.subjectName} grade '${stuSub.grade}' does not meet required minimum '${req.minimumGrade}'.`
      );
    } else {
      reasons.push(`${req.subjectName} ('${stuSub.grade}') meets minimum '${req.minimumGrade}'.`);
    }
  }

  // 3. ONE_OF_GROUP requirements
  const groupReqs = rule.subjectRequirements.filter((r) => r.requirementType === "ONE_OF_GROUP");
  const groups = new Map<string, typeof groupReqs>();
  for (const req of groupReqs) {
    const key = req.groupKey || "GROUP";
    const arr = groups.get(key) ?? [];
    arr.push(req);
    groups.set(key, arr);
  }
  for (const [groupKey, opts] of groups.entries()) {
    const matched = opts.find((o) => {
      const stu = resultMap.get(o.subjectCode);
      return stu && gradeMeetsMinimum(stu.grade, o.minimumGrade);
    });
    if (!matched) {
      failed = true;
      reasons.push(
        `Subject group [${groupKey}] requires one of: ${opts
          .map((o) => `${o.subjectName} (${o.minimumGrade}+)`)
          .join(" OR ")}.`
      );
    } else {
      reasons.push(`Subject group [${groupKey}] satisfied via ${matched.subjectName}.`);
    }
  }

  // 4. General English requirement
  if (rule.minEnglishGrade) {
    if (!student.englishGrade) {
      hasAdditional = true;
      additionalRequirements.push(
        `Minimum General English grade '${rule.minEnglishGrade}' (or O/L English credit where permitted) is required.`
      );
    } else if (!gradeMeetsMinimum(student.englishGrade, rule.minEnglishGrade)) {
      failed = true;
      reasons.push(
        `General English grade '${student.englishGrade}' is below required '${rule.minEnglishGrade}'.`
      );
    } else {
      reasons.push(`General English grade '${student.englishGrade}' meets requirement.`);
    }
  }

  // 5. General Common Paper override if higher than 30
  if (rule.minGeneralTestMarks !== null) {
    if (student.commonGeneralMarks === null) {
      insufficient = true;
      reasons.push(`Requires Common General Paper >= ${rule.minGeneralTestMarks}%.`);
    } else if (student.commonGeneralMarks < rule.minGeneralTestMarks) {
      failed = true;
      reasons.push(
        `Common General Paper (${student.commonGeneralMarks}%) is below programme requirement (${rule.minGeneralTestMarks}%).`
      );
    }
  }

  // 6. Aptitude / Practical Tests
  for (const apt of rule.aptitudeRequirements) {
    additionalRequirements.push(`${apt.title}: ${apt.description}`);
  }
  if (rule.generalConditionNotes) {
    additionalRequirements.push(rule.generalConditionNotes);
  }

  if (failed) {
    return { status: "NOT_ELIGIBLE", reasons, additionalRequirements };
  }
  if (insufficient) {
    return { status: "INSUFFICIENT_INFORMATION", reasons, additionalRequirements };
  }
  if (rule.requiresManualCheck) {
    return {
      status: "MANUAL_VERIFICATION_REQUIRED",
      reasons: [...reasons, "Requires manual verification against official 2025/2026 UGC handbook."],
      additionalRequirements,
    };
  }
  if (rule.aptitudeRequirements.length > 0) {
    return {
      status: "APTITUDE_TEST_REQUIRED",
      reasons: [...reasons, "Subject requirements met; Aptitude/Practical test is required."],
      additionalRequirements,
    };
  }
  if (hasAdditional) {
    return {
      status: "ADDITIONAL_REQUIREMENT",
      reasons: [...reasons, "Additional subject/language condition must be verified."],
      additionalRequirements,
    };
  }

  return {
    status: "ELIGIBLE_TO_APPLY",
    reasons,
    additionalRequirements,
  };
}
