"use client";

import React, { useState } from "react";
import Link from "next/link";
import AdminSidebar from "@/components/AdminSidebar";

interface NotifPref {
  id: string;
  title: string;
  subtitle: string;
  enabled: boolean;
}

const INITIAL_PREFS: NotifPref[] = [
  {
    id: "np-1",
    title: "New order placed",
    subtitle: "Alert whenever a customer completes a COD order.",
    enabled: true,
  },
  {
    id: "np-2",
    title: "Low stock warning",
    subtitle: "Notify when a product drops below 5 units in stock.",
    enabled: true,
  },
  {
    id: "np-3",
    title: "Return & refund requests",
    subtitle: "Alert when a customer submits a new RMA return.",
    enabled: true,
  },
  {
    id: "np-4",
    title: "Weekly performance digest",
    subtitle: "Summary of revenue, orders, and top products.",
    enabled: false,
  },
];

export default function AdminNotificationsPage() {
  const [prefs, setPrefs] = useState<NotifPref[]>(INITIAL_PREFS);

  const togglePref = (id: string) => {
    setPrefs((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Alert Preferences
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>🛍️</span>
            <span>Beautys Store</span>
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Notifications
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Choose which store alerts you receive.
            </p>
          </div>

          <section className="bg-white border border-slate-200/80 rounded-xl p-5 max-w-2xl divide-y divide-slate-100">
            {prefs.map((p) => (
              <div
                key={p.id}
                className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{p.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {p.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => togglePref(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    p.enabled
                      ? "bg-[#111827] text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {p.enabled ? "Enabled" : "Off"}
                </button>
              </div>
            ))}
          </section>
        </main>
      </div>
    </div>
  );
}
