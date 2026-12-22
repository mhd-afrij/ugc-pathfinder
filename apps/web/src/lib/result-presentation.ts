import { Locale } from "./i18n";
import { ProgrammeEligibilityStatus } from "./three-s-engine";

export const ELIGIBILITY_STATUS_LABELS: Record<ProgrammeEligibilityStatus, string> = {
  ELIGIBLE_TO_APPLY: "Eligible to apply",
  NOT_ELIGIBLE: "Not eligible",
  ADDITIONAL_REQUIREMENT: "Additional requirement",
  APTITUDE_TEST_REQUIRED: "Additional requirement",
  MANUAL_VERIFICATION_REQUIRED: "Manual verification required",
  INSUFFICIENT_INFORMATION: "Manual verification required",
};

export type ComparisonStatusLabel =
  | "Above historical cut-off"
  | "Below historical cut-off"
  | "Equal to historical cut-off"
  | "No historical data available"
  | "Student Z-Score not provided";

export interface HistoricalRecordInput {
  admissionYear: string;
  districtName: string;
  historicalCutoff: number | null;
  rawCutoffValue: string | null;
  valueType?: string;
  sourceHandbookTitle: string | null;
  sourcePageNumber: number | null;
  verificationStatus: string | null;
}

export interface FormattedHistoricalRow {
  admissionYear: string;
  districtName: string;
  historicalCutoffDisplay: string;
  numericCutoff: number | null;
  studentZScoreDisplay: string;
  verificationLabel: string;
  isVerified: boolean;
  sourceHandbookTitle: string;
  sourcePageDisplay: string;
  difference: number | null;
  differenceDisplay: string;
  comparisonStatus: ComparisonStatusLabel;
  explanationText: string;
}

export interface TrendYearPoint {
  admissionYear: string;
  cutoff: number;
  changeFromPrevious: number | null;
  changeDirection: "increase" | "decrease" | "unchanged" | null;
}

export type PreviousYearsSummaryStatus =
  | "MET_ALL_PREVIOUS_YEARS"
  | "MET_SOME_PREVIOUS_YEARS"
  | "BELOW_ALL_PREVIOUS_YEARS"
  | "NO_ZSCORE"
  | "NO_DATA";

export interface PreviousYearsSummary {
  status: PreviousYearsSummaryStatus;
  badgeLabel: string;
  summaryText: string;
  metYears: string[];
  belowYears: string[];
}

export interface HistoricalSectionModel {
  hasStudentZScore: boolean;
  studentZScore: number | null;
  studentZScoreDisplay: string;
  showComparisonGraph: boolean;
  rows: FormattedHistoricalRow[];
  trendPoints: TrendYearPoint[];
  previousYearsSummary: PreviousYearsSummary;
  primaryExplanation: string | null;
  nonGuaranteeNotice: string;
  emptyMessage: string | null;
  promptToEnterZScore: string | null;
}

const NON_GUARANTEE_NOTICE: Record<Locale, string> = {
  en: "Historical cut-off comparisons do not guarantee future university admission. Actual selection depends on the applicable UGC admission rules, student preferences, available places, district quotas, and that year's applicant results.",
  ta: "வரலாற்று வெட்டுப்புள்ளி ஒப்பீடுகள் எதிர்கால பல்கலைக்கழக அனுமதிக்கு உத்தரவாதம் அளிக்காது. இறுதித் தெரிவு UGC அனுமதி விதிகள், மாணவர் விருப்பங்கள், கிடைக்கும் இடங்கள் மற்றும் அந்த ஆண்டின் விண்ணப்பதாரர் முடிவுகளைப் பொறுத்தது.",
  si: "ඓතිහාසික කඩඉම් ලකුණු සැසඳීම් අනාගත විශ්වවිද්‍යාල ප්‍රවේශය සහතික නොකරයි. අවසන් තේරීම UGC ප්‍රවේශ නීති, ශිෂ්‍ය මනාප, පවතින ස්ථාන, දිස්ත්‍රික් කෝටා සහ එම වසරේ අයදුම්කරුවන්ගේ ප්‍රතිඵල මත රඳා පවතී.",
};

