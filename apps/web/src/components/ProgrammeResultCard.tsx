"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  ListPlus,
  Minus,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { HorizontalZScoreChart } from "./HorizontalZScoreChart";
import {
  buildHistoricalSectionModel,
  ELIGIBILITY_STATUS_LABELS,
  formatZScore,
  HistoricalRecordInput,
} from "@/lib/result-presentation";
import { ProgrammeEligibilityStatus } from "@/lib/three-s-engine";

export interface StudentSubjectGrade {
  subjectCode: string;
  subjectName: string;
  grade: string;
}

export interface RequiredSubjectDetail {
  subjectCode: string;
  subjectName: string;
  minimumGrade: string;
  requirementType: string;
}

export interface ProgrammeCardData {
  uniCodeId: string;
  uniCode: string;
  programmeName: string;
  universityName: string;
  campusName: string | null;
  facultyName: string | null;
  requiredStream: string | null;
  eligibleStreamCodes: string[];
  requiredSubjectDetails: RequiredSubjectDetail[];
  minimumGradeConditions: string | null;
  status: ProgrammeEligibilityStatus;
  reasons: string[];
  additionalRequirements: string[];
  sourceHandbookTitle: string;
  sourcePageNumber: number | null;
  rulesAdmissionYear: string;
  historicalComparisons: HistoricalRecordInput[];
}

interface ProgrammeResultCardProps {
  programme: ProgrammeCardData;
  studentExaminationYear: number | null;
  studentStreamCode: string | null;
  studentSubjects: StudentSubjectGrade[];
  districtName: string | null;
  officialZScore: number | null;
  isSaved: boolean;
  isInPreferenceList: boolean;
  onToggleSave: (uniCodeId: string) => void;
  onAddToPreference: (uniCodeId: string) => void;
}

function EligibilityBadge({ status }: { status: ProgrammeEligibilityStatus }) {
  const label = ELIGIBILITY_STATUS_LABELS[status];

  switch (status) {
    case "ELIGIBLE_TO_APPLY":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {label}
        </span>
      );
    case "NOT_ELIGIBLE":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
          <XCircle className="h-3.5 w-3.5 shrink-0" />
          {label}
        </span>
      );
    case "ADDITIONAL_REQUIREMENT":
    case "APTITUDE_TEST_REQUIRED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-[#B45309]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {label}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          <HelpCircle className="h-3.5 w-3.5 shrink-0" />
          {label}
        </span>
      );
  }
}

