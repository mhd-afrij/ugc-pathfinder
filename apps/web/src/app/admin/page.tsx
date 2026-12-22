"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  FileUp,
  History,
  Settings,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface AdminStats {
  totalStudents: number;
  totalUniversities: number;
  totalProgrammes: number;
  totalUniCodes: number;
  admissionYearsCount: number;
  totalCutoffs: number;
  pendingCutoffs: number;
  handbooksCount: number;
}

interface HandbookDoc {
  id: string;
  title: string;
  fileName: string;
  pageCount: number | null;
  extractionStatus: string;
  verificationStatus: string;
  admissionYear: { label: string } | null;
  _count: { historicalCutoffs: number };
}

interface VerificationRecord {
  id: string;
  rawValue: string;
  sourcePageNumber: number | null;
  extractionMethod: string;
  verificationStatus: string;
  admissionYear: { label: string };
  district: { nameEn: string };
  uniCode: { code: string; programme: { nameEn: string }; university: { nameEn: string } };
}

interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  actorUser: { email: string; fullName: string } | null;
}

export default function AdminDashboardPage() {
  const { user, loadingUser } = useApp();
  const router = useRouter();
  const [tab, setTab] = useState<"overview" | "handbooks" | "verification" | "rules" | "universities" | "audit" | "settings">("overview");
  const [generalRules, setGeneralRules] = useState<{ id: string; minSubjectsRequired: number; maxAttemptsAllowed: number; minCommonGeneralMarks: number; officialRuleText: string; admissionYear: { label: string } }[]>([]);
  const [progRules, setProgRules] = useState<{ id: string; name: string; eligibleStreamCodes: string[]; verificationStatus: string; isPublished: boolean; programme: { nameEn: string } }[]>([]);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [handbooks, setHandbooks] = useState<HandbookDoc[]>([]);
  const [verifQueue, setVerifQueue] = useState<VerificationRecord[]>([]);
  const [verifStatusFilter, setVerifStatusFilter] = useState("PENDING");
  const [universities, setUniversities] = useState<{ id: string; code: string; nameEn: string }[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [settings, setSettings] = useState<{ id: string; key: string; value: unknown; description: string | null }[]>([]);

  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [newUnivCode, setNewUnivCode] = useState("");
  const [newUnivName, setNewUnivName] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!loadingUser && (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN"))) {
      router.push("/login");
    }
  }, [loadingUser, user, router]);

  async function loadOverview() {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      const d = await res.json();
      setStats(d.stats);
    }
  }

  async function loadHandbooks() {
    const res = await fetch("/api/admin/handbooks");
    if (res.ok) {
      const d = await res.json();
      setHandbooks(d.handbooks || []);
    }
  }

  async function loadVerification(status = verifStatusFilter) {
    const res = await fetch(`/api/admin/verification?status=${status}`);
    if (res.ok) {
      const d = await res.json();
      setVerifQueue(d.records || []);
    }
  }

  async function loadUniversities() {
    const res = await fetch("/api/universities");
    if (res.ok) {
      const d = await res.json();
      setUniversities(d.universities || []);
    }
  }

  async function loadAudit() {
    const res = await fetch("/api/admin/audit-logs");
    if (res.ok) {
      const d = await res.json();
      setAuditLogs(d.logs || []);
    }
  }

  async function loadSettings() {
    const res = await fetch("/api/admin/settings");
    if (res.ok) {
      const d = await res.json();
      setSettings(d.settings || []);
    }
  }

  async function loadRules() {
    const [gr, pr] = await Promise.all([
      fetch("/api/admin/general-rules").then((r) => (r.ok ? r.json() : { rules: [] })),
      fetch("/api/admin/eligibility-rules").then((r) => (r.ok ? r.json() : { rules: [] })),
    ]);
    setGeneralRules(gr.rules || []);
    setProgRules(pr.rules || []);
  }

  useEffect(() => {
    if (user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN")) {
      loadOverview();
      loadHandbooks();
      loadVerification("PENDING");
      loadRules();
      loadUniversities();
      loadAudit();
      loadSettings();
    }
  }, [user]);

  async function handleUploadHandbook(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadFile) return;
    setUploading(true);
    setStatusMsg("");
    try {
      const fd = new FormData();
      fd.append("title", uploadTitle || uploadFile.name);
      fd.append("file", uploadFile);
      const res = await fetch("/api/admin/handbooks", { method: "POST", body: fd });
      if (res.ok) {
        setStatusMsg("Handbook uploaded and dispatched for extraction.");
        setUploadTitle("");
        setUploadFile(null);
        await loadHandbooks();
        await loadOverview();
      } else {
        const d = await res.json();
        setStatusMsg(d.error || "Upload failed");
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleVerify(cutoffId: string, status: "VERIFIED" | "REJECTED") {
    const res = await fetch("/api/admin/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cutoffId,
        status,
        publish: status === "VERIFIED",
        notes: `Reviewed in Admin Portal (${status})`,
      }),
    });
    if (res.ok) {
      await loadVerification(verifStatusFilter);
      await loadOverview();
    }
  }

  async function handleCreateUniversity(e: React.FormEvent) {
    e.preventDefault();
    if (!newUnivCode || !newUnivName) return;
    const res = await fetch("/api/universities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: newUnivCode, nameEn: newUnivName }),
    });
    if (res.ok) {
      setNewUnivCode("");
      setNewUnivName("");
      await loadUniversities();
      await loadOverview();
    }
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
            <ShieldCheck className="h-3.5 w-3.5" /> {user.role}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">UGC Pathfinder Admin Portal</h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "overview", label: "Overview" },
          { id: "handbooks", label: "Handbook PDFs" },
          { id: "verification", label: "Data Verification" },
          { id: "rules", label: "Eligibility Rules" },
          { id: "universities", label: "Universities" },
          { id: "audit", label: "Audit Logs" },
          { id: "settings", label: "System Settings" },
        ].map((tItem) => (
          <button
            key={tItem.id}
            onClick={() => setTab(tItem.id as typeof tab)}
            className={`ui-press rounded-lg px-4 py-2 text-xs font-semibold ${
              tab === tItem.id
                ? "bg-blue-900 text-white"
                : "bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="mt-4 rounded-lg bg-blue-50 p-3 text-xs font-semibold text-blue-900">
          {statusMsg}
        </div>
      )}

      {/* Overview Tab */}
      {tab === "overview" && stats && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Students", val: stats.totalStudents },
            { label: "Total Universities", val: stats.totalUniversities },
            { label: "Degree Programmes", val: stats.totalProgrammes },
            { label: "Official Uni-Codes", val: stats.totalUniCodes },
            { label: "Admission Years", val: stats.admissionYearsCount },
            { label: "Historical Cut-Offs", val: stats.totalCutoffs },
            { label: "Pending Verification", val: stats.pendingCutoffs },
            { label: "Uploaded Handbooks", val: stats.handbooksCount },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{kpi.val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Handbooks Tab */}
      {tab === "handbooks" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleUploadHandbook}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FileUp className="h-4 w-4 text-blue-900" /> Upload UGC Handbook PDF
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Document Title (e.g. UGC Handbook 2026/2027)"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={uploading || !uploadFile}
                className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {uploading ? "Uploading & Processing..." : "Upload & Extract"}
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">File Name</th>
                  <th className="px-4 py-3">Pages</th>
                  <th className="px-4 py-3">Extraction</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Cut-Offs Linked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {handbooks.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">{h.title}</td>
                    <td className="px-4 py-3 text-slate-600">{h.fileName}</td>
                    <td className="px-4 py-3">{h.pageCount ?? "-"}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-900">
                        {h.extractionStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-teal-50 px-2 py-0.5 font-semibold text-teal-800">
                        {h.verificationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold">{h._count.historicalCutoffs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Verification Tab */}
      {tab === "verification" && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center gap-3">
            <select
              value={verifStatusFilter}
              onChange={(e) => {
                setVerifStatusFilter(e.target.value);
                loadVerification(e.target.value);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="PENDING">Pending</option>
              <option value="NEEDS_REVIEW">Needs Review</option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3">Uni-Code</th>
                  <th className="px-4 py-3">District</th>
                  <th className="px-4 py-3">Raw Value</th>
                  <th className="px-4 py-3">Method / Page</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {verifQueue.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No records with status {verifStatusFilter}.
                    </td>
                  </tr>
                ) : (
                  verifQueue.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 font-semibold">{r.admissionYear.label}</td>
                      <td className="px-4 py-2.5">
                        <span className="font-bold text-blue-900">{r.uniCode.code}</span>{" "}
                        {r.uniCode.programme.nameEn}
                      </td>
                      <td className="px-4 py-2.5">{r.district.nameEn}</td>
                      <td className="px-4 py-2.5 font-mono font-bold">{r.rawValue}</td>
                      <td className="px-4 py-2.5 text-slate-500">
                        {r.extractionMethod} (p. {r.sourcePageNumber ?? "-"})
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleVerify(r.id, "VERIFIED")}
                            className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-1 text-teal-800 hover:bg-teal-100"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => handleVerify(r.id, "REJECTED")}
                            className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-1 text-red-700 hover:bg-red-100"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Eligibility Rules Tab */}
      {tab === "rules" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">General Eligibility Rules (By Admission Year)</h2>
            <div className="mt-4 space-y-3">
              {generalRules.map((gr) => (
                <div key={gr.id} className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-xs">
                  <div className="font-bold text-blue-900">Admission Year {gr.admissionYear.label}</div>
                  <div className="mt-1 text-slate-700">
                    Min Subjects: {gr.minSubjectsRequired} | Max Attempts: {gr.maxAttemptsAllowed} | Common General Min: {gr.minCommonGeneralMarks}%
                  </div>
                  <p className="mt-2 text-slate-600">{gr.officialRuleText}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Rule Name</th>
                  <th className="px-4 py-3">Programme</th>
                  <th className="px-4 py-3">Streams</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Published</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {progRules.map((pr) => (
                  <tr key={pr.id}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{pr.name}</td>
                    <td className="px-4 py-2.5">{pr.programme.nameEn}</td>
                    <td className="px-4 py-2.5 font-mono">{pr.eligibleStreamCodes.join(", ") || "-"}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded bg-teal-50 px-2 py-0.5 font-semibold text-teal-800">
                        {pr.verificationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">{pr.isPublished ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Universities Tab */}
      {tab === "universities" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleCreateUniversity}
            className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <input
              type="text"
              placeholder="Code (e.g. UOC)"
              value={newUnivCode}
              onChange={(e) => setNewUnivCode(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="University Official Name"
              value={newUnivName}
              onChange={(e) => setNewUnivName(e.target.value)}
              className="min-w-64 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Add University
            </button>
          </form>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {universities.map((u) => (
              <div key={u.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-blue-900" />
                  <span className="text-xs font-bold text-blue-900">{u.code}</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{u.nameEn}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Audit Logs Tab */}
      {tab === "audit" && (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 text-slate-500">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5">{l.actorUser?.email || "System"}</td>
                  <td className="px-4 py-2.5 font-bold text-blue-900">{l.action}</td>
                  <td className="px-4 py-2.5 text-slate-700">
                    {l.entityType} ({l.entityId})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Settings Tab */}
      {tab === "settings" && (
        <div className="mt-6 space-y-3">
          {settings.map((s) => (
            <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Settings className="h-4 w-4 text-blue-900" /> {s.key}
              </div>
              <p className="mt-1 text-xs text-slate-600">{s.description}</p>
              <pre className="mt-2 overflow-x-auto rounded bg-slate-50 p-2 text-xs text-slate-800">
                {JSON.stringify(s.value, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
