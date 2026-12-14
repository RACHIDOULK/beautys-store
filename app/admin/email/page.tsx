"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface DbEmailRow {
  id: string;
  subject?: string | null;
  preview_text?: string | null;
  audience?: string | null;
  sent_label?: string | null;
  open_rate?: number | null;
  click_rate?: number | null;
  status?: string | null;
  created_at?: string;
}

interface EmailCampaignRow {
  id: string;
  subject: string;
  previewText: string;
  audience: string;
  sentLabel: string;
  openRate: number | null;
  clickRate: number | null;
  status: "sent" | "scheduled" | "draft";
}

type EmailTab = "all" | "sent" | "scheduled" | "draft";

function normalizeEmailStatus(
  raw?: string | null
): "sent" | "scheduled" | "draft" {
  const s = (raw || "").toLowerCase().trim();
  if (s === "scheduled") return "scheduled";
  if (s === "draft") return "draft";
  return "sent";
}

const INITIAL_BEAUTYS_EMAILS: EmailCampaignRow[] = [
  {
    id: "em-1",
    subject: "Winter Skincare Launch",
    previewText: "New hydrating serums & creams for the season are here",
    audience: "All subscribers",
    sentLabel: "Dec 08, 2026",
    openRate: 42.1,
    clickRate: 12.4,
    status: "sent",
  },
  {
    id: "em-2",
    subject: "Weekly Digest #38",
    previewText: "Your weekly beauty picks from Beautys.ma",
    audience: "Newsletter list",
    sentLabel: "Dec 04, 2026",
    openRate: 38.6,
    clickRate: 9.8,
    status: "sent",
  },
  {
    id: "em-3",
    subject: "VIP Holiday Preview",
    previewText: "Get ready — early access starts soon",
    audience: "VIP segment",
    sentLabel: "Dec 18, 2026",
    openRate: null,
    clickRate: null,
    status: "scheduled",
  },
  {
    id: "em-4",
    subject: "Cart Reminder Series",
    previewText: "You left something in your cart",
    audience: "Abandoned carts",
    sentLabel: "Ongoing",
    openRate: 51.2,
    clickRate: 22.4,
    status: "sent",
  },
  {
    id: "em-5",
    subject: "Welcome Series — Email 1",
    previewText: "Welcome to Beautys.ma!",
    audience: "New subscribers",
    sentLabel: "Ongoing",
    openRate: 58.9,
    clickRate: 19.1,
    status: "sent",
  },
  {
    id: "em-6",
    subject: "Holiday Gift Guide",
    previewText: "5 gift ideas your friends will love",
    audience: "All subscribers",
    sentLabel: "—",
    openRate: null,
    clickRate: null,
    status: "draft",
  },
];

