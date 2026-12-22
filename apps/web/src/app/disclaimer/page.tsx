import React from "react";

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Official Disclaimer</h1>
      <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm leading-relaxed text-amber-950">
        <p className="font-semibold">
          UGC Pathfinder provides historical admission information and eligibility guidance for
          educational decision support. Historical cut-off marks are not guarantees of future
          admission. Final selection is determined by the official University Grants Commission
          admission process.
        </p>
        <p className="mt-4">
          Students should always verify final Uni-Codes, subject requirements, and deadlines in the
          official UGC Student Handbook for their target academic year before submitting their
          online university admission application.
        </p>
      </div>
    </div>
  );
}
