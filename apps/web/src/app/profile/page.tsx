"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface RefData {
  districts: { id: string; nameEn: string }[];
  streams: { id: string; code: string; nameEn: string }[];
  subjects: { id: string; code: string; nameEn: string }[];
  examinationYears: { id: string; year: number; label: string }[];
}

export default function StudentProfilePage() {
  const { user, loadingUser } = useApp();
  const router = useRouter();
  const [refData, setRefData] = useState<RefData | null>(null);
  const [examinationYearId, setExaminationYearId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [streamId, setStreamId] = useState("");
  const [officialZScore, setOfficialZScore] = useState("");
  const [generalTestMarks, setGeneralTestMarks] = useState("");
  const [englishGrade, setEnglishGrade] = useState("");
  const [subjects, setSubjects] = useState<{ subjectId: string; grade: string }[]>([
    { subjectId: "", grade: "A" },
    { subjectId: "", grade: "B" },
    { subjectId: "", grade: "C" },
  ]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loadingUser && !user) {
      router.push("/login");
    }
  }, [loadingUser, user, router]);

  useEffect(() => {
    Promise.all([
      fetch("/api/reference").then((r) => r.json()),
      fetch("/api/student-profile").then((r) => (r.ok ? r.json() : { profile: null })),
    ]).then(([ref, profRes]) => {
      setRefData(ref);
      const p = profRes?.profile;
      if (p) {
        setExaminationYearId(p.examinationYearId || "");
        setDistrictId(p.districtId || "");
        setStreamId(p.streamId || "");
        setOfficialZScore(p.officialZScore ? String(p.officialZScore) : "");
        setGeneralTestMarks(p.generalTestMarks !== null && p.generalTestMarks !== undefined ? String(p.generalTestMarks) : "");
        setEnglishGrade(p.englishGrade || "");
        if (Array.isArray(p.results) && p.results.length > 0) {
          setSubjects(p.results.map((r: { subjectId: string; grade: string }) => ({ subjectId: r.subjectId, grade: r.grade })));
        }
      }
    });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSavedMsg("");
    setSaving(true);
    try {
      const validResults = subjects.filter((s) => s.subjectId);
      const res = await fetch("/api/student-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examinationYearId: examinationYearId || null,
          districtId: districtId || null,
          streamId: streamId || null,
          officialZScore: officialZScore ? Number(officialZScore) : null,
          generalTestMarks: generalTestMarks ? Number(generalTestMarks) : null,
          englishGrade: englishGrade || null,
          results: validResults,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Failed to save profile");
        return;
      }
      setSavedMsg("Profile saved successfully.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Student A/L Profile</h1>
      <p className="mt-2 text-sm text-slate-600">
        Enter your G.C.E. (A/L) details and your officially issued Z-Score. UGC Pathfinder does not
        calculate Z-Scores from raw marks.
      </p>

      {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>}
      {savedMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-teal-50 p-3 text-xs font-semibold text-teal-800">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="mt-6 space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">A/L Examination Year</label>
            <select
              value={examinationYearId}
              onChange={(e) => setExaminationYearId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select Year</option>
              {refData?.examinationYears.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">District</label>
            <select
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select District</option>
              {refData?.districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">A/L Stream</label>
            <select
              value={streamId}
              onChange={(e) => setStreamId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select Stream</option>
              {refData?.streams.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Official Z-Score (e.g. 1.8542)
            </label>
            <input
              type="number"
              step="0.0001"
              min="-4"
              max="4"
              value={officialZScore}
              onChange={(e) => setOfficialZScore(e.target.value)}
              placeholder="Enter official Z-Score"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Common General Test Marks (0–100)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={generalTestMarks}
              onChange={(e) => setGeneralTestMarks(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">General English Grade</label>
            <select
              value={englishGrade}
              onChange={(e) => setEnglishGrade(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Not Specified</option>
              {["A", "B", "C", "S", "F"].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h2 className="text-sm font-bold text-slate-900">A/L Subject Combination & Grades</h2>
          <div className="mt-3 space-y-3">
            {subjects.map((row, idx) => (
              <div key={idx} className="grid grid-cols-3 gap-3">
                <select
                  value={row.subjectId}
                  onChange={(e) => {
                    const next = [...subjects];
                    next[idx].subjectId = e.target.value;
                    setSubjects(next);
                  }}
                  className="col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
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
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {["A", "B", "C", "S", "F"].map((g) => (
                    <option key={g} value={g}>
                      Grade {g}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </div>
  );
}