const ENTER_ZSCORE_PROMPT: Record<Locale, string> = {
  en: "Enter your official Z-Score to view historical comparisons.",
  ta: "வரலாற்று ஒப்பீடுகளைக் காண உங்கள் உத்தியோகபூர்வ Z-புள்ளியை உள்ளிடவும்.",
  si: "ඓතිහාසික සැසඳීම් බැලීමට ඔබේ නිල Z-ලකුණ ඇතුළත් කරන්න.",
};

export function formatZScore(val: number): string {
  return val.toFixed(4);
}

export function buildLocalizedExplanation(
  locale: Locale,
  params: {
    studentZScore: number;
    admissionYear: string;
    districtName: string;
    historicalCutoff: number;
    difference: number;
  }
): string {
  const sZ = formatZScore(params.studentZScore);
  const cZ = formatZScore(params.historicalCutoff);
  const absDiff = formatZScore(Math.abs(params.difference));

  if (locale === "ta") {
    if (params.difference > 0) {
      return `உங்கள் Z-புள்ளி ${sZ}. ${params.districtName} மாவட்டத்தில் ${params.admissionYear} ஆம் ஆண்டிற்கான வரலாற்று வெட்டுப்புள்ளி ${cZ} ஆகும். உங்கள் புள்ளி அந்த வரலாற்று வெட்டுப்புள்ளியை விட ${absDiff} அதிகமாக உள்ளது.`;
    }
    if (params.difference < 0) {
      return `உங்கள் Z-புள்ளி ${sZ}. ${params.districtName} மாவட்டத்தில் ${params.admissionYear} ஆம் ஆண்டிற்கான வரலாற்று வெட்டுப்புள்ளி ${cZ} ஆகும். உங்கள் புள்ளி அந்த வரலாற்று வெட்டுப்புள்ளியை விட ${absDiff} குறைவாக உள்ளது.`;
    }
    return `உங்கள் Z-புள்ளி ${sZ}. ${params.districtName} மாவட்டத்தில் ${params.admissionYear} ஆம் ஆண்டிற்கான வரலாற்று வெட்டுப்புள்ளி ${cZ} ஆகும். உங்கள் புள்ளி அந்த வெட்டுப்புள்ளிக்குச் சமமாக உள்ளது.`;
  }

  if (locale === "si") {
    if (params.difference > 0) {
      return `ඔබේ Z-ලකුණ ${sZ} වේ. ${params.districtName} දිස්ත්‍රික්කයේ ${params.admissionYear} ඓතිහාසික කඩඉම් ලකුණ ${cZ} විය. ඔබේ ලකුණ එම කඩඉම් ලකුණට වඩා ${absDiff} කින් වැඩිය.`;
    }
    if (params.difference < 0) {
      return `ඔබේ Z-ලකුණ ${sZ} වේ. ${params.districtName} දිස්ත්‍රික්කයේ ${params.admissionYear} ඓතිහාසික කඩඉම් ලකුණ ${cZ} විය. ඔබේ ලකුණ එම කඩඉම් ලකුණට වඩා ${absDiff} කින් අඩුය.`;
    }
    return `ඔබේ Z-ලකුණ ${sZ} වේ. ${params.districtName} දිස්ත්‍රික්කයේ ${params.admissionYear} ඓතිහාසික කඩඉම් ලකුණ ${cZ} විය. ඔබේ ලකුණ එම කඩඉම් ලකුණට සමාන වේ.`;
  }

  if (params.difference > 0) {
    return `Your Z-Score is ${sZ}. The ${params.admissionYear} historical cut-off for this programme in ${params.districtName} was ${cZ}. Your score is ${absDiff} higher than that historical cut-off.`;
  }
  if (params.difference < 0) {
    return `Your Z-Score is ${sZ}. The ${params.admissionYear} historical cut-off for this programme in ${params.districtName} was ${cZ}. Your score is ${absDiff} lower than that historical cut-off.`;
  }
  return `Your Z-Score is ${sZ}. The ${params.admissionYear} historical cut-off for this programme in ${params.districtName} was ${cZ}. Your score is equal to that historical cut-off.`;
}

