"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Building2, ArrowRight, Bookmark } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface ReferenceData {
  streams: { id: string; code: string; nameEn: string }[];
  universities: { id: string; code: string; nameEn: string }[];
  districts: { id: string; nameEn: string }[];
}

interface ProgrammeItem {
  id: string;
  code: string;
  programme: {
    id: string;
    nameEn: string;
    isAllIslandMerit: boolean;
    hasAptitudeTest: boolean;
    stream: { nameEn: string; code: string } | null;
  };
  university: { id: string; nameEn: string };
  historicalCutoffs: {
    admissionYear: { label: string };
    district: { nameEn: string };
    rawValue: string;
  }[];
}

export default function ExplorerPage() {
  const { t, user } = useApp();
  const [refData, setRefData] = useState<ReferenceData | null>(null);
  const [items, setItems] = useState<ProgrammeItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [universityId, setUniversityId] = useState("");
  const [streamId, setStreamId] = useState("");
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/reference")
      .then((r) => r.json())
      .then(setRefData)
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetch("/api/saved-courses")
      .then((r) => (r.ok ? r.json() : { savedCourses: [] }))
      .then((d) => {
        const ids = new Set<string>((d.savedCourses || []).map((s: { uniCodeId: string }) => s.uniCodeId));
        setSavedIds(ids);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "24" });
    if (q.trim()) params.set("q", q.trim());
    if (universityId) params.set("universityId", universityId);
    if (streamId) params.set("streamId", streamId);

    fetch(`/api/programmes?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items || []);
        setTotal(d.total || 0);
        setTotalPages(d.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [q, universityId, streamId, page]);

  async function toggleSave(uniCodeId: string) {
    if (!user) {
      window.location.href = "/login";
      return;
    }
    const isSaved = savedIds.has(uniCodeId);
    if (isSaved) {
      await fetch(`/api/saved-courses?uniCodeId=${uniCodeId}`, { method: "DELETE" });
      setSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(uniCodeId);
        return next;
      });
    } else {
      await fetch("/api/saved-courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uniCodeId }),
      });
      setSavedIds((prev) => new Set(prev).add(uniCodeId));
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">{t.nav.explorer}</h1>
        <p className="mt-2 text-sm text-slate-600">
          Browse official Sri Lankan state university degree programmes and Uni-Codes.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-8 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search Uni-Code (e.g. 001A), programme, or university..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-blue-900 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by University"
          value={universityId}
          onChange={(e) => {
            setPage(1);
            setUniversityId(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-900 focus:outline-none"
        >
          <option value="">All Universities</option>
          {refData?.universities.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nameEn}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by A/L Stream"
          value={streamId}
          onChange={(e) => {
            setPage(1);
            setStreamId(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-900 focus:outline-none"
        >
          <option value="">All A/L Streams</option>
          {refData?.streams.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nameEn}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-4 text-xs font-medium text-slate-500">
        Showing {items.length} of {total} published Uni-Codes
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          {t.common.loading}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No degree programmes matched your filters.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow duration-150 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center rounded-md bg-blue-900 px-2.5 py-1 text-xs font-bold text-white">
                    {item.code}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {item.programme.stream && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {item.programme.stream.code}
                      </span>
                    )}
                    <button
                      onClick={() => toggleSave(item.id)}
                      title={savedIds.has(item.id) ? "Remove from saved" : "Save programme"}
                      className={`ui-press rounded p-1 ${
                        savedIds.has(item.id)
                          ? "bg-teal-50 text-teal-700"
                          : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      }`}
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h2 className="mt-3 text-base font-bold text-slate-900">
                  {item.programme.nameEn}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {item.university.nameEn}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.programme.isAllIslandMerit && (
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-800">
                      All-Island Merit (*)
                    </span>
                  )}
                  {item.programme.hasAptitudeTest && (
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                      Aptitude / Practical (#)
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                <Link
                  href={`/programmes/${encodeURIComponent(item.code)}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline"
                >
                  View Details & Cut-Offs <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs font-medium text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
