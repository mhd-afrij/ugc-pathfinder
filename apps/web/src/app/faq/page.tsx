import React from "react";

export default function FaqPage() {
  const faqs = [
    {
      q: "What does NQC mean in historical cut-off tables?",
      a: "NQC stands for 'No Qualified Candidates'. It indicates either the district quota was already filled, places were filled by higher Z-scores from other districts, or no candidates from that district met minimum requirements.",
    },
    {
      q: "What does (*) mean next to a programme name?",
      a: "Courses marked with (*) are selected 100% on an All-Island Merit basis rather than district quotas.",
    },
    {
      q: "What does (#) mean next to a programme name?",
      a: "Courses marked with (#) require passing a subject-oriented Practical Test or Aptitude Test conducted by the respective university.",
    },
    {
      q: "Can UGC Pathfinder automatically order my preference list by admission chance?",
      a: "No. In line with UGC guidance, students must control their own preference order based on genuine academic interest.",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Frequently Asked Questions</h1>
      <div className="mt-8 space-y-4">
        {faqs.map((f, i) => (
          <div key={i} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">{f.q}</h2>
            <p className="mt-2 text-sm text-slate-600">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
