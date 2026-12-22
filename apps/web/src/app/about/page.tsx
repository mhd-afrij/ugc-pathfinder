import React from "react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">About UGC Pathfinder</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-700">
        UGC Pathfinder is a multilingual Sri Lankan university admission guidance platform built for
        G.C.E. Advanced Level students preparing for the 2026/2027 admission cycle. It helps students
        understand subject eligibility rules, explore state university degree programmes and Uni-Codes,
        compare their officially issued Z-Score against verified historical cut-off marks, and
        organize their university preference lists.
      </p>
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Educational Decision Support Only</h2>
        <p className="mt-2 text-sm text-slate-600">
          UGC Pathfinder is an independent educational decision-support system and is not an official
          University Grants Commission (UGC) application portal. Official online applications and
          final selections are conducted solely by the UGC of Sri Lanka.
        </p>
      </div>
    </div>
  );
}
