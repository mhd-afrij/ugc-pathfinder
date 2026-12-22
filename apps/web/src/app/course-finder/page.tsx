"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, ClipboardCheck, Search } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import {
  ProgrammeCardData,
  ProgrammeResultCard,
  StudentSubjectGrade,
} from "@/components/ProgrammeResultCard";

interface RefData {
  districts: { id: string; nameEn: string }[];
  streams: { id: string; code: string; nameEn: string }[];
  subjects: { id: string; code: string; nameEn: string }[];
  examinationYears: { id: string; year: number; label: string }[];
  universities: { id: string; nameEn: string }[];
}

interface FinderResponse {
  admissionYear: string;
  studentExaminationYear: number | null;
  studentStreamCode: string | null;
  studentSubjects: StudentSubjectGrade[];
  generalEligibility: {
    status: string;
    reasons: string[];
    sourceHandbookTitle: string | null;
    sourcePageNumber: number | null;
  };
  zScoreProvided: boolean;
  officialZScore: number | null;
  districtName: string | null;
  totalProgrammes: number;
  programmes: (ProgrammeCardData & { universityId: string })[];
}

export default function CourseFinderPage() {
  const { user } = useApp();
  const [refData, setRefData] = useState<RefData | null>(null);

  const [examinationYear, setExaminationYear] = useState("2025");
  const [streamCode, setStreamCode] = useState("BIO");
  const [districtId, setDistrictId] = useState("");
  const [attemptNumber, setAttemptNumber] = useState("1");
  const [obtainedInSameSitting, setObtainedInSameSitting] = useState(true);
  const [commonGeneralMarks, setCommonGeneralMarks] = useState("55");
  const [commonGeneralPreviousPass, setCommonGeneralPreviousPass] = useState(false);
  const [officialZScore, setOfficialZScore] = useState("");
  const [subjects, setSubjects] = useState<{ subjectId: string; grade: string }[]>([
    { subjectId: "", grade: "S" },
    { subjectId: "", grade: "S" },
    { subjectId: "", grade: "S" },
  ]);

  const [response, setResponse] = useState<FinderResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("ELIGIBLE_TO_APPLY");
  const [searchQuery, setSearchQuery] = useState("");
  const [universityFilter, setUniversityFilter] = useState("");
  const [onlyMetPreviousCutoff, setOnlyMetPreviousCutoff] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [prefIds, setPrefIds] = useState<Set<string>>(new Set());
  const [activePrefListId, setActivePrefListId] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState("");

  useEffect(() => {
    fetch("/api/reference")
      .then((r) => r.json())
      .then((d: RefData) => {
        setRefData(d);
        if (d.districts?.length) {
          const col = d.districts.find((x) => x.nameEn === "COLOMBO");
          setDistrictId(col?.id || d.districts[0].id);
        }
        if (d.subjects?.length >= 3) {
          const bio = d.subjects.find((s) => s.code === "BIO")?.id || d.subjects[0].id;
          const che = d.subjects.find((s) => s.code === "CHE")?.id || d.subjects[1].id;
          const phy = d.subjects.find((s) => s.code === "PHY")?.id || d.subjects[2].id;
          setSubjects([
            { subjectId: bio, grade: "S" },
            { subjectId: che, grade: "S" },
            { subjectId: phy, grade: "S" },
          ]);
        }
      });
  }, []);

  async function handleFindCourses(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/course-finder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admissionYearLabel: "2025/2026",
          examinationYear: Number(examinationYear),
          streamCode,
          districtId: districtId || null,
          attemptNumber: Number(attemptNumber),
          obtainedInSameSitting,
          commonGeneralMarks: commonGeneralMarks === "" ? null : Number(commonGeneralMarks),
          commonGeneralPreviousPass,
          officialZScore: officialZScore.trim() === "" ? null : Number(officialZScore),
          subjects: subjects.filter((s) => s.subjectId),
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Failed to evaluate eligibility");
        return;
      }
      setResponse(d);
      setActiveCategory("ELIGIBLE_TO_APPLY");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    Promise.all([
      fetch("/api/saved-courses").then((r) => (r.ok ? r.json() : { savedCourses: [] })),
      fetch("/api/preferences").then((r) => (r.ok ? r.json() : { lists: [] })),
    ]).then(([savedRes, prefRes]) => {
      setSavedIds(
        new Set((savedRes.savedCourses || []).map((s: { uniCodeId: string }) => s.uniCodeId))
      );
      const lists = prefRes.lists || [];
      if (lists.length > 0) {
        setActivePrefListId(lists[0].id);
        setPrefIds(
          new Set(
            (lists[0].preferences || []).map((p: { uniCodeId: string }) => p.uniCodeId)
          )
        );
      }
    });
  }, [user]);

  async function toggleSaveProgramme(uniCodeId: string) {
    if (!user) {
      window.location.href = "/login";
      return;
    }
    const isSaved = savedIds.has(uniCodeId);
    if (isSaved) {
      await fetch(`/api/saved-courses?uniCodeId=${encodeURIComponent(uniCodeId)}`, {
        method: "DELETE",
      });
      setSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(uniCodeId);
        return next;
      });
      setActionToast("Programme removed from saved list.");
    } else {
      await fetch("/api/saved-courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uniCodeId }),
      });
      setSavedIds((prev) => new Set(prev).add(uniCodeId));
      setActionToast("Programme saved.");
    }
  }

  async function addToPreferenceList(uniCodeId: string) {
    if (!user) {
      window.location.href = "/login";
      return;
    }
    if (!activePrefListId) {
      const res = await fetch("/api/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "My 2026/2027 Preferences",
          uniCodeIds: [uniCodeId],
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setActivePrefListId(d.list.id);
        setPrefIds(new Set([uniCodeId]));
        setActionToast("Created preference list and added programme.");
      }
      return;
    }

    const nextIds = Array.from(new Set([...Array.from(prefIds), uniCodeId]));
    const res = await fetch("/api/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listId: activePrefListId, uniCodeIds: nextIds }),
    });
    if (res.ok) {
      setPrefIds(new Set(nextIds));
      setActionToast("Added programme to your preference list.");
    }
  }

  const categories = [
    { id: "ELIGIBLE_TO_APPLY", label: "Eligible to apply" },
    { id: "ADDITIONAL_REQUIREMENT", label: "Additional requirement" },
    { id: "APTITUDE_TEST_REQUIRED", label: "Aptitude test required" },
    { id: "MANUAL_VERIFICATION_REQUIRED", label: "Manual verification required" },
    { id: "NOT_ELIGIBLE", label: "Not eligible" },
  ];

  const filteredProgrammes = (response?.programmes || []).filter((p) => {
    if (p.status !== activeCategory) return false;
    if (universityFilter && p.universityId !== universityFilter) return false;
    if (onlyMetPreviousCutoff && response?.zScoreProvided && response.officialZScore !== null) {
      const metAny = p.historicalComparisons.some(
        (h) => h.historicalCutoff !== null && (response.officialZScore as number) >= h.historicalCutoff
      );
      if (!metAny) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (
        !p.uniCode.toLowerCase().includes(q) &&
        !p.programmeName.toLowerCase().includes(q) &&
        !p.universityName.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  function countFor(status: string) {
    return (response?.programmes || []).filter((p) => p.status === status).length;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-[#0F766E]">
          3S University Course Finder — Rules Admission Year: 2025/2026
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold text-[#0F1B33] sm:text-4xl">
          Find University Courses with Your 3S Results
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Explore degree programmes you may be eligible to apply for using the 2025/2026 UGC admission requirements.
        </p>
      </div>

      <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
          <p>
            Eligibility to apply does not guarantee university selection. Final selection depends on
            the official UGC admission process, applicable selection criteria, available places,
            student preferences, and other relevant rules.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleFindCourses}
        className="mt-6 rounded-lg border border-slate-200 bg-white p-6"
      >
        <h2 className="font-display text-lg font-bold text-[#0F1B33]">
          Your G.C.E. (A/L) Details
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Enter your three A/L subjects and general examination details. Z-Score is optional and only used for historical reference.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">A/L Examination Year</label>
            <select
              value={examinationYear}
              onChange={(e) => setExaminationYear(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {refData?.examinationYears.map((y) => (
                <option key={y.id} value={y.year}>
                  {y.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">A/L Stream</label>
            <select
              value={streamCode}
              onChange={(e) => setStreamCode(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {refData?.streams.map((s) => (
                <option key={s.id} value={s.code}>
                  {s.nameEn} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Attempt Number (Max 3)
            </label>
            <select
              value={attemptNumber}
              onChange={(e) => setAttemptNumber(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="1">1st Attempt</option>
              <option value="2">2nd Attempt</option>
              <option value="3">3rd Attempt</option>
              <option value="4">4th+ Attempt (Ineligible)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              District (Historical Reference)
            </label>
            <select
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {refData?.districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5">
          <label className="block text-xs font-semibold text-slate-700">
            Three A/L Subjects &amp; Grades
          </label>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {subjects.map((row, idx) => (
              <div key={idx} className="flex gap-2">
                <select
                  value={row.subjectId}
                  onChange={(e) => {
                    const next = [...subjects];
                    next[idx].subjectId = e.target.value;
                    setSubjects(next);
                  }}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs"
                >
                  <option value="">Select Subject {idx + 1}</option>
                  {refData?.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameEn}
                    </option>
                  ))}
                </select>
                <select
                  value={row.grade}
                  onChange={(e) => {
                    const next = [...subjects];
                    next[idx].grade = e.target.value;
                    setSubjects(next);
                  }}
                  className="font-mono-code rounded-md border border-slate-300 px-2.5 py-2 text-xs font-bold"
                >
                  {["A", "B", "C", "S", "F"].map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Common General Paper Marks (0–100, min 30%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={commonGeneralMarks}
              onChange={(e) => setCommonGeneralMarks(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Official Z-Score <span className="font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              type="number"
              step="0.0001"
              min="-4"
              max="4"
              value={officialZScore}
              onChange={(e) => setOfficialZScore(e.target.value)}
              placeholder="Leave blank to skip Z-Score"
              className="font-mono-code mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm placeholder:font-sans"
            />
          </div>

          <div className="flex flex-col justify-center gap-2 pt-2 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={obtainedInSameSitting}
                onChange={(e) => setObtainedInSameSitting(e.target.checked)}
              />
              All 3 passes obtained in one sitting
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={commonGeneralPreviousPass}
                onChange={(e) => setCommonGeneralPreviousPass(e.target.checked)}
              />
              Passed Common General Paper (&ge;30%) in a prior attempt
            </label>
          </div>
        </div>

        {error && <div className="mt-4 rounded bg-red-50 p-3 text-xs text-red-700">{error}</div>}

        <div className="mt-6">
          <button
            type="submit"
            disabled={loading}
            className="ui-press rounded-md bg-[#164293] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#103272] disabled:opacity-50"
          >
            {loading ? "Checking 2025/2026 rules..." : "Check Eligibility & Find Courses"}
          </button>
        </div>
      </form>

      {response && (
        <div className="mt-8 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#0F1B33]">
                <ClipboardCheck className="h-5 w-5 text-[#164293]" />
                General Minimum Admission Eligibility (Rules Admission Year: {response.admissionYear})
              </h2>
              <span
                className={`rounded-md px-3 py-1 text-xs font-bold ${
                  response.generalEligibility.status === "MEETS_GENERAL_MINIMUM_ELIGIBILITY"
                    ? "bg-teal-50 text-[#0F766E]"
                    : response.generalEligibility.status === "DOES_NOT_MEET_GENERAL_MINIMUM_ELIGIBILITY"
                    ? "bg-red-50 text-red-700"
                    : "bg-amber-50 text-[#B45309]"
                }`}
              >
                {response.generalEligibility.status.replace(/_/g, " ")}
              </span>
            </div>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-700">
              {response.generalEligibility.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-slate-500">
              Source: {response.generalEligibility.sourceHandbookTitle} (Page{" "}
              {response.generalEligibility.sourcePageNumber ?? 16})
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`ui-press rounded-md px-3.5 py-2 text-xs font-semibold ${
                    activeCategory === cat.id
                      ? "bg-[#0F1B33] text-white"
                      : "bg-[#FAFBFD] text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {cat.label} ({countFor(cat.id)})
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="relative sm:col-span-2">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by Uni-Code or programme name..."
                  className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-xs"
                />
              </div>
              <select
                value={universityFilter}
                onChange={(e) => setUniversityFilter(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="">All Universities</option>
                {refData?.universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nameEn}
                  </option>
                ))}
              </select>
            </div>

            {response.zScoreProvided && (
              <div className="mt-3 border-t border-slate-100 pt-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F1B33]">
                  <input
                    type="checkbox"
                    checked={onlyMetPreviousCutoff}
                    onChange={(e) => setOnlyMetPreviousCutoff(e.target.checked)}
                  />
                  Show only programmes where my Z-Score met at least one previous year&apos;s historical cut-off
                </label>
              </div>
            )}
          </div>

          {actionToast && (
            <div className="flex items-center justify-between rounded-md border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-[#0F766E]">
              <span>{actionToast}</span>
              <button
                type="button"
                onClick={() => setActionToast("")}
                className="underline"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="space-y-4">
            {filteredProgrammes.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No programmes in this category match your filters.
              </div>
            ) : (
              filteredProgrammes.map((prog) => (
                <ProgrammeResultCard
                  key={prog.uniCodeId}
                  programme={prog}
                  studentExaminationYear={response.studentExaminationYear}
                  studentStreamCode={response.studentStreamCode}
                  studentSubjects={response.studentSubjects}
                  districtName={response.districtName}
                  officialZScore={response.officialZScore}
                  isSaved={savedIds.has(prog.uniCodeId)}
                  isInPreferenceList={prefIds.has(prog.uniCodeId)}
                  onToggleSave={toggleSaveProgramme}
                  onAddToPreference={addToPreferenceList}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
