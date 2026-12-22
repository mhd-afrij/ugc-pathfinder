"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, CheckCircle2, FileText } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

interface CutoffRow {
  id: string;
  valueType: string;
  cutoffZScore: string | null;
  rawValue: string;
  sourcePageNumber: number | null;
  admissionYear: { label: string };
  district: { id: string; nameEn: string };
  sourceHandbook: { title: string } | null;
}

interface ProgrammeDetail {
  id: string;
  code: string;
  university: { nameEn: string };
  programme: {
    nameEn: string;
    isAllIslandMerit: boolean;
    hasAptitudeTest: boolean;
    stream: { nameEn: string } | null;
    eligibilityRules: {
      id: string;
      name: string;
      minPassesRequired: number;
      generalConditionNotes: string | null;
      subjectRequirements: {
        minimumGrade: string;
        requirementType: string;
        subject: { nameEn: string; code: string };
      }[];
      aptitudeRequirements: { title: string; description: string }[];
    }[];
  };
  historicalCutoffs: CutoffRow[];
}

export default function ProgrammeDetailPage() {
  const params = useParams<{ uniCode: string }>();
  const [item, setItem] = useState<ProgrammeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDistrict, setSelectedDistrict] = useState("COLOMBO");

  useEffect(() => {
    fetch(`/api/programmes/${encodeURIComponent(params.uniCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setItem(d?.item ?? null))
      .finally(() => setLoading(false));
  }, [params.uniCode]);

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">Loading...</div>;
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-sm text-red-700">Uni-Code not found.</p>
        <Link href="/explorer" className="mt-4 inline-block text-sm font-semibold text-blue-900">
          Back to Explorer
        </Link>
      </div>
    );
  }

  const districts = Array.from(new Set(item.historicalCutoffs.map((c) => c.district.nameEn))).sort();
  const chartData = item.historicalCutoffs
    .filter((c) => c.district.nameEn === selectedDistrict && c.valueType === "NUMERIC" && c.cutoffZScore)
    .map((c) => ({
      year: c.admissionYear.label,
      cutoff: Number(c.cutoffZScore),
    }))
    .reverse();

  const rules = item.programme.eligibilityRules || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/explorer"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to University Explorer
      </Link>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-blue-900 px-3 py-1 text-sm font-bold text-white">
            Uni-Code: {item.code}
          </span>
          {item.programme.stream && (
            <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {item.programme.stream.nameEn}
            </span>
          )}
          {item.programme.isAllIslandMerit && (
            <span className="rounded-md bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
              100% All-Island Merit (*)
            </span>
          )}
          {item.programme.hasAptitudeTest && (
            <span className="rounded-md bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              Aptitude / Practical Test (#)
            </span>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">{item.programme.nameEn}</h1>
        <p className="mt-1 text-sm font-medium text-slate-600">{item.university.nameEn}</p>
      </div>

      {/* Eligibility Rules */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <BookOpen className="h-5 w-5 text-blue-900" />
          Eligibility Requirements
        </h2>
        {rules.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Detailed subject rules for this specific programme require manual verification against the
            official UGC Student Handbook.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {rules.map((r) => (
              <div key={r.id} className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-900">{r.name}</p>
                <p className="mt-1 text-xs text-slate-600">
                  Minimum A/L passes required: {r.minPassesRequired}
                </p>
                {r.subjectRequirements.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {r.subjectRequirements.map((sr, i) => (
                      <li key={i} className="flex items-center gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-teal-700" />
                        <span>
                          {sr.subject.nameEn} — Minimum Grade: <strong>{sr.minimumGrade}</strong> (
                          {sr.requirementType})
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {r.generalConditionNotes && (
                  <p className="mt-3 text-xs text-slate-600">{r.generalConditionNotes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Multi-year Chart for Selected District */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Historical Cut-Off Trend — {selectedDistrict}
            </h2>
            <p className="text-xs text-slate-500">
              Verified UGC historical cut-off Z-Scores (not an admission prediction)
            </p>
          </div>
          <select
            aria-label="Select District for Trend"
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
          >
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {chartData.length > 0 ? (
          <div className="mt-6 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="year"
                  fontSize={12}
                  label={{ value: "Admission Year", position: "insideBottom", offset: -10, fontSize: 11 }}
                />
                <YAxis
                  fontSize={12}
                  domain={[0, "auto"]}
                  label={{ value: "Z-Score", angle: -90, position: "insideLeft", fontSize: 11 }}
                />
                <Tooltip formatter={(val: number) => [val.toFixed(4), "Historical Cut-Off Z-Score"]} />
                <Legend verticalAlign="top" height={28} />
                <Bar dataKey="cutoff" name="Historical Cut-Off" fill="#164293" radius={[4, 4, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            No numeric cut-off data available for {selectedDistrict}.
          </p>
        )}
      </div>

      {/* Verified Historical Cut-Off Table */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <FileText className="h-5 w-5 text-teal-700" />
          Verified District-Wise Historical Cut-Offs
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2.5">Admission Year</th>
                <th className="px-3 py-2.5">District</th>
                <th className="px-3 py-2.5">Cut-Off Z-Score</th>
                <th className="px-3 py-2.5">Source Handbook</th>
                <th className="px-3 py-2.5">Page</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {item.historicalCutoffs.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-semibold text-slate-900">
                    {c.admissionYear.label}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{c.district.nameEn}</td>
                  <td className="px-3 py-2 font-mono font-semibold text-blue-900">
                    {c.valueType === "NQC" ? (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">NQC</span>
                    ) : (
                      c.rawValue
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-600">
                    {c.sourceHandbook?.title || "UGC Handbook"}
                  </td>
                  <td className="px-3 py-2 text-slate-500">p. {c.sourcePageNumber ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
