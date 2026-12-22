"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Request failed");
      return;
    }
    setMessage(d.message);
    if (d.devResetToken) {
      setToken(d.devResetToken);
    }
    setStep("reset");
  }

  async function submitReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Reset failed");
      return;
    }
    setStep("done");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Reset Password</h1>
        {error && <div className="mt-3 rounded bg-red-50 p-2 text-xs text-red-700">{error}</div>}
        {message && <div className="mt-3 rounded bg-blue-50 p-2 text-xs text-blue-900">{message}</div>}

        {step === "request" && (
          <form onSubmit={requestReset} className="mt-5 space-y-4">
            <input
              type="email"
              required
              placeholder="Enter your account email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-900 py-2 text-sm font-semibold text-white"
            >
              Request Reset Token
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={submitReset} className="mt-5 space-y-4">
            <input
              type="text"
              required
              placeholder="Reset Token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="New Password (min 8 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-900 py-2 text-sm font-semibold text-white"
            >
              Confirm Password Reset
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="mt-5 text-sm text-teal-800">
            Password updated successfully.{" "}
            <Link href="/login" className="font-semibold text-blue-900 underline">
              Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
