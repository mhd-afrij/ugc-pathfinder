"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, AlertCircle, HelpCircle } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface RefData {
  streams: { id: string; code: string; nameEn: string }[];
  subjects: { id: string; code: string; nameEn: string }[];
}

interface EligibilityResult {
  uniCodeId: string;
  uniCode: string;
  programmeName: string;
  universityName: string;
  streamName: string | null;
  status:
    | "ELIGIBLE"
    | "NOT_ELIGIBLE"
    | "ADDITIONAL_REQUIREMENT"
    | "MANUAL_VERIFICATION_REQUIRED"
    | "INSUFFICIENT_INFORMATION";
  reasons: string[];
  additionalRequirements: string[];
}

export default function EligibilityPage() {
  const { t, user } = useApp();
  const [refData, setRefData] = useState<RefData | null>(null);
  const [streamCode, setStreamCode] = useState("BIO");
  const [subjectRows, setSubjectRows] = useState<{ subjectId: string; grade: string }[]>([
    { subjectId: "", grade: "A" },
    { subjectId: "", grade: "B" },
    { subjectId: "", grade: "C" },
  ]);
  const [englishGrade, setEnglishGrade] = useState("B");
  const [results, setResults] = useState<EligibilityResult[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/reference")
      .then((r) => r.json())
      .then((d: RefData) => {
        setRefData(d);
        if (d.subjects.length >= 3) {
          const bio = d.subjects.find((s) => s.code === "BIO")?.id || d.subjects[0].id;
          const che = d.subjects.find((s) => s.code === "CHE")?.id || d.subjects[1].id;
          const phy = d.subjects.find((s) => s.code === "PHY")?.id || d.subjects[2].id;
          setSubjectRows([
            { subjectId: bio, grade: "B" },
            { subjectId: che, grade: "B" },
            { subjectId: phy, grade: "C" },
          ]);
        }
      });
  }, []);

  async function runCheck(useProfile: boolean) {
    setLoading(true);
    try {
      const res = await fetch("/api/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          useProfile
            ? { useProfile: true }
            : {
                streamCode,
                englishGrade,
                results: subjectRows.filter((s) => s.subjectId),
              }
        ),
      });
      const d = await res.json();
      setResults(d.results || []);
    } finally {
      setLoading(false);
    }
  }

  const filtered =
    statusFilter === "ALL" ? results : results.filter((r) => r.status === statusFilter);

  function renderBadge(status: EligibilityResult["status"]) {
    switch (status) {
      case "ELIGIBLE":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
            <CheckCircle2 className="h-3.5 w-3.5" /> {t.eligibility.ELIGIBLE}
          </span>
        );
      case "NOT_ELIGIBLE":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700">
            <XCircle className="h-3.5 w-3.5" /> {t.eligibility.NOT_ELIGIBLE}
          </span>
        );
      case "ADDITIONAL_REQUIREMENT":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
            <AlertCircle className="h-3.5 w-3.5" /> {t.eligibility.ADDITIONAL_REQUIREMENT}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
            <HelpCircle className="h-3.5 w-3.5" /> {t.eligibility[status]}
          </span>
        );
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">{t.eligibility.title}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Evaluate A/L subject eligibility against UGC rules separately from historical Z-Score cut-offs.
      </p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">A/L Stream</label>
            <select
              value={streamCode}
              onChange={(e) => setStreamCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {refData?.streams.map((s) => (
                <option key={s.id} value={s.code}>
                  {s.nameEn} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">General English Grade</label>
            <select
              value={englishGrade}
              onChange={(e) => setEnglishGrade(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {["A", "B", "C", "S", "F"].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {subjectRows.map((row, idx) => (
            <div key={idx} className="flex gap-2">
              <select
                value={row.subjectId}
                onChange={(e) => {
                  const next = [...subjectRows];
                  next[idx].subjectId = e.target.value;
                  setSubjectRows(next);
                }}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
              >
                <option value="">Subject {idx + 1}</option>
                {refData?.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameEn}
                  </option>
                ))}
              </select>
              <select
                value={row.grade}
                onChange={(e) => {
                  const next = [...subjectRows];
                  next[idx].grade = e.target.value;
                  setSubjectRows(next);
                }}
                className="rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold"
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

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            onClick={() => runCheck(false)}
            disabled={loading}
            className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? "Checking..." : "Check Eligibility"}
          </button>
          {user && (
            <button
              onClick={() => runCheck(true)}
              disabled={loading}
              className="rounded-lg border border-teal-700 bg-teal-50 px-5 py-2.5 text-sm font-semibold text-teal-900 hover:bg-teal-100"
            >
              Use My Saved Profile
            </button>
          )}
        </div>
      </div>

      {results.length > 0 && (
        <div className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Eligibility Results ({filtered.length} of {results.length})
            </h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="ALL">All Statuses</option>
              <option value="ELIGIBLE">Eligible Only</option>
              <option value="ADDITIONAL_REQUIREMENT">Additional Requirement</option>
              <option value="MANUAL_VERIFICATION_REQUIRED">Manual Verification</option>
              <option value="NOT_ELIGIBLE">Not Eligible</option>
            </select>
          </div>

          <div className="space-y-3">
            {filtered.map((r) => (
              <div key={r.uniCodeId} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/programmes/${encodeURIComponent(r.uniCode)}`}
                      className="text-sm font-bold text-blue-900 hover:underline"
                    >
                      {r.uniCode} — {r.programmeName}
                    </Link>
                    <p className="text-xs text-slate-600">{r.universityName}</p>
                  </div>
                  {renderBadge(r.status)}
                </div>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-700">
                  {r.reasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
                {r.additionalRequirements.length > 0 && (
                  <div className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900">
                    {r.additionalRequirements.join(" ")}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
