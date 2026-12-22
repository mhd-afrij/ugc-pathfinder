"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DICTIONARIES, Dictionary, Locale } from "@/lib/i18n";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  preferredLanguage: string;
  role: "PUBLIC" | "STUDENT" | "ADMIN" | "SUPER_ADMIN";
}

interface AppContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: Dictionary;
  user: AuthUser | null;
  loadingUser: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("ugc_locale") : null;
    if (saved === "en" || saved === "ta" || saved === "si") {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    if (typeof window !== "undefined") {
      localStorage.setItem("ugc_locale", l);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.location.href = "/";
  }, []);

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        t: DICTIONARIES[locale],
        user,
        loadingUser,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
