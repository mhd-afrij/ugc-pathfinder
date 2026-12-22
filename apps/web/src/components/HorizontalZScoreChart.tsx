"use client";

import React from "react";
import { FormattedHistoricalRow, formatZScore } from "@/lib/result-presentation";

interface HorizontalZScoreChartProps {
  studentZScore: number;
  rows: FormattedHistoricalRow[];
  districtName: string;
}

export function HorizontalZScoreChart({
  studentZScore,
  rows,
  districtName,
}: HorizontalZScoreChartProps) {
  const numericRows = rows.filter((r) => r.numericCutoff !== null);
  if (numericRows.length === 0) return null;

  const allValues = [
    studentZScore,
    ...numericRows.map((r) => r.numericCutoff as number),
  ];

  // Consistent non-truncated scale: anchor at 0 when all values >= 0
  const rawMin = Math.min(0, ...allValues);
  const rawMax = Math.max(...allValues);
  const minDomain = rawMin < 0 ? Math.floor(rawMin * 2) / 2 - 0.5 : 0;
  const maxDomain = Math.max(Math.ceil(rawMax * 2) / 2, minDomain + 1);
  const span = maxDomain - minDomain || 1;

  const toPct = (val: number) =>
    Math.min(100, Math.max(0, ((val - minDomain) / span) * 100));

  const studentPct = toPct(studentZScore);

  // Generate 5 evenly spaced axis ticks
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) =>
    Number((minDomain + span * t).toFixed(2))
  );

  const srSummary = numericRows
    .map(
      (r) =>
        `${r.admissionYear}: Historical cut-off ${r.historicalCutoffDisplay}, Your Z-Score ${formatZScore(studentZScore)}, Difference ${r.differenceDisplay} (${r.comparisonStatus})`
    )
    .join(". ");

  return (
    <div
      className="rounded-md border border-slate-200 bg-[#FAFBFD] p-4"
      role="region"
      aria-label={`Horizontal Z-Score comparison chart for ${districtName}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h5 className="text-xs font-bold text-[#0F1B33]">
          Historical Z-Score Comparison — {districtName}
        </h5>
        <span className="text-[11px] text-slate-500">
          Consistent scale ({minDomain.toFixed(2)} to {maxDomain.toFixed(2)})
        </span>
      </div>

      {/* Legend */}
      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] text-slate-700">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-0.5 bg-[#0F766E]" />
          <span>
            Your Official Z-Score:{" "}
            <strong className="font-mono-code text-[#0F766E]">
              {formatZScore(studentZScore)}
            </strong>
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#164293]" />
          <span>Historical Cut-Off</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-4 rounded bg-slate-400" />
          <span>Difference Gap</span>
        </span>
      </div>

      {/* Rows */}
      <div className="mt-4 space-y-3.5">
        {numericRows.map((row) => {
          const cutoff = row.numericCutoff as number;
          const cutoffPct = toPct(cutoff);
          const leftPct = Math.min(studentPct, cutoffPct);
          const widthPct = Math.abs(cutoffPct - studentPct);
          const isBelow = (row.difference ?? 0) < 0;

          return (
            <div key={row.admissionYear} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0F1B33]">
                  {row.admissionYear}
                </span>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="text-slate-600">
                    Cut-Off:{" "}
                    <strong className="font-mono-code text-[#164293]">
                      {row.historicalCutoffDisplay}
                    </strong>
                  </span>
                  <span
                    className={`font-mono-code font-bold ${
                      isBelow ? "text-red-700" : "text-[#0F766E]"
                    }`}
                  >
                    Diff: {row.differenceDisplay}
                  </span>
                </div>
              </div>

              {/* Dot-and-Range Track */}
              <div
                className="relative h-6 w-full rounded bg-white ring-1 ring-slate-200"
                title={`${row.admissionYear}: Student ${formatZScore(studentZScore)} vs Cut-Off ${row.historicalCutoffDisplay} (Diff: ${row.differenceDisplay})`}
              >
                {/* Connector Range Bar */}
                <div
                  className={`absolute top-2.5 h-1 rounded ${
                    isBelow ? "bg-red-300" : "bg-teal-400"
                  }`}
                  style={{
                    left: `${leftPct}%`,
                    width: `${Math.max(widthPct, 0.5)}%`,
                  }}
                />

                {/* Student Z-Score Reference Marker */}
                <div
                  className="absolute bottom-0.5 top-0.5 w-0.5 bg-[#0F766E]"
                  style={{ left: `${studentPct}%` }}
                >
                  <span className="absolute -left-1 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0F766E]" />
                </div>

                {/* Historical Cut-Off Marker */}
                <div
                  className="absolute top-1.5 -ml-1.5 h-3 w-3 rounded-full border-2 border-white bg-[#164293] shadow-sm"
                  style={{ left: `${cutoffPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Axis Ticks */}
      <div className="mt-2 flex justify-between border-t border-slate-200 pt-1.5 text-[10px] font-mono-code text-slate-500">
        {ticks.map((tk) => (
          <span key={tk}>{tk.toFixed(2)}</span>
        ))}
      </div>

      {/* Screen-reader text alternative */}
      <p className="sr-only">{srSummary}</p>
    </div>
  );
}
