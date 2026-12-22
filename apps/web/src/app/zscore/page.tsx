"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from "recharts";
import { useApp } from "@/components/AppProvider";
import { HorizontalZScoreChart } from "@/components/HorizontalZScoreChart";
import { buildHistoricalSectionModel } from "@/lib/result-presentation";

interface ComparisonItem {
  admissionYear: string;
  examinationYear: number | null;
  districtName: string;
  uniCode: string;
  studentZScore: number | null;
  historicalCutoff: number | null;
  rawCutoffValue: string | null;
  difference: number | null;
  status: string;
  sourceHandbookTitle: string | null;
  sourcePageNumber: number | null;
  verificationStatus: string | null;
}

export default function ZScoreComparisonPage() {
  const { t, locale } = useApp();
  const [districts, setDistricts] = useState<{ id: string; nameEn: string }[]>([]);
  const [uniCodes, setUniCodes] = useState<{ code: string; programme: { nameEn: string }; university: { nameEn: string } }[]>([]);
  const [districtId, setDistrictId] = useState("");
  const [uniCode, setUniCode] = useState("001A");
  const [studentZScore, setStudentZScore] = useState("1.9500");
  const [comparisons, setComparisons] = useState<ComparisonItem[]>([]);
  const [meta, setMeta] = useState<{ programmeName: string; universityName: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/reference").then((r) => r.json()),
      fetch("/api/programmes?pageSize=100").then((r) => r.json()),
    ]).then(([ref, prog]) => {
      setDistricts(ref.districts || []);
      if (ref.districts?.length) {
        const col = ref.districts.find((d: { nameEn: string }) => d.nameEn === "COLOMBO");
        setDistrictId(col?.id || ref.districts[0].id);
      }
      setUniCodes(prog.items || []);
    });
  }, []);

  async function handleCompare(e: React.FormEvent) {
    e.preventDefault();
    if (!districtId || !uniCode) return;
    setError("");
    setLoading(true);
    try {
      const params = new URLSearchParams({
        districtId,
        uniCode: uniCode.trim().toUpperCase(),
        ...(studentZScore ? { studentZScore } : {}),
      });
      const res = await fetch(`/api/zscore-comparison?${params.toString()}`);
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Comparison failed");
        return;
      }
      setComparisons(d.comparisons || []);
      setMeta(d.uniCode || null);
    } finally {
      setLoading(false);
    }
  }

  const numericStudentZ =
    studentZScore.trim() !== "" && !Number.isNaN(Number(studentZScore))
      ? Number(studentZScore)
      : null;

  const historicalModel = buildHistoricalSectionModel(
    comparisons.map((c) => ({
      admissionYear: c.admissionYear,
      districtName: c.districtName,
      historicalCutoff: c.historicalCutoff,
      rawCutoffValue: c.rawCutoffValue,
      valueType: c.status === "NQC_NO_QUALIFIED_CANDIDATES" ? "NQC" : "NUMERIC",
      sourceHandbookTitle: c.sourceHandbookTitle,
      sourcePageNumber: c.sourcePageNumber,
      verificationStatus: c.verificationStatus,
    })),
    numericStudentZ,
    locale
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">{t.zscore.title}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Compare your officially issued Z-Score against verified historical district-wise UGC cut-offs.
        Difference = Student Z-Score − Historical Cut-off. Never treated as an admission probability.
      </p>

      <form
        onSubmit={handleCompare}
        className="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-4"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700">{t.common.district}</label>
          <select
            value={districtId}
            onChange={(e) => setDistrictId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">
            {t.common.uniCode} / Programme
          </label>
          <input
            list="unicode-options"
            value={uniCode}
            onChange={(e) => setUniCode(e.target.value)}
            placeholder="e.g. 001A"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <datalist id="unicode-options">
            {uniCodes.map((u) => (
              <option key={u.code} value={u.code}>
                {u.code} — {u.programme.nameEn} ({u.university.nameEn})
              </option>
            ))}
          </datalist>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            {t.zscore.studentZScore}
          </label>
          <input
            type="number"
            step="0.0001"
            min="-4"
            max="4"
            value={studentZScore}
            onChange={(e) => setStudentZScore(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-4">
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? "Comparing..." : "Compare Historical Cut-Offs"}
          </button>
        </div>
      </form>

      {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>}

      {meta && (
        <div className="mt-8 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              {uniCode.toUpperCase()} — {meta.programmeName}
            </h2>
            <p className="text-xs text-slate-600">{meta.universityName}</p>

            {comparisons.length === 0 ? (
              <p className="mt-4 text-sm text-amber-800">{t.zscore.noVerifiedData}</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Admission Year</th>
                      <th className="px-3 py-2.5">District</th>
                      <th className="px-3 py-2.5">Your Z-Score</th>
                      <th className="px-3 py-2.5">Historical Cut-Off</th>
                      <th className="px-3 py-2.5">Difference</th>
                      <th className="px-3 py-2.5">Source Provenance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comparisons.map((c, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2.5 font-semibold text-slate-900">
                          {c.admissionYear}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">{c.districtName}</td>
                        <td className="px-3 py-2.5 font-mono">
                          {c.studentZScore !== null ? c.studentZScore.toFixed(4) : "-"}
                        </td>
                        <td className="px-3 py-2.5 font-mono font-bold text-blue-900">
                          {c.status === "NQC_NO_QUALIFIED_CANDIDATES" ? (
                            <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-800">
                              NQC
                            </span>
                          ) : (
                            c.rawCutoffValue ?? "N/A"
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono font-bold">
                          {c.difference !== null ? (
                            <span
                              className={
                                c.difference >= 0 ? "text-teal-700" : "text-red-700"
                              }
                            >
                              {c.difference >= 0 ? `+${c.difference.toFixed(4)}` : c.difference.toFixed(4)}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-slate-500">
                          {c.sourceHandbookTitle || "UGC Handbook"} (p. {c.sourcePageNumber ?? "-"})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {historicalModel.showComparisonGraph && historicalModel.studentZScore !== null && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <HorizontalZScoreChart
                studentZScore={historicalModel.studentZScore}
                rows={historicalModel.rows}
                districtName={comparisons[0]?.districtName || "Selected District"}
              />
              {historicalModel.primaryExplanation && (
                <div className="rounded-md border border-blue-100 bg-blue-50/50 p-3 text-xs leading-relaxed text-[#0F1B33]">
                  {historicalModel.primaryExplanation}
                </div>
              )}
              <p className="text-[11px] text-slate-500">{historicalModel.nonGuaranteeNotice}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