export function buildPreviousYearsSummary(
  rows: FormattedHistoricalRow[],
  studentZScore: number | null,
  locale: Locale
): PreviousYearsSummary {
  if (studentZScore === null || Number.isNaN(studentZScore)) {
    const label =
      locale === "ta"
        ? "நடப்பு ஆண்டு வெட்டுப்புள்ளி இன்னும் வெளியிடப்படவில்லை"
        : locale === "si"
        ? "මෙම වසරේ කඩඉම් ලකුණු තවම නිකුත් කර නැත"
        : "Current-year cut-offs not yet published";
    const text =
      locale === "ta"
        ? "நடப்பு ஆண்டுக்கான வெட்டுப்புள்ளிகள் இன்னும் வெளியிடப்படவில்லை. கடந்த ஆண்டுகளின் வெட்டுப்புள்ளிகளுடன் ஒப்பிட உங்கள் Z-புள்ளியை உள்ளிடவும்."
        : locale === "si"
        ? "මෙම වසරේ කඩඉම් ලකුණු තවම ප්‍රකාශයට පත් කර නැත. පසුගිය වසරවල කඩඉම් ලකුණු සමඟ සැසඳීමට ඔබේ Z-ලකුණ ඇතුළත් කරන්න."
        : "Cut-off marks for the current admission cycle are not yet published. Enter your official Z-Score to check how it compares with previous years' verified cut-offs.";
    return { status: "NO_ZSCORE", badgeLabel: label, summaryText: text, metYears: [], belowYears: [] };
  }

  const comparable = rows.filter((r) => r.numericCutoff !== null && r.difference !== null);
  if (comparable.length === 0) {
    return {
      status: "NO_DATA",
      badgeLabel:
        locale === "ta"
          ? "கடந்த ஆண்டு தரவு இல்லை"
          : locale === "si"
          ? "පසුගිය වසරේ දත්ත නොමැත"
          : "No previous-year numeric data",
      summaryText:
        locale === "ta"
          ? "நடப்பு ஆண்டு வெட்டுப்புள்ளி வெளியிடப்படவில்லை; இந்த மாவட்டத்திற்கு கடந்த ஆண்டு எண் வெட்டுப்புள்ளி தரவு இல்லை."
          : locale === "si"
          ? "මෙම වසරේ කඩඉම් ලකුණු නොමැති අතර, මෙම දිස්ත්‍රික්කය සඳහා පසුගිය වසරේ සංඛ්‍යාත්මක කඩඉම් දත්ත ද නොමැත."
          : "Current-year cut-offs are not yet published, and no previous-year numeric cut-off data is available for this district.",
      metYears: [],
      belowYears: [],
    };
  }

  const metYears = comparable.filter((r) => (r.difference as number) >= 0).map((r) => r.admissionYear);
  const belowYears = comparable.filter((r) => (r.difference as number) < 0).map((r) => r.admissionYear);
  const sZ = formatZScore(studentZScore);

  if (metYears.length === comparable.length) {
    const badgeLabel =
      locale === "ta"
        ? `கடந்த ஆண்டு (${metYears.join(", ")}) வெட்டுப்புள்ளியைப் பூர்த்தி செய்தது`
        : locale === "si"
        ? `පසුගිය වසරේ (${metYears.join(", ")}) කඩඉම් ලකුණ සපුරා ඇත`
        : `Met previous-year cut-off (${metYears.join(", ")})`;
    const summaryText =
      locale === "ta"
        ? `நடப்பு ஆண்டு வெட்டுப்புள்ளி இன்னும் வெளியிடப்படவில்லை. ஆனால் கடந்த ${metYears.join(", ")} ஆண்டு(களில்) உங்கள் Z-புள்ளி (${sZ}) அந்த வெட்டுப்புள்ளியைப் பூர்த்தி செய்திருக்கும் (அல்லது விட அதிகம்).`
        : locale === "si"
        ? `මෙම වසරේ කඩඉම් ලකුණු තවම නිකුත් කර නැත. නමුත් පසුගිය ${metYears.join(", ")} වසරවලදී ඔබේ Z-ලකුණ (${sZ}) එම කඩඉම් ලකුණු ඉක්මවා හෝ සමානව පැවතුණි.`
        : `Not for the current year (cut-offs not yet published) — however, in previous year(s) ${metYears.join(", ")}, your Z-Score (${sZ}) met or exceeded the historical cut-off.`;
    return { status: "MET_ALL_PREVIOUS_YEARS", badgeLabel, summaryText, metYears, belowYears };
  }

  if (metYears.length > 0) {
    const badgeLabel =
      locale === "ta"
        ? `சில கடந்த ஆண்டுகளில் (${metYears.join(", ")}) பூர்த்தி செய்தது`
        : locale === "si"
        ? `ඇතැම් පසුගිය වසරවල (${metYears.join(", ")}) සපුරා ඇත`
        : `Met cut-off in ${metYears.join(", ")} only`;
    const summaryText =
      locale === "ta"
        ? `நடப்பு ஆண்டு வெட்டுப்புள்ளி இன்னும் வெளியிடப்படவில்லை. உங்கள் Z-புள்ளி (${sZ}) ${metYears.join(", ")} இல் வெட்டுப்புள்ளியைப் பூர்த்தி செய்தது, ஆனால் ${belowYears.join(", ")} இல் குறைவாக இருந்தது.`
        : locale === "si"
        ? `මෙම වසරේ කඩඉම් ලකුණු තවම නිකුත් කර නැත. ඔබේ Z-ලකුණ (${sZ}) ${metYears.join(", ")} හි කඩඉම් ලකුණ සපුරා ඇති නමුත් ${belowYears.join(", ")} හි අඩු විය.`
        : `Not for the current year (cut-offs not yet published) — your Z-Score (${sZ}) met the historical cut-off in ${metYears.join(", ")}, but was below it in ${belowYears.join(", ")}.`;
    return { status: "MET_SOME_PREVIOUS_YEARS", badgeLabel, summaryText, metYears, belowYears };
  }

  const badgeLabel =
    locale === "ta"
      ? `கடந்த ஆண்டு (${belowYears.join(", ")}) வெட்டுப்புள்ளிக்குக் கீழ்`
      : locale === "si"
      ? `පසුගිය වසරේ (${belowYears.join(", ")}) කඩඉම් ලකුණට වඩා අඩුය`
      : `Below previous-year cut-off (${belowYears.join(", ")})`;
  const summaryText =
    locale === "ta"
      ? `நடப்பு ஆண்டு வெட்டுப்புள்ளி இன்னும் வெளியிடப்படவில்லை. கடந்த ${belowYears.join(", ")} ஆண்டு(களில்) உங்கள் Z-புள்ளி (${sZ}) வரலாற்று வெட்டுப்புள்ளியை விடக் குறைவாக இருந்தது.`
      : locale === "si"
      ? `මෙම වසරේ කඩඉම් ලකුණු තවම නිකුත් කර නැත. පසුගිය ${belowYears.join(", ")} වසරවලදී ඔබේ Z-ලකුණ (${sZ}) ඓතිහාසික කඩඉම් ලකුණට වඩා අඩු විය.`
      : `Not for the current year (cut-offs not yet published) — in previous year(s) ${belowYears.join(", ")}, your Z-Score (${sZ}) was below the historical cut-off.`;
  return { status: "BELOW_ALL_PREVIOUS_YEARS", badgeLabel, summaryText, metYears, belowYears };
}

