"use client";

import React, { useState } from "react";
import Link from "next/link";
import AdminSidebar from "@/components/AdminSidebar";

export default function AdminSettingsPage() {
  const [storeName, setStoreName] = useState("Beautys.ma");
  const [storeEmail, setStoreEmail] = useState("contact@beautys.ma");
  const [currency, setCurrency] = useState("MAD (DH)");
  const [deliveryZone, setDeliveryZone] = useState("Salé, Rabat & Morocco");
  const [codEnabled, setCodEnabled] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Store Configuration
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Settings
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Configure store profile, currency, and delivery preferences.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSave}
            className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 max-w-2xl space-y-5 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Store name
                </label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Support email
                </label>
                <input
                  type="email"
                  value={storeEmail}
                  onChange={(e) => setStoreEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Default currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                >
                  <option value="MAD (DH)">MAD (DH)</option>
                  <option value="EUR (€)">EUR (€)</option>
                  <option value="USD ($)">USD ($)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Primary delivery area
                </label>
                <input
                  type="text"
                  value={deliveryZone}
                  onChange={(e) => setDeliveryZone(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={codEnabled}
                onChange={(e) => setCodEnabled(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-[#111827]"
              />
              <span className="font-semibold text-slate-800">
                Enable Cash on Delivery (COD) checkout
              </span>
            </label>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Save settings
              </button>
              {saved && (
                <span className="text-xs font-semibold text-emerald-600">
                  ✓ Settings saved
                </span>
              )}
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
