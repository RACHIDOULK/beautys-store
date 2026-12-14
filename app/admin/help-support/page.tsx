"use client";

import React, { useState } from "react";
import Link from "next/link";
import AdminSidebar from "@/components/AdminSidebar";

export default function AdminHelpSupportPage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSent(true);
    setSubject("");
    setMessage("");
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Documentation &amp; Support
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
              Help &amp; Support
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Guides and support resources for Beautys.ma dashboard.
            </p>
          </div>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 bg-white border border-slate-200/80 rounded-xl p-5 space-y-3 text-xs">
              <h2 className="text-sm font-bold text-slate-900">
                Quick Guides
              </h2>
              <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/60">
                <p className="font-semibold text-slate-800">
                  Managing COD Orders &amp; Shipments
                </p>
                <p className="text-slate-500 mt-0.5">
                  Update order status in Orders and track carrier delivery in
                  Shipments.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/60">
                <p className="font-semibold text-slate-800">
                  Creating Promo Codes &amp; Gift Cards
                </p>
                <p className="text-slate-500 mt-0.5">
                  Issue discounts, coupons, and gift cards with one-click copy
                  and CSV export.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="lg:col-span-6 bg-white border border-slate-200/80 rounded-xl p-5 space-y-3 text-xs"
            >
              <h2 className="text-sm font-bold text-slate-900">
                Contact Support
              </h2>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Topic
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Details
                </label>
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or issue..."
                  className="w-full p-3 rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  Send message
                </button>
                {sent && (
                  <span className="text-xs font-semibold text-emerald-600">
                    ✓ Message sent
                  </span>
                )}
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}
