"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, CheckCircle2, FileText, ListOrdered, TrendingUp } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function HomePage() {
  const { t } = useApp();
  const router = useRouter();
  const [quickCode, setQuickCode] = useState("");

  const streams = [
    { code: "BIO", name: "Biological Science", disciplines: "Medicine, Dental Surgery, Veterinary Science, Agriculture, Biological Sciences" },
    { code: "PHY", name: "Physical Science", disciplines: "Engineering, Computer Science, Physical Sciences, Surveying, Architecture" },
    { code: "COM", name: "Commerce", disciplines: "Management, Commerce, Financial Engineering, Business Information Systems" },
    { code: "ART", name: "Arts", disciplines: "Arts (All-Island Merit), Law, Mass Media, Performing Arts, Social Work" },
    { code: "ET", name: "Engineering Technology", disciplines: "Bachelor of Engineering Technology (BET), Information & Communication Technology" },
    { code: "BST", name: "Biosystems Technology", disciplines: "Biosystems Technology, Agricultural Technology & Management" },
  ];

  const steps = [
    {
      num: "01",
      title: "Enter your A/L results",
      desc: "Select your examination year, stream, three subjects, sitting, attempt count, and Common General Paper mark. Z-Score is optional.",
      icon: FileText,
    },
    {
      num: "02",
      title: "Verify general & course eligibility",
      desc: "Check 2025/2026 UGC minimum requirements separately from programme-specific subject grades and aptitude tests.",
      icon: CheckCircle2,
    },
    {
      num: "03",
      title: "Compare historical cut-offs",
      desc: "If you have an official Z-Score, inspect verified 2023/2024 and 2024/2025 district cut-offs with source page numbers.",
      icon: TrendingUp,
    },
    {
      num: "04",
      title: "Organize your preference list",
      desc: "Arrange Uni-Codes in your own chosen priority order, save multiple lists, and export a PDF reference.",
      icon: ListOrdered,
    },
  ];

  const faqs = [
    {
      q: "Can I find eligible university courses with 3S passes without a Z-Score?",
      a: "Yes. Use the 3S University Course Finder to check general minimum eligibility and programme-specific subject rules without entering a Z-Score.",
    },
    {
      q: "Does UGC Pathfinder calculate my Z-Score from raw marks?",
      a: "No. Official Z-Scores are issued solely by the Department of Examinations / UGC. Enter your official Z-Score only if you wish to compare historical cut-offs.",
    },
    {
      q: "Does meeting a past cut-off or subject rule guarantee admission?",
      a: "No. Final selection depends on the official UGC admission process, available places, district quotas, and your submitted preference order.",
    },
  ];

  function handleQuickLookup(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    if (!cleaned) {
      router.push("/explorer");
      return;
    }
    if (/^\d{3}[A-Z]$/.test(cleaned)) {
      router.push(`/programmes/${encodeURIComponent(cleaned)}`);
    } else {
      router.push(`/explorer`);
    }
  }

  return (
    <div>
      {/* Hero Section: Asymmetric Academic Reference Desk */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-[#0F766E]">
              {t.cycleBadge} — Based on Official UGC Student Handbooks
            </p>
            <h1 className="font-display mt-3 text-4xl font-bold tracking-tight text-[#0F1B33] sm:text-5xl sm:leading-[1.12]">
              {t.hero.headline}
            </h1>
            <p className="mt-5 max-w-prose text-base leading-relaxed text-slate-600 sm:text-lg">
              {t.hero.subheadline}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/course-finder"
                className="ui-press rounded-md bg-[#164293] px-6 py-3 text-sm font-semibold text-white hover:bg-[#103272]"
              >
                {t.hero.ctaPrimary}
              </Link>
              <Link
                href="/explorer"
                className="ui-press rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0F1B33] hover:bg-slate-50"
              >
                {t.hero.ctaSecondary}
              </Link>
            </div>
          </div>

          {/* Centerpiece: Quick Handbook Lookup Desk */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-6">
              <h2 className="font-display text-lg font-bold text-[#0F1B33]">
                Quick Handbook Lookup
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Jump directly to a Uni-Code (e.g. 001A, 008G, 012T) or start the 3S eligibility check.
              </p>

              <form onSubmit={handleQuickLookup} className="mt-4 flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={quickCode}
                    onChange={(e) => setQuickCode(e.target.value)}
                    placeholder="Enter Uni-Code (e.g. 001A)"
                    className="font-mono-code w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-[#0F1B33] placeholder:font-sans"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-md bg-[#0F1B33] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Open
                </button>
              </form>

              <div className="mt-5 border-t border-slate-200 pt-4">
                <p className="text-xs font-semibold text-slate-700">Verified Handbook Datasets</p>
                <div className="mt-2.5 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <span className="font-mono-code block text-base font-bold text-[#164293]">
                      2025/2026
                    </span>
                    <span className="text-slate-600">Admission Rules &amp; 2024/25 Cut-offs</span>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <span className="font-mono-code block text-base font-bold text-[#0F766E]">
                      10,825
                    </span>
                    <span className="text-slate-600">Verified District Cut-off Records</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Admission Guidance Sequence */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-[#0F1B33]">
            Four-step admission guidance workflow
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Subject eligibility and historical Z-Score comparisons are evaluated independently so you never confuse minimum qualifications with past cut-off competition.
          </p>
        </div>

        <div className="mt-10 grid gap-8 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="font-mono-code text-xs font-semibold text-[#164293]">
                      Step {s.num}
                    </span>
                    <Icon className="h-4 w-4 text-slate-500" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#0F1B33]">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported A/L Streams Table */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0F1B33]">
                Supported G.C.E. (A/L) Streams
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Browse degree programmes across all six UGC admission streams.
              </p>
            </div>
            <Link
              href="/explorer"
              className="text-sm font-semibold text-[#164293] hover:underline"
            >
              Browse all Uni-Codes
            </Link>
          </div>

          <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#FAFBFD] text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">A/L Stream</th>
                  <th className="px-4 py-3">Representative Degree Disciplines</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {streams.map((st) => (
                  <tr key={st.code} className="hover:bg-slate-50/70">
                    <td className="font-mono-code px-4 py-3 text-xs font-bold text-[#164293]">
                      {st.code}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0F1B33]">{st.name}</td>
                    <td className="px-4 py-3 text-slate-600">{st.disciplines}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Plain-Spoken FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h2 className="font-display text-2xl font-bold text-[#0F1B33]">
            Frequently Asked Questions
          </h2>
          <Link href="/faq" className="text-sm font-semibold text-[#164293] hover:underline">
            All FAQs
          </Link>
        </div>
        <div className="divide-y divide-slate-200">
          {faqs.map((item, i) => (
            <div key={i} className="py-5">
              <h3 className="text-sm font-bold text-[#0F1B33]">{item.q}</h3>
              <p className="mt-1.5 max-w-prose text-sm text-slate-600">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
