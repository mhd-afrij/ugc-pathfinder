export type AlGradeValue = "A" | "B" | "C" | "S" | "F";

const GRADE_RANK: Record<AlGradeValue, number> = {
  A: 5,
  B: 4,
  C: 3,
  S: 2,
  F: 1,
};

export function gradeMeetsMinimum(actual: AlGradeValue, minimum: AlGradeValue): boolean {
  return GRADE_RANK[actual] >= GRADE_RANK[minimum];
}

export type EligibilityStatus =
  | "ELIGIBLE"
  | "NOT_ELIGIBLE"
  | "ADDITIONAL_REQUIREMENT"
  | "MANUAL_VERIFICATION_REQUIRED"
  | "INSUFFICIENT_INFORMATION";

export interface StudentEligibilityInput {
  streamCode: string | null;
  generalTestMarks: number | null;
  englishGrade: AlGradeValue | null;
  results: {
    subjectCode: string;
    subjectName: string;
    grade: AlGradeValue;
  }[];
}

export interface RuleSubjectRequirement {
  subjectCode: string;
  subjectName: string;
  minimumGrade: AlGradeValue;
  requirementType: "MANDATORY" | "ONE_OF_GROUP" | "OPTIONAL_BOOST";
  groupKey: string | null;
}

export interface RuleAptitudeRequirement {
  title: string;
  description: string;
  isPracticalTest: boolean;
}

export interface EligibilityRuleInput {
  ruleId: string;
  ruleName: string;
  allowedStreamCode: string | null;
  minPassesRequired: number;
  minGeneralTestMarks: number | null;
  minEnglishGrade: AlGradeValue | null;
  requiresManualCheck: boolean;
  generalConditionNotes: string | null;
  subjectRequirements: RuleSubjectRequirement[];
  aptitudeRequirements: RuleAptitudeRequirement[];
}

export interface EligibilityDecision {
  status: EligibilityStatus;
  reasons: string[];
  additionalRequirements: string[];
  ruleName: string;
}

