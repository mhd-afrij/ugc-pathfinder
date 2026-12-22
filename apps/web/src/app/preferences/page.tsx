"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Download, Plus, Trash2 } from "lucide-react";
import { jsPDF } from "jspdf";
import { useApp } from "@/components/AppProvider";

interface UniCodeOption {
  id: string;
  code: string;
  programme: { nameEn: string };
  university: { nameEn: string };
}

interface PreferenceList {
  id: string;
  name: string;
  preferences: {
    id: string;
    rankOrder: number;
    uniCode: UniCodeOption;
  }[];
}

export default function PreferenceBuilderPage() {
  const { user, loadingUser, t } = useApp();
  const router = useRouter();
  const [lists, setLists] = useState<PreferenceList[]>([]);
  const [activeListId, setActiveListId] = useState("");
  const [newListName, setNewListName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UniCodeOption[]>([]);
  const [items, setItems] = useState<UniCodeOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!loadingUser && !user) {
      router.push("/login");
    }
  }, [loadingUser, user, router]);

  async function loadLists() {
    const res = await fetch("/api/preferences");
    if (res.ok) {
      const d = await res.json();
      setLists(d.lists || []);
      if (d.lists?.length > 0) {
        const first = d.lists[0];
        setActiveListId(first.id);
        setItems(first.preferences.map((p: { uniCode: UniCodeOption }) => p.uniCode));
      }
    }
  }

  useEffect(() => {
    if (user) loadLists();
  }, [user]);

  useEffect(() => {
    const params = new URLSearchParams({ pageSize: "15" });
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    fetch(`/api/programmes?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setSearchResults(d.items || []));
  }, [searchQuery]);

  async function createList(e: React.FormEvent) {
    e.preventDefault();
    if (!newListName.trim()) return;
    const res = await fetch("/api/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newListName.trim(), uniCodeIds: [] }),
    });
    if (res.ok) {
      const d = await res.json();
      setNewListName("");
      setLists((prev) => [d.list, ...prev]);
      setActiveListId(d.list.id);
      setItems([]);
    }
  }

  function addItem(uc: UniCodeOption) {
    if (items.some((i) => i.id === uc.id)) return;
    setItems((prev) => [...prev, uc]);
  }

  function moveItem(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    setItems(next);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function saveOrder() {
    if (!activeListId) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listId: activeListId,
          uniCodeIds: items.map((i) => i.id),
        }),
      });
      if (res.ok) {
        setMessage("Preference list order saved.");
        await loadLists();
      }
    } finally {
      setSaving(false);
    }
  }

  function exportPdf() {
    const doc = new jsPDF();
    const listName = lists.find((l) => l.id === activeListId)?.name || "Preference List";
    doc.setFontSize(16);
    doc.text(`UGC Pathfinder — ${listName}`, 14, 18);
    doc.setFontSize(10);
    doc.text(`Student: ${user?.fullName || ""} (${user?.email || ""})`, 14, 26);
    doc.text("Note: Student-controlled preference order. Not an official UGC submission.", 14, 32);

    let y = 42;
    items.forEach((item, idx) => {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(10);
      doc.text(
        `${idx + 1}. [${item.code}] ${item.programme.nameEn} — ${item.university.nameEn}`,
        14,
        y
      );
      y += 7;
    });

    doc.save(`ugc-preference-list-${Date.now()}.pdf`);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{t.nav.preferences}</h1>
          <p className="mt-1 text-sm text-slate-600">
            You control the exact preference order of your Uni-Codes. Export as PDF anytime.
          </p>
        </div>
        {activeListId && (
          <div className="flex gap-2">
            <button
              onClick={saveOrder}
              disabled={saving}
              className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              {saving ? "Saving..." : "Save List"}
            </button>
            <button
              onClick={exportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> {t.common.exportPdf}
            </button>
          </div>
        )}
      </div>

      {message && (
        <div className="mt-4 rounded-lg bg-teal-50 p-3 text-xs font-semibold text-teal-800">
          {message}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Left: Lists & Search */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Your Preference Lists</h2>
            <form onSubmit={createList} className="mt-3 flex gap-2">
              <input
                type="text"
                placeholder="New list name..."
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Create
              </button>
            </form>
            <div className="mt-3 space-y-1.5">
              {lists.map((l) => (
                <button
                  key={l.id}
                  onClick={() => {
                    setActiveListId(l.id);
                    setItems(l.preferences.map((p) => p.uniCode));
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs font-semibold ${
                    activeListId === l.id
                      ? "bg-blue-50 text-blue-900"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {l.name} ({l.preferences.length})
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Add Programmes</h2>
            <input
              type="text"
              placeholder="Search Uni-Code or course..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto overscroll-contain">
              {searchResults.map((uc) => (
                <div
                  key={uc.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-blue-900">{uc.code}</span>{" "}
                    <span className="font-medium text-slate-800">{uc.programme.nameEn}</span>
                    <div className="text-[11px] text-slate-500">{uc.university.nameEn}</div>
                  </div>
                  <button
                    onClick={() => addItem(uc)}
                    disabled={!activeListId}
                    className="rounded bg-teal-50 p-1.5 text-teal-800 hover:bg-teal-100 disabled:opacity-40"
                    title="Add to list"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Ordered Preferences */}
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Preference Order ({items.length} Uni-Codes)
            </h2>
            {!activeListId ? (
              <p className="mt-4 text-sm text-slate-500">
                Create or select a preference list on the left to start adding Uni-Codes.
              </p>
            ) : items.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No programmes added yet. Use the search panel to add programmes.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-900 text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {item.code} — {item.programme.nameEn}
                        </div>
                        <div className="text-xs text-slate-600">{item.university.nameEn}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        className="rounded p-1.5 text-slate-600 hover:bg-white disabled:opacity-30"
                        title="Move Up"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === items.length - 1}
                        className="rounded p-1.5 text-slate-600 hover:bg-white disabled:opacity-30"
                        title="Move Down"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => removeItem(idx)}
                        className="rounded p-1.5 text-red-600 hover:bg-red-50"
                        title="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
