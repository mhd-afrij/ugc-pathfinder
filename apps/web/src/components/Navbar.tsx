"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, Menu, X, Globe, ShieldCheck, LogOut, User } from "lucide-react";
import { useApp } from "./AppProvider";
import { LOCALE_LABELS, Locale } from "@/lib/i18n";

export function Navbar() {
  const { locale, setLocale, t, user, logout } = useApp();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { href: "/course-finder", label: "3S Course Finder" },
    { href: "/explorer", label: t.nav.explorer },
    { href: "/cutoffs", label: t.nav.cutoffs },
    { href: "/eligibility", label: t.nav.eligibility },
    { href: "/zscore", label: t.nav.zscore },
    { href: "/preferences", label: t.nav.preferences },
  ];

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0F1B33] text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display block text-base font-bold text-[#0F1B33]">
              {t.appName}
            </span>
            <span className="block text-[11px] font-medium text-[#0F766E]">
              {t.cycleBadge}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border-[#164293] text-[#164293]"
                    : "border-transparent text-slate-600 hover:text-[#0F1B33]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {user && (
            <Link
              href="/dashboard"
              className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                pathname === "/dashboard"
                  ? "border-[#164293] text-[#164293]"
                  : "border-transparent text-slate-600 hover:text-[#0F1B33]"
              }`}
            >
              {t.nav.dashboard}
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                pathname.startsWith("/admin")
                  ? "border-[#B45309] text-[#B45309]"
                  : "border-transparent text-[#B45309] hover:text-amber-900"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              {t.nav.admin}
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#FAFBFD] px-2.5 py-1.5">
            <Globe className="h-3.5 w-3.5 text-slate-500" />
            <select
              aria-label="Language Switcher"
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
            >
              {(Object.keys(LOCALE_LABELS) as Locale[]).map((code) => (
                <option key={code} value={code}>
                  {LOCALE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0F1B33] hover:bg-slate-50"
              >
                <User className="h-3.5 w-3.5" />
                {user.fullName.split(" ")[0]}
              </Link>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.nav.logout}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="ui-press rounded-md bg-[#164293] px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-[#103272]"
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={() => setOpen(!open)}
          aria-label="Toggle Menu"
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
            {user && (
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {t.nav.dashboard}
              </Link>
            )}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-amber-800 hover:bg-amber-50"
              >
                {t.nav.admin}
              </Link>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <select
              aria-label="Mobile Language Switcher"
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="rounded border border-slate-200 px-2 py-1 text-xs font-medium"
            >
              {(Object.keys(LOCALE_LABELS) as Locale[]).map((code) => (
                <option key={code} value={code}>
                  {LOCALE_LABELS[code]}
                </option>
              ))}
            </select>
            {user ? (
              <button
                onClick={logout}
                className="rounded-md bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                {t.nav.logout}
              </button>
            ) : (
              <div className="flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="rounded-md bg-[#164293] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {t.nav.register}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
