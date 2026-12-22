"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";

interface CutoffItem {
  id: string;
  valueType: string;
  rawValue: string;
  sourcePageNumber: number | null;
  admissionYear: { label: string };
  district: { nameEn: string };
  uniCode: {
    code: string;
    programme: { nameEn: string };
    university: { nameEn: string };
  };
  sourceHandbook: { title: string } | null;
}

export default function CutoffsExplorerPage() {
  const { t } = useApp();
  const [admissionYears, setAdmissionYears] = useState<{ id: string; label: string }[]>([]);
  const [districts, setDistricts] = useState<{ id: string; nameEn: string }[]>([]);
  const [admissionYearId, setAdmissionYearId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [items, setItems] = useState<CutoffItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reference")
      .then((r) => r.json())
      .then((d) => {
        setAdmissionYears((d.admissionYears || []).filter((y: { isPublished: boolean }) => y.isPublished));
        setDistricts(d.districts || []);
      });
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "30" });
    if (admissionYearId) params.set("admissionYearId", admissionYearId);
    if (districtId) params.set("districtId", districtId);
    if (q.trim()) params.set("q", q.trim());

    fetch(`/api/historical-cutoffs?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items || []);
        setTotal(d.total || 0);
        setTotalPages(d.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [admissionYearId, districtId, q, page]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">{t.nav.cutoffs}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Explore verified historical UGC district-wise Z-Score cut-offs with source handbook provenance.
      </p>

      <div className="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4">
        <input
          type="text"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
          placeholder="Search Uni-Code or Programme..."
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
        />
        <select
          aria-label="Filter by Admission Year"
          value={admissionYearId}
          onChange={(e) => {
            setPage(1);
            setAdmissionYearId(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="">All Verified Years</option>
          {admissionYears.map((y) => (
            <option key={y.id} value={y.id}>
              {y.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by District"
          value={districtId}
          onChange={(e) => {
            setPage(1);
            setDistrictId(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="">All 25 Districts</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nameEn}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 text-xs text-slate-500">Total verified records matched: {total}</div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3">Year</th>
              <th className="px-4 py-3">Uni-Code</th>
              <th className="px-4 py-3">Programme & University</th>
              <th className="px-4 py-3">District</th>
              <th className="px-4 py-3">Cut-Off Z-Score</th>
              <th className="px-4 py-3">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  {t.common.loading}
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No verified cut-off records found.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {item.admissionYear.label}
                  </td>
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/programmes/${encodeURIComponent(item.uniCode.code)}`}
                      className="rounded bg-blue-50 px-2 py-0.5 font-bold text-blue-900 hover:underline"
                    >
                      {item.uniCode.code}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-semibold text-slate-900">{item.uniCode.programme.nameEn}</div>
                    <div className="text-[11px] text-slate-500">{item.uniCode.university.nameEn}</div>
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{item.district.nameEn}</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-blue-900">
                    {item.valueType === "NQC" ? (
                      <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-800">NQC</span>
                    ) : (
                      item.rawValue
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {item.sourceHandbook?.title} (p. {item.sourcePageNumber ?? "-"})
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