export function evaluateEligibility(
  student: StudentEligibilityInput,
  rule: EligibilityRuleInput | null
): EligibilityDecision {
  if (!rule) {
    return {
      status: "MANUAL_VERIFICATION_REQUIRED",
      reasons: [
        "No published eligibility rule is configured for this programme yet. Please consult the official UGC Student Handbook.",
      ],
      additionalRequirements: [],
      ruleName: "Unconfigured Rule",
    };
  }

  if (!student.streamCode || student.results.length === 0) {
    return {
      status: "INSUFFICIENT_INFORMATION",
      reasons: [
        "Student A/L stream or subject grades are missing. Complete your A/L profile to run the eligibility check.",
      ],
      additionalRequirements: [],
      ruleName: rule.ruleName,
    };
  }

  const reasons: string[] = [];
  const additionalRequirements: string[] = [];
  let failed = false;
  let insufficient = false;

  // 1. Check A/L stream
  if (rule.allowedStreamCode && student.streamCode !== rule.allowedStreamCode) {
    failed = true;
    reasons.push(
      `Requires A/L stream ${rule.allowedStreamCode}, but student stream is ${student.streamCode}.`
    );
  } else if (rule.allowedStreamCode) {
    reasons.push(`A/L stream matches (${student.streamCode}).`);
  }

  // 2. Check minimum passes (grade S or above)
  const passingCount = student.results.filter((r) => gradeMeetsMinimum(r.grade, "S")).length;
  if (passingCount < rule.minPassesRequired) {
    failed = true;
    reasons.push(
      `Requires at least ${rule.minPassesRequired} A/L passes (S or above); found ${passingCount}.`
    );
  } else {
    reasons.push(`Passed ${passingCount} A/L subjects (minimum ${rule.minPassesRequired} required).`);
  }

  // 3. Check mandatory subject requirements
  const resultMap = new Map(student.results.map((r) => [r.subjectCode, r]));
  const mandatoryReqs = rule.subjectRequirements.filter((r) => r.requirementType === "MANDATORY");
  for (const req of mandatoryReqs) {
    const stuSub = resultMap.get(req.subjectCode);
    if (!stuSub) {
      failed = true;
      reasons.push(`Missing mandatory subject: ${req.subjectName} (${req.subjectCode}).`);
    } else if (!gradeMeetsMinimum(stuSub.grade, req.minimumGrade)) {
      failed = true;
      reasons.push(
        `${req.subjectName} grade ${stuSub.grade} is below required minimum grade ${req.minimumGrade}.`
      );
    } else {
      reasons.push(
        `Mandatory subject ${req.subjectName} (${stuSub.grade}) meets minimum ${req.minimumGrade}.`
      );
    }
  }

  // 4. Check ONE_OF_GROUP subject requirements
  const groupReqs = rule.subjectRequirements.filter((r) => r.requirementType === "ONE_OF_GROUP");
  const groups = new Map<string, RuleSubjectRequirement[]>();
  for (const req of groupReqs) {
    const key = req.groupKey || "DEFAULT_GROUP";
    const list = groups.get(key) ?? [];
    list.push(req);
    groups.set(key, list);
  }

  for (const [groupKey, options] of groups.entries()) {
    const matched = options.find((opt) => {
      const stuSub = resultMap.get(opt.subjectCode);
      return stuSub && gradeMeetsMinimum(stuSub.grade, opt.minimumGrade);
    });
    if (!matched) {
      failed = true;
      const optionLabels = options.map((o) => `${o.subjectName} (${o.minimumGrade}+)`).join(" OR ");
      reasons.push(`Subject group [${groupKey}] not satisfied. Requires one of: ${optionLabels}.`);
    } else {
      const stuSub = resultMap.get(matched.subjectCode)!;
      reasons.push(
        `Subject group [${groupKey}] satisfied via ${matched.subjectName} (${stuSub.grade}).`
      );
    }
  }

  // 5. General Common Test marks
  if (rule.minGeneralTestMarks !== null) {
    if (student.generalTestMarks === null) {
      insufficient = true;
      reasons.push(
        `Common General Test marks required (minimum ${rule.minGeneralTestMarks}), but not provided in profile.`
      );
    } else if (student.generalTestMarks < rule.minGeneralTestMarks) {
      failed = true;
      reasons.push(
        `Common General Test marks (${student.generalTestMarks}) are below required ${rule.minGeneralTestMarks}.`
      );
    } else {
      reasons.push(
        `Common General Test marks (${student.generalTestMarks}) meet minimum ${rule.minGeneralTestMarks}.`
      );
    }
  }

  // 6. General English grade
  if (rule.minEnglishGrade !== null) {
    if (!student.englishGrade) {
      insufficient = true;
      reasons.push(
        `General English grade required (minimum ${rule.minEnglishGrade}), but not provided in profile.`
      );
    } else if (!gradeMeetsMinimum(student.englishGrade, rule.minEnglishGrade)) {
      failed = true;
      reasons.push(
        `General English grade (${student.englishGrade}) is below required ${rule.minEnglishGrade}.`
      );
    } else {
      reasons.push(
        `General English grade (${student.englishGrade}) meets minimum ${rule.minEnglishGrade}.`
      );
    }
  }

  // 7. Aptitude / Practical Tests & General Conditions
  for (const apt of rule.aptitudeRequirements) {
    additionalRequirements.push(`${apt.title}: ${apt.description}`);
  }
  if (rule.generalConditionNotes) {
    additionalRequirements.push(rule.generalConditionNotes);
  }

  if (failed) {
    return {
      status: "NOT_ELIGIBLE",
      reasons,
      additionalRequirements,
      ruleName: rule.ruleName,
    };
  }

  if (insufficient) {
    return {
      status: "INSUFFICIENT_INFORMATION",
      reasons,
      additionalRequirements,
      ruleName: rule.ruleName,
    };
  }

  if (rule.requiresManualCheck) {
    return {
      status: "MANUAL_VERIFICATION_REQUIRED",
      reasons: [
        ...reasons,
        "This programme has special UGC combination conditions requiring manual verification against the official handbook.",
      ],
      additionalRequirements,
      ruleName: rule.ruleName,
    };
  }

  if (rule.aptitudeRequirements.length > 0) {
    return {
      status: "ADDITIONAL_REQUIREMENT",
      reasons: [
        ...reasons,
        "Subject requirements are met, but an aptitude or practical test is required by the university.",
      ],
      additionalRequirements,
      ruleName: rule.ruleName,
    };
  }

  return {
    status: "ELIGIBLE",
    reasons,
    additionalRequirements,
    ruleName: rule.ruleName,
  };
}
