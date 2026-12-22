"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, CheckCircle2, ListOrdered, TrendingUp, UserCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface ProfilePayload {
  district: { nameEn: string } | null;
  stream: { nameEn: string } | null;
  examinationYear: { label: string } | null;
  officialZScore: string | null;
  results: { subject: { nameEn: string }; grade: string }[];
  savedCourses: { uniCode: { code: string; programme: { nameEn: string }; university: { nameEn: string } } }[];
  preferenceLists: { id: string; name: string; preferences: unknown[] }[];
}

export default function StudentDashboardPage() {
  const { user, loadingUser } = useApp();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfilePayload | null>(null);

  useEffect(() => {
    if (!loadingUser && !user) {
      router.push("/login");
    }
  }, [loadingUser, user, router]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/student-profile")
      .then((r) => r.json())
      .then((d) => setProfile(d.profile ?? null));
  }, [user]);

  if (!user) return null;

  const checks = [
    Boolean(profile?.examinationYear),
    Boolean(profile?.district),
    Boolean(profile?.stream),
    Boolean(profile?.officialZScore),
    (profile?.results?.length || 0) >= 3,
  ];
  const completionPct = Math.round((checks.filter(Boolean).length / checks.length) * 100);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Welcome, {user.fullName}</h1>
          <p className="mt-1 text-sm text-slate-600">Student Admission Guidance Dashboard</p>
        </div>
        <Link
          href="/profile"
          className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
        >
          Edit A/L Profile
        </Link>
      </div>

      {/* Profile Completion */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-slate-900">Profile Completion</span>
          <span className="text-sm font-bold text-teal-700">{completionPct}%</span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-teal-600 transition-[width] duration-300 ease-out"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        <div className="mt-4 grid gap-4 text-xs text-slate-600 sm:grid-cols-4">
          <div>
            <span className="block font-semibold text-slate-900">Exam Year</span>
            {profile?.examinationYear?.label || "Not set"}
          </div>
          <div>
            <span className="block font-semibold text-slate-900">District</span>
            {profile?.district?.nameEn || "Not set"}
          </div>
          <div>
            <span className="block font-semibold text-slate-900">A/L Stream</span>
            {profile?.stream?.nameEn || "Not set"}
          </div>
          <div>
            <span className="block font-semibold text-slate-900">Official Z-Score</span>
            {profile?.officialZScore || "Not set"}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link
          href="/eligibility"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-150 hover:border-blue-900"
        >
          <CheckCircle2 className="h-6 w-6 text-blue-900" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Check Eligibility</h2>
          <p className="mt-1 text-xs text-slate-600">Run rules-based A/L eligibility check.</p>
        </Link>
        <Link
          href="/zscore"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-150 hover:border-teal-700"
        >
          <TrendingUp className="h-6 w-6 text-teal-700" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Compare Z-Score</h2>
          <p className="mt-1 text-xs text-slate-600">Compare against verified historical cut-offs.</p>
        </Link>
        <Link
          href="/preferences"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-150 hover:border-blue-900"
        >
          <ListOrdered className="h-6 w-6 text-blue-900" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Preference Lists</h2>
          <p className="mt-1 text-xs text-slate-600">
            {profile?.preferenceLists?.length || 0} saved preference list(s)
          </p>
        </Link>
      </div>

      {/* Saved Programmes */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Bookmark className="h-4 w-4 text-teal-700" /> Saved Programmes (
          {profile?.savedCourses?.length || 0})
        </h2>
        {!profile?.savedCourses?.length ? (
          <p className="mt-3 text-xs text-slate-500">
            No saved programmes yet. Browse the{" "}
            <Link href="/explorer" className="font-semibold text-blue-900 underline">
              University Explorer
            </Link>{" "}
            to bookmark Uni-Codes.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {profile.savedCourses.map((s) => (
              <Link
                key={s.uniCode.code}
                href={`/programmes/${encodeURIComponent(s.uniCode.code)}`}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs hover:bg-blue-50"
              >
                <span className="font-bold text-blue-900">{s.uniCode.code}</span> —{" "}
                <span className="font-semibold text-slate-900">{s.uniCode.programme.nameEn}</span>
                <div className="text-[11px] text-slate-500">{s.uniCode.university.nameEn}</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