export default function AdminEmailMarketingPage() {
  const [emails, setEmails] = useState<EmailCampaignRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [emailSearch, setEmailSearch] = useState("");
  const [activeTab, setActiveTab] = useState<EmailTab>("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formSubject, setFormSubject] = useState("");
  const [formPreview, setFormPreview] = useState("");
  const [formAudience, setFormAudience] = useState("All subscribers");
  const [formSentLabel, setFormSentLabel] = useState("Dec 15, 2026");
  const [formOpenRate, setFormOpenRate] = useState("44.0");
  const [formClickRate, setFormClickRate] = useState("15.2");
  const [formStatus, setFormStatus] = useState<
    "sent" | "scheduled" | "draft"
  >("sent");

  useEffect(() => {
    async function loadEmails() {
      setLoading(true);
      const { data, error } = await supabase
        .from("email_campaigns")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        const mapped = (data as DbEmailRow[]).map((row, idx) => {
          const st = normalizeEmailStatus(row.status);
          return {
            id: row.id || `em-${idx}`,
            subject: (row.subject || "Beautys Newsletter").trim(),
            previewText: (
              row.preview_text || "Latest beauty offers & tips"
            ).trim(),
            audience: (row.audience || "All subscribers").trim(),
            sentLabel:
              (row.sent_label || "").trim() ||
              (st === "draft" ? "—" : "Ongoing"),
            openRate:
              row.open_rate === null || row.open_rate === undefined
                ? null
                : Number(row.open_rate),
            clickRate:
              row.click_rate === null || row.click_rate === undefined
                ? null
                : Number(row.click_rate),
            status: st,
          };
        });
        setEmails(mapped);
      } else {
        setEmails(INITIAL_BEAUTYS_EMAILS);
      }
      setLoading(false);
    }

    loadEmails();
  }, []);

  const stats = useMemo(() => {
    let sent = 0;
    let scheduled = 0;
    let draft = 0;
    let openSum = 0;
    let openCount = 0;
    let clickSum = 0;
    let clickCount = 0;

    for (const em of emails) {
      if (em.status === "sent") sent += 1;
      else if (em.status === "scheduled") scheduled += 1;
      else if (em.status === "draft") draft += 1;

      if (typeof em.openRate === "number" && !Number.isNaN(em.openRate)) {
        openSum += em.openRate;
        openCount += 1;
      }
      if (typeof em.clickRate === "number" && !Number.isNaN(em.clickRate)) {
        clickSum += em.clickRate;
        clickCount += 1;
      }
    }

    const avgOpen = openCount > 0 ? (openSum / openCount).toFixed(1) : "0.0";
    const avgClick =
      clickCount > 0 ? (clickSum / clickCount).toFixed(1) : "0.0";

    return {
      all: emails.length,
      sent,
      scheduled,
      draft,
      subscribers: 18240 + emails.length * 12,
      avgOpen,
      avgClick,
      unsubscribeRate: "0.4%",
    };
  }, [emails]);

  const filteredEmails = useMemo(() => {
    const q = `${emailSearch} ${globalSearch}`.trim().toLowerCase();
    return emails.filter((em) => {
      if (activeTab !== "all" && em.status !== activeTab) return false;
      if (q) {
        const match =
          em.subject.toLowerCase().includes(q) ||
          em.previewText.toLowerCase().includes(q) ||
          em.audience.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [emails, emailSearch, globalSearch, activeTab]);

  const openNewModal = () => {
    setEditingId(null);
    setFormSubject("");
    setFormPreview("");
    setFormAudience("All subscribers");
    setFormSentLabel("Dec 15, 2026");
    setFormOpenRate("44.0");
    setFormClickRate("15.2");
    setFormStatus("sent");
    setIsModalOpen(true);
  };

  const openEditModal = (em: EmailCampaignRow) => {
    setEditingId(em.id);
    setFormSubject(em.subject);
    setFormPreview(em.previewText);
    setFormAudience(em.audience);
    setFormSentLabel(em.sentLabel);
    setFormOpenRate(em.openRate !== null ? String(em.openRate) : "");
    setFormClickRate(em.clickRate !== null ? String(em.clickRate) : "");
    setFormStatus(em.status);
    setIsModalOpen(true);
  };

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSubject.trim()) return;

    const cleanSent =
      formSentLabel.trim() ||
      (formStatus === "draft" ? "—" : "Ongoing");
    const openNum =
      formStatus !== "sent" || formOpenRate.trim() === ""
        ? null
        : Number(formOpenRate);
    const clickNum =
      formStatus !== "sent" || formClickRate.trim() === ""
        ? null
        : Number(formClickRate);

    if (editingId) {
      setEmails((prev) =>
        prev.map((row) =>
          row.id === editingId
            ? {
                ...row,
                subject: formSubject.trim(),
                previewText: formPreview.trim() || "Beautys.ma update",
                audience: formAudience.trim() || "All subscribers",
                sentLabel: cleanSent,
                openRate: openNum,
                clickRate: clickNum,
                status: formStatus,
              }
            : row
        )
      );

      await supabase
        .from("email_campaigns")
        .update({
          subject: formSubject.trim(),
          preview_text: formPreview.trim() || "Beautys.ma update",
          audience: formAudience.trim() || "All subscribers",
          sent_label: cleanSent,
          open_rate: openNum,
          click_rate: clickNum,
          status: formStatus,
        })
        .eq("id", editingId);
    } else {
      const created: EmailCampaignRow = {
        id: `em-${Date.now()}`,
        subject: formSubject.trim(),
        previewText: formPreview.trim() || "Beautys.ma update",
        audience: formAudience.trim() || "All subscribers",
        sentLabel: cleanSent,
        openRate: openNum,
        clickRate: clickNum,
        status: formStatus,
      };

      setEmails((prev) => [created, ...prev]);

      await supabase.from("email_campaigns").insert([
        {
          subject: created.subject,
          preview_text: created.previewText,
          audience: created.audience,
          sent_label: created.sentLabel,
          open_rate: created.openRate,
          click_rate: created.clickRate,
          status: created.status,
        },
      ]);
    }

    setIsModalOpen(false);
  };

  const handleExportCsv = () => {
    const rows = filteredEmails.map((em) => [
      em.subject,
      em.previewText,
      em.audience,
      em.sentLabel,
      em.openRate !== null ? `${em.openRate.toFixed(1)}%` : "—",
      em.clickRate !== null ? `${em.clickRate.toFixed(1)}%` : "—",
      em.status,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Subject,Preview,Audience,Sent,Open rate,Click rate,Status",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-email-marketing.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusPill = (status: EmailCampaignRow["status"]) => {
    if (status === "sent") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Sent
        </span>
      );
    }
    if (status === "scheduled") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Scheduled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
        Draft
      </span>
    );
  };

  const tabs: { key: EmailTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.all },
    { key: "sent", label: "Sent", count: stats.sent },
    { key: "scheduled", label: "Scheduled", count: stats.scheduled },
    { key: "draft", label: "Draft", count: stats.draft },
  ];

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
              <span>Beautys Store</span>
            </Link>
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
              R
            </div>
          </div>
        </header>

        {/* محتوى صفحة Email Marketing */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV و + New email */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Email Marketing
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Send newsletters, promotions and automated sequences.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span>↓</span>
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={openNewModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>+</span>
                <span>New email</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات إحصائيات علوية كما في الصورة */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm shrink-0">
                👥
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Subscribers
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stats.subscribers.toLocaleString()}
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                  ↗ +412 this week
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0">
                ✉
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Avg. open rate
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : `${stats.avgOpen}%`}
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                  ↗ +1.8%
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center text-sm shrink-0">
                🖱
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Avg. click rate
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : `${stats.avgClick}%`}
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                  ↗ +0.6%
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm shrink-0">
                👤
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Unsubscribe rate
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {stats.unsubscribeRate}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  Within normal range
                </p>
              </div>
            </div>
          </section>

          {/* الحاوية الرئيسية للتبويبات والبحث والجدول */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            {/* تبويبات الحالة */}
            <div className="flex flex-wrap items-center gap-2">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#111827] text-white"
                        : "bg-transparent text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                        isActive
                          ? "bg-white/15 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* شريط البحث */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={emailSearch}
                  onChange={(e) => setEmailSearch(e.target.value)}
                  placeholder="Search emails..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {/* جدول الرسائل البريدية */}
            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-3">Audience</th>
                    <th className="py-3 px-3">Sent</th>
                    <th className="py-3 px-3">Open rate</th>
                    <th className="py-3 px-3">Click rate</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-2 pr-4 text-right"></th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        Loading emails...
                      </td>
                    </tr>
                  ) : filteredEmails.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        No emails found.
                      </td>
                    </tr>
                  ) : (
                    filteredEmails.map((em) => (
                      <tr
                        key={em.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/70 flex items-center justify-center text-xs text-slate-600 shrink-0">
                              ✉
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate max-w-[260px]">
                                {em.subject}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate max-w-[260px] mt-0.5">
                                {em.previewText}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {em.audience}
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {em.sentLabel}
                        </td>

                        <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                          {em.openRate !== null
                            ? `${em.openRate.toFixed(1)}%`
                            : "—"}
                        </td>

                        <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                          {em.clickRate !== null
                            ? `${em.clickRate.toFixed(1)}%`
                            : "—"}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {renderStatusPill(em.status)}
                        </td>

                        <td className="py-3.5 pl-2 pr-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditModal(em)}
                            title="Edit email campaign"
                            className="w-7 h-7 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center justify-center text-xs cursor-pointer"
                          >
                            ✎
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="pt-1 text-xs text-slate-400">
              Showing {filteredEmails.length} of {emails.length} emails
            </div>
          </section>
        </main>

        {/* الفوتر السفلي */}
        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200/70 bg-white/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>© 2026 Beautys.ma. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-slate-600">
              Storefront
            </Link>
            <Link href="/admin/orders" className="hover:text-slate-600">
              Orders
            </Link>
          </div>
        </footer>
      </div>

      {/* نافذة إنشاء / تعديل رسالة بريدية */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEmail}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? "Edit email" : "New email"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  placeholder="Ex: Exclusive Skincare Offer"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Preview text
                </label>
                <input
                  type="text"
                  value={formPreview}
                  onChange={(e) => setFormPreview(e.target.value)}
                  placeholder="Short subtitle shown under email title"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Audience
                  </label>
                  <input
                    type="text"
                    value={formAudience}
                    onChange={(e) => setFormAudience(e.target.value)}
                    placeholder="All subscribers"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) =>
                      setFormStatus(
                        e.target.value as "sent" | "scheduled" | "draft"
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                  >
                    <option value="sent">Sent</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Sent label
                  </label>
                  <input
                    type="text"
                    value={formSentLabel}
                    onChange={(e) => setFormSentLabel(e.target.value)}
                    placeholder="Ongoing"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Open rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formOpenRate}
                    onChange={(e) => setFormOpenRate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Click rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formClickRate}
                    onChange={(e) => setFormClickRate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                {editingId ? "Save changes" : "Create email"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
