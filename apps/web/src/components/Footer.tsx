"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { useApp } from "./AppProvider";

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
            <p className="max-w-4xl leading-relaxed">{t.disclaimer}</p>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-6 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-base font-bold text-[#0F1B33]">{t.appName}</p>
            <p className="text-xs text-slate-500">
              Sri Lanka University Admission Guidance System — {t.cycleBadge}
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs font-medium text-slate-600">
            <Link href="/about" className="hover:text-[#164293]">
              {t.nav.about}
            </Link>
            <Link href="/methodology" className="hover:text-[#164293]">
              {t.nav.methodology}
            </Link>
            <Link href="/faq" className="hover:text-[#164293]">
              {t.nav.faq}
            </Link>
            <Link href="/disclaimer" className="hover:text-[#164293]">
              Disclaimer
            </Link>
            <Link href="/course-finder" className="hover:text-[#164293]">
              3S Course Finder
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