export function buildHistoricalSectionModel(
  records: HistoricalRecordInput[],
  studentZScore: number | null,
  locale: Locale = "en"
): HistoricalSectionModel {
  const hasStudentZScore = studentZScore !== null && !Number.isNaN(studentZScore);
  const studentZScoreDisplay = hasStudentZScore ? formatZScore(studentZScore) : "Not provided";
  const nonGuaranteeNotice = NON_GUARANTEE_NOTICE[locale] || NON_GUARANTEE_NOTICE.en;
  const promptText = ENTER_ZSCORE_PROMPT[locale] || ENTER_ZSCORE_PROMPT.en;

  if (records.length === 0) {
    return {
      hasStudentZScore,
      studentZScore: hasStudentZScore ? studentZScore : null,
      studentZScoreDisplay,
      showComparisonGraph: false,
      rows: [],
      trendPoints: [],
      previousYearsSummary: buildPreviousYearsSummary([], hasStudentZScore ? studentZScore : null, locale),
      primaryExplanation: null,
      nonGuaranteeNotice,
      emptyMessage: "No historical data available for this district and Uni-Code.",
      promptToEnterZScore: hasStudentZScore ? null : promptText,
    };
  }

  const rows: FormattedHistoricalRow[] = records.map((rec) => {
    const isNqc = rec.valueType === "NQC" || rec.rawCutoffValue === "NQC";
    const numericCutoff = !isNqc && rec.historicalCutoff !== null ? rec.historicalCutoff : null;
    const isVerified = rec.verificationStatus === "VERIFIED";

    let difference: number | null = null;
    let differenceDisplay = "-";
    let comparisonStatus: ComparisonStatusLabel = hasStudentZScore
      ? "No historical data available"
      : "Student Z-Score not provided";
    let explanationText = "";

    if (numericCutoff !== null && hasStudentZScore) {
      difference = Number((studentZScore - numericCutoff).toFixed(4));
      differenceDisplay =
        difference > 0 ? `+${formatZScore(difference)}` : formatZScore(difference);
      if (difference > 0) {
        comparisonStatus = "Above historical cut-off";
      } else if (difference < 0) {
        comparisonStatus = "Below historical cut-off";
      } else {
        comparisonStatus = "Equal to historical cut-off";
      }
      explanationText = buildLocalizedExplanation(locale, {
        studentZScore,
        admissionYear: rec.admissionYear,
        districtName: rec.districtName,
        historicalCutoff: numericCutoff,
        difference,
      });
    } else if (!hasStudentZScore) {
      comparisonStatus = "Student Z-Score not provided";
    } else {
      comparisonStatus = "No historical data available";
    }

    return {
      admissionYear: rec.admissionYear,
      districtName: rec.districtName,
      historicalCutoffDisplay: isNqc
        ? "NQC"
        : numericCutoff !== null
        ? formatZScore(numericCutoff)
        : rec.rawCutoffValue ?? "Not available",
      numericCutoff,
      studentZScoreDisplay,
      verificationLabel: isVerified ? "Verified" : "Unverified",
      isVerified,
      sourceHandbookTitle: rec.sourceHandbookTitle || "Source not specified",
      sourcePageDisplay: rec.sourcePageNumber ? `Page ${rec.sourcePageNumber}` : "Page not specified",
      difference,
      differenceDisplay,
      comparisonStatus,
      explanationText,
    };
  });

  // Chronological trend points (oldest to newest) without inventing missing years
  const numericChrono = rows
    .filter((r) => r.numericCutoff !== null)
    .slice()
    .reverse();

  const trendPoints: TrendYearPoint[] = numericChrono.map((r, idx) => {
    const val = r.numericCutoff as number;
    if (idx === 0) {
      return {
        admissionYear: r.admissionYear,
        cutoff: val,
        changeFromPrevious: null,
        changeDirection: null,
      };
    }
    const prevVal = numericChrono[idx - 1].numericCutoff as number;
    const delta = Number((val - prevVal).toFixed(4));
    return {
      admissionYear: r.admissionYear,
      cutoff: val,
      changeFromPrevious: delta,
      changeDirection: delta > 0 ? "increase" : delta < 0 ? "decrease" : "unchanged",
    };
  });

  const primaryExplanation =
    rows.find((r) => r.explanationText)?.explanationText ?? null;

  const hasNumericRows = rows.some((r) => r.numericCutoff !== null);

  return {
    hasStudentZScore,
    studentZScore: hasStudentZScore ? studentZScore : null,
    studentZScoreDisplay,
    showComparisonGraph: hasNumericRows && hasStudentZScore,
    rows,
    trendPoints,
    previousYearsSummary: buildPreviousYearsSummary(rows, hasStudentZScore ? studentZScore : null, locale),
    primaryExplanation,
    nonGuaranteeNotice,
    emptyMessage: null,
    promptToEnterZScore: hasStudentZScore ? null : promptText,
  };
}
