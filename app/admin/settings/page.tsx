"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface StoreSettingsState {
  storeName: string;
  storeEmail: string;
  supportPhone: string;
  storeUrl: string;
  storeDescription: string;

  currency: string;
  timezone: string;
  weightUnit: string;
  orderNumberPrefix: string;

  guestCheckout: boolean;
  requirePhoneNumber: boolean;
  autoFulfillDigitalOrders: boolean;

  logoDataUrl: string;
  storeActive: boolean;
}

const DEFAULT_SETTINGS: StoreSettingsState = {
  storeName: "Beautys Store",
  storeEmail: "contact@beautys.ma",
  supportPhone: "+212 5 37 00 00 00",
  storeUrl: "beautys.ma",
  storeDescription:
    "Curated international cosmetics & skincare delivered across Salé, Rabat and Morocco.",

  currency: "MAD — Moroccan Dirham",
  timezone: "(GMT+01:00) Casablanca",
  weightUnit: "Kilograms (kg)",
  orderNumberPrefix: "#",

  guestCheckout: true,
  requirePhoneNumber: false,
  autoFulfillDigitalOrders: true,

  logoDataUrl: "",
  storeActive: true,
};

function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
        checked ? "bg-[#4F46E5]" : "bg-slate-200"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export default function AdminSettingsPage() {
  const [settings, setSettings] =
    useState<StoreSettingsState>(DEFAULT_SETTINGS);
  const [globalSearch, setGlobalSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    async function loadSettings() {
      try {
        const localSaved = window.localStorage.getItem(
          "beautys_store_settings"
        );
        if (localSaved) {
          setSettings((prev) => ({ ...prev, ...JSON.parse(localSaved) }));
        }
      } catch {
        // تجاهل خطأ التخزين المحلي
      }

      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (!error && data && data.config) {
        setSettings((prev) => ({
          ...prev,
          ...(data.config as Partial<StoreSettingsState>),
        }));
      }
    }

    loadSettings();
  }, []);

  const updateField = <K extends keyof StoreSettingsState>(
    key: K,
    value: StoreSettingsState[K]
  ) => {
    setSavedNotice(false);
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateField("logoDataUrl", reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveChanges = async () => {
    setSaving(true);
    setSavedNotice(false);

    try {
      window.localStorage.setItem(
        "beautys_store_settings",
        JSON.stringify(settings)
      );
    } catch {
      // تجاهل خطأ التخزين المحلي
    }

    await supabase.from("store_settings").upsert(
      [
        {
          id: "beautys-store",
          config: settings,
          updated_at: new Date().toISOString(),
        },
      ],
      { onConflict: "id" }
    );

    setSaving(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleToggleDeactivate = () => {
    setConfirmDeactivate(false);
    updateField("storeActive", !settings.storeActive);
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* الشريط العلوي */}
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-slate-100/90 border border-slate-200/60 rounded-lg px-3 py-1.5 w-full max-w-xs">
            <span className="text-xs text-slate-400">🔍</span>
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search anything..."
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <span className="text-[10px] text-slate-400 bg-white px-1.5 py-0.5 rounded border border-slate-200">
              /
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>🛍️</span>
              <span>{settings.storeName || "Beautys Store"}</span>
            </Link>
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
              R
            </div>
          </div>
        </header>

        {/* محتوى صفحة Settings */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Save changes */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Settings
                </h1>
                {!settings.storeActive && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-600">
                    Deactivated
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Configure your store&apos;s general information and preferences.
              </p>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
              {savedNotice && (
                <span className="text-xs font-semibold text-emerald-600">
                  Changes saved
                </span>
              )}
              <button
                type="button"
                onClick={handleSaveChanges}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>✓</span>
                <span>{saving ? "Saving..." : "Save changes"}</span>
              </button>
            </div>
          </div>

          {/* تخطيط العمود الرئيسي (يسار) والعمود الجانبي (يمين) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* العمود الأيسر */}
            <div className="xl:col-span-8 space-y-5">
              {/* Store information */}
              <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="text-sm font-bold text-slate-900">
                  Store information
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Store name
                    </label>
                    <input
                      type="text"
                      value={settings.storeName}
                      onChange={(e) => updateField("storeName", e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Store email
                    </label>
                    <input
                      type="email"
                      value={settings.storeEmail}
                      onChange={(e) =>
                        updateField("storeEmail", e.target.value)
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Support phone
                    </label>
                    <input
                      type="text"
                      value={settings.supportPhone}
                      onChange={(e) =>
                        updateField("supportPhone", e.target.value)
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Store URL
                    </label>
                    <input
                      type="text"
                      value={settings.storeUrl}
                      onChange={(e) => updateField("storeUrl", e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Store description
                  </label>
                  <textarea
                    rows={3}
                    value={settings.storeDescription}
                    onChange={(e) =>
                      updateField("storeDescription", e.target.value)
                    }
                    className="w-full p-3 rounded-lg border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </section>

              {/* Regional settings */}
              <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="text-sm font-bold text-slate-900">
                  Regional settings
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Currency
                    </label>
                    <select
                      value={settings.currency}
                      onChange={(e) => updateField("currency", e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white focus:outline-none focus:border-slate-400"
                    >
                      <option value="MAD — Moroccan Dirham">
                        MAD — Moroccan Dirham
                      </option>
                      <option value="USD — US Dollar">USD — US Dollar</option>
                      <option value="EUR — Euro">EUR — Euro</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Timezone
                    </label>
                    <select
                      value={settings.timezone}
                      onChange={(e) => updateField("timezone", e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white focus:outline-none focus:border-slate-400"
                    >
                      <option value="(GMT+01:00) Casablanca">
                        (GMT+01:00) Casablanca
                      </option>
                      <option value="(GMT+01:00) Paris">
                        (GMT+01:00) Paris
                      </option>
                      <option value="(GMT+00:00) UTC">
                        (GMT+00:00) UTC
                      </option>
                      <option value="(GMT-05:00) Eastern Time">
                        (GMT-05:00) Eastern Time
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Weight unit
                    </label>
                    <select
                      value={settings.weightUnit}
                      onChange={(e) =>
                        updateField("weightUnit", e.target.value)
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white focus:outline-none focus:border-slate-400"
                    >
                      <option value="Kilograms (kg)">Kilograms (kg)</option>
                      <option value="Grams (g)">Grams (g)</option>
                      <option value="Pounds (lb)">Pounds (lb)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Order number prefix
                    </label>
                    <input
                      type="text"
                      value={settings.orderNumberPrefix}
                      onChange={(e) =>
                        updateField("orderNumberPrefix", e.target.value)
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>
              </section>

              {/* Checkout preferences */}
              <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6">
                <h2 className="text-sm font-bold text-slate-900 mb-4">
                  Checkout preferences
                </h2>

                <div className="divide-y divide-slate-100">
                  <div className="py-3.5 first:pt-1 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Guest checkout
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Allow customers to check out without an account
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.guestCheckout}
                      onChange={() =>
                        updateField("guestCheckout", !settings.guestCheckout)
                      }
                      ariaLabel="Guest checkout"
                    />
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Require phone number
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Ask for a phone number at checkout
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.requirePhoneNumber}
                      onChange={() =>
                        updateField(
                          "requirePhoneNumber",
                          !settings.requirePhoneNumber
                        )
                      }
                      ariaLabel="Require phone number"
                    />
                  </div>

                  <div className="py-3.5 last:pb-1 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Auto-fulfill digital orders
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Skip manual review for digital-only orders
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.autoFulfillDigitalOrders}
                      onChange={() =>
                        updateField(
                          "autoFulfillDigitalOrders",
                          !settings.autoFulfillDigitalOrders
                        )
                      }
                      ariaLabel="Auto-fulfill digital orders"
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* العمود الأيمن: Store logo + Danger zone */}
            <div className="xl:col-span-4 space-y-5">
              {/* Store logo */}
              <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6">
                <h2 className="text-sm font-bold text-slate-900 mb-4">
                  Store logo
                </h2>

                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center shrink-0 overflow-hidden">
                    {settings.logoDataUrl ? (
                      <img
                        src={settings.logoDataUrl}
                        alt="Store logo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-base font-bold">🛍️</span>
                    )}
                  </div>

                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileChange}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <span>↑</span>
                    <span>Change</span>
                  </button>
                </div>
              </section>

              {/* Danger zone */}
              <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 space-y-3.5">
                <h2 className="text-sm font-bold text-rose-500">Danger zone</h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Deactivating your store hides it from customers immediately.
                  This can be reversed within 30 days.
                </p>

                {!confirmDeactivate ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeactivate(true)}
                    className="w-full py-2 px-4 rounded-lg border border-rose-200/90 bg-white text-xs font-semibold text-rose-500 hover:bg-rose-50/50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>⊘</span>
                    <span>
                      {settings.storeActive
                        ? "Deactivate store"
                        : "Reactivate store"}
                    </span>
                  </button>
                ) : (
                  <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/50 space-y-2.5 text-xs">
                    <p className="font-semibold text-rose-700">
                      Confirm{" "}
                      {settings.storeActive
                        ? "deactivating"
                        : "reactivating"}{" "}
                      the storefront?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleDeactivate}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeactivate(false)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        </main>

        {/* الفوتر السفلي */}
        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200/70 bg-white/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>© 2026 Beautys.ma. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/admin/settings" className="hover:text-slate-600">
              Privacy
            </Link>
            <Link href="/admin/settings" className="hover:text-slate-600">
              Terms
            </Link>
            <Link href="/admin/help-support" className="hover:text-slate-600">
              Help &amp; Support
            </Link>
            <span>v1.0.0</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