export function ProgrammeResultCard({
  programme,
  studentExaminationYear,
  studentStreamCode,
  studentSubjects,
  districtName,
  officialZScore,
  isSaved,
  isInPreferenceList,
  onToggleSave,
  onAddToPreference,
}: ProgrammeResultCardProps) {
  const { locale } = useApp();
  const [showSources, setShowSources] = useState(false);

  const historicalModel = buildHistoricalSectionModel(
    programme.historicalComparisons,
    officialZScore,
    locale
  );

  const studentGradeMap = new Map(studentSubjects.map((s) => [s.subjectCode, s.grade]));
  const streamRequirementText =
    programme.eligibleStreamCodes.length > 0
      ? programme.eligibleStreamCodes.join(", ")
      : programme.requiredStream || "See official handbook";

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      {/* PROGRAMME HEADER */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono-code rounded bg-[#0F1B33] px-2.5 py-0.5 text-xs font-semibold text-white">
              {programme.uniCode}
            </span>
            <h3 className="font-display text-lg font-bold text-[#0F1B33]">
              {programme.programmeName}
            </h3>
          </div>
          <p className="mt-1 text-sm font-medium text-slate-700">
            {programme.universityName}
            {programme.facultyName ? ` • ${programme.facultyName}` : ""}
            {programme.campusName ? ` • ${programme.campusName}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSave(programme.uniCodeId)}
            aria-pressed={isSaved}
            className={`ui-press inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold ${
              isSaved
                ? "border-[#0F766E] bg-teal-50 text-[#0F766E]"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            {isSaved ? "Saved" : "Save programme"}
          </button>

          <button
            type="button"
            onClick={() => onAddToPreference(programme.uniCodeId)}
            disabled={isInPreferenceList}
            className={`ui-press inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold ${
              isInPreferenceList
                ? "border-teal-200 bg-teal-50 text-[#0F766E]"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <ListPlus className="h-3.5 w-3.5" />
            {isInPreferenceList ? "In preference list" : "Add to preference list"}
          </button>

          <Link
            href={`/programmes/${encodeURIComponent(programme.uniCode)}`}
            className="ui-press rounded-md bg-[#0F1B33] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Course details
          </Link>
        </div>
      </header>

      {/* DESKTOP 2-COLUMN / MOBILE STACKED: LEFT = ELIGIBILITY, RIGHT = Z-SCORE SUMMARY & GRAPH */}
      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* LEFT: ELIGIBILITY SECTION */}
        <section
          aria-label="Programme Eligibility"
          className="rounded-md border border-slate-200 bg-[#FAFBFD] p-4 lg:col-span-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h4 className="text-xs font-bold text-[#0F1B33]">
                1. Programme Eligibility
              </h4>
              <p className="text-[11px] text-slate-500">
                Am I eligible to apply? (Independent of Z-Score)
              </p>
            </div>
            <EligibilityBadge status={programme.status} />
          </div>

          <div className="mt-3 space-y-3 text-xs">
            {/* Stream Requirement */}
            <div className="rounded border border-slate-200 bg-white p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-semibold text-slate-700">A/L Stream Requirement</span>
                <span className="font-mono-code font-bold text-[#164293]">
                  {streamRequirementText}
                </span>
              </div>
              {studentStreamCode && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Your stream: <strong className="font-mono-code">{studentStreamCode}</strong>
                </p>
              )}
            </div>

            {/* Subject Combination & Grades */}
            {programme.requiredSubjectDetails.length > 0 ? (
              <div className="overflow-x-auto rounded border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                    <tr>
                      <th className="px-2.5 py-1.5">Required Subject</th>
                      <th className="px-2.5 py-1.5">Min Grade</th>
                      <th className="px-2.5 py-1.5">Your Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {programme.requiredSubjectDetails.map((req, idx) => {
                      const actual = studentGradeMap.get(req.subjectCode);
                      return (
                        <tr key={idx}>
                          <td className="px-2.5 py-1.5 font-medium text-slate-800">
                            {req.subjectName}
                          </td>
                          <td className="font-mono-code px-2.5 py-1.5 font-bold text-[#0F1B33]">
                            {req.minimumGrade}
                          </td>
                          <td className="font-mono-code px-2.5 py-1.5 font-bold text-[#164293]">
                            {actual ?? "Not taken"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded border border-slate-200 bg-white p-2.5">
                <span className="font-semibold text-slate-700">Your Subject Grades: </span>
                <span className="text-slate-600">
                  {studentSubjects.length > 0
                    ? studentSubjects.map((s) => `${s.subjectName} (${s.grade})`).join(", ")
                    : "Not entered"}
                </span>
              </div>
            )}

            {/* Requirement Explanations */}
            <div>
              <p className="font-semibold text-[#0F1B33]">Eligibility Explanation</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700">
                {programme.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            {/* Aptitude / Additional Requirements */}
            {programme.additionalRequirements.length > 0 && (
              <div className="rounded border border-amber-200 bg-amber-50/80 p-2.5 text-amber-950">
                <span className="font-semibold">Additional / Aptitude Conditions: </span>
                {programme.additionalRequirements.join(" ")}
              </div>
            )}

            <p className="text-[11px] text-slate-500">
              Rules Admission Year: <strong>{programme.rulesAdmissionYear}</strong>
              {studentExaminationYear ? ` • Your Exam Year: ${studentExaminationYear}` : ""}
              <br />
              Source: {programme.sourceHandbookTitle}
              {programme.sourcePageNumber ? ` (Page ${programme.sourcePageNumber})` : ""}
            </p>
          </div>
        </section>

        {/* RIGHT: STUDENT Z-SCORE SUMMARY + HORIZONTAL GRAPH + FRIENDLY EXPLANATION */}
        <section
          aria-label="Historical Z-Score Comparison"
          className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-4 lg:col-span-7"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h4 className="text-xs font-bold text-[#0F1B33]">
                  2. Historical Z-Score Comparison
                </h4>
                <p className="text-[11px] text-slate-500">
                  District: <strong>{districtName || "Not selected"}</strong>
                </p>
              </div>
              <div className="rounded-md border border-slate-200 bg-[#FAFBFD] px-3 py-1.5 text-xs">
                <span className="text-slate-600">Your Official Z-Score: </span>
                <strong className="font-mono-code text-[#0F1B33]">
                  {historicalModel.studentZScoreDisplay}
                </strong>
              </div>
            </div>

            {/* Previous-Year Historical Match Banner (clarifies current year vs previous years) */}
            <div
              className={`rounded-md border p-3 text-xs ${
                historicalModel.previousYearsSummary.status === "MET_ALL_PREVIOUS_YEARS"
                  ? "border-teal-200 bg-teal-50/70 text-[#0F766E]"
                  : historicalModel.previousYearsSummary.status === "MET_SOME_PREVIOUS_YEARS"
                  ? "border-amber-200 bg-amber-50/70 text-[#B45309]"
                  : historicalModel.previousYearsSummary.status === "BELOW_ALL_PREVIOUS_YEARS"
                  ? "border-red-200 bg-red-50/60 text-red-800"
                  : "border-slate-200 bg-[#FAFBFD] text-slate-700"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  {historicalModel.previousYearsSummary.badgeLabel}
                </span>
                <span className="rounded bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                  Historical Reference Only
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed">
                {historicalModel.previousYearsSummary.summaryText}
              </p>
            </div>

            {!historicalModel.hasStudentZScore && (
              <div className="flex items-start gap-2 rounded-md border border-slate-200 bg-[#FAFBFD] p-3 text-xs text-slate-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#164293]" />
                <span>{historicalModel.promptToEnterZScore}</span>
              </div>
            )}

            {historicalModel.emptyMessage ? (
              <p className="text-xs text-slate-600">{historicalModel.emptyMessage}</p>
            ) : (
              <>
                {historicalModel.showComparisonGraph &&
                  historicalModel.studentZScore !== null && (
                    <HorizontalZScoreChart
                      studentZScore={historicalModel.studentZScore}
                      rows={historicalModel.rows}
                      districtName={districtName || "Selected District"}
                    />
                  )}

                {historicalModel.primaryExplanation && (
                  <div className="rounded-md border border-blue-100 bg-blue-50/50 p-3 text-xs leading-relaxed text-[#0F1B33]">
                    {historicalModel.primaryExplanation}
                  </div>
                )}
              </>
            )}
          </div>

          <p className="mt-4 border-t border-slate-100 pt-2.5 text-[11px] leading-relaxed text-slate-500">
            {historicalModel.nonGuaranteeNotice}
          </p>
        </section>
      </div>

      {/* FULL COMPARISON TABLE UNDERNEATH */}
      {historicalModel.rows.length > 0 && (
        <div className="mt-5 space-y-3">
          <div className="overflow-x-auto rounded-md border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#FAFBFD] text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Admission Year</th>
                  <th className="px-3 py-2.5">Historical Cut-Off</th>
                  <th className="px-3 py-2.5">Student Z-Score</th>
                  <th className="px-3 py-2.5">Difference</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historicalModel.rows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2.5 font-semibold text-[#0F1B33]">
                      {row.admissionYear}
                    </td>
                    <td className="font-mono-code px-3 py-2.5 font-bold text-[#164293]">
                      {row.historicalCutoffDisplay}
                    </td>
                    <td className="font-mono-code px-3 py-2.5 text-slate-700">
                      {row.studentZScoreDisplay}
                    </td>
                    <td
                      className={`font-mono-code px-3 py-2.5 font-bold ${
                        row.difference === null
                          ? "text-slate-500"
                          : row.difference < 0
                          ? "text-red-700"
                          : "text-[#0F766E]"
                      }`}
                    >
                      {row.differenceDisplay}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">
                      {row.comparisonStatus}
                    </td>
                    <td className="px-3 py-2.5">
                      {row.isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                          <ShieldAlert className="h-3 w-3" /> Unverified
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Optional Multi-Year Trend View (only when >= 2 verified numeric years exist) */}
          {historicalModel.trendPoints.length >= 2 && (
            <div className="rounded-md border border-slate-200 bg-[#FAFBFD] p-3 text-xs">
              <p className="font-semibold text-[#0F1B33]">
                Historical Cut-Off Trend (Year-over-Year)
              </p>
              <div className="mt-2 flex flex-wrap gap-4">
                {historicalModel.trendPoints.map((pt) => (
                  <div
                    key={pt.admissionYear}
                    className="flex items-center gap-2 rounded border border-slate-200 bg-white px-3 py-1.5"
                  >
                    <span className="font-semibold text-slate-700">{pt.admissionYear}:</span>
                    <span className="font-mono-code font-bold text-[#164293]">
                      {formatZScore(pt.cutoff)}
                    </span>
                    {pt.changeFromPrevious !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-mono-code text-[11px] font-semibold ${
                          pt.changeDirection === "increase"
                            ? "text-[#B45309]"
                            : pt.changeDirection === "decrease"
                            ? "text-[#0F766E]"
                            : "text-slate-500"
                        }`}
                      >
                        {pt.changeDirection === "increase" ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : pt.changeDirection === "decrease" ? (
                          <ArrowDownRight className="h-3 w-3" />
                        ) : (
                          <Minus className="h-3 w-3" />
                        )}
                        {pt.changeFromPrevious > 0
                          ? `+${formatZScore(pt.changeFromPrevious)}`
                          : formatZScore(pt.changeFromPrevious)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Expandable Historical Data Source Details */}
          <div>
            <button
              type="button"
              onClick={() => setShowSources(!showSources)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#164293] hover:underline"
            >
              {showSources ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" /> Hide official source details
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" /> View official source details
                </>
              )}
            </button>

            {showSources && (
              <div className="mt-2 space-y-1.5 rounded-md border border-slate-200 bg-[#FAFBFD] p-3 text-xs text-slate-700">
                {historicalModel.rows.map((row, idx) => (
                  <div key={idx} className="flex flex-wrap justify-between gap-2">
                    <span>
                      <strong>{row.admissionYear}</strong> — {row.sourceHandbookTitle} (
                      {row.sourcePageDisplay})
                    </span>
                    <span className="font-mono-code text-slate-500">
                      Uni-Code: {programme.uniCode} | District: {row.districtName} | Status:{" "}
                      {row.verificationLabel}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
