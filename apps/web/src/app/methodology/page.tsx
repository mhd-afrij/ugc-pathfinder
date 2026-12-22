import React from "react";

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Methodology & Data Provenance</h1>
      <div className="mt-6 space-y-6 text-sm leading-relaxed text-slate-700">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">1. Eligibility Checking</h2>
          <p className="mt-2">
            Eligibility is evaluated strictly using a rules-based engine covering A/L stream, minimum
            passes, mandatory subjects, minimum grades, and aptitude/practical test requirements.
            Eligibility checking is kept completely separate from historical Z-Score comparisons.
          </p>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">2. Historical Z-Score Comparison</h2>
          <p className="mt-2">
            Students enter their officially issued Z-Score. UGC Pathfinder never attempts to calculate
            an official Z-Score from raw marks. Historical comparison uses the exact formula:
          </p>
          <p className="mt-3 rounded-lg bg-slate-100 p-3 font-mono text-xs text-slate-900">
            Student Z-Score Difference = Student Z-Score − Verified Historical Cut-off
          </p>
          <p className="mt-3">
            This difference is strictly a historical reference and is never converted into an
            admission probability or guarantee.
          </p>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">3. Source Provenance</h2>
          <p className="mt-2">
            Every historical cut-off record preserves its source UGC Student Handbook, admission year,
            page number, extraction method, and verification status.
          </p>
        </section>
      </div>
    </div>
  );
}
