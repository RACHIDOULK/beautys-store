"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface DbGiftCard {
  id: string;
  code?: string | null;
  initial_value?: number | null;
  balance?: number | null;
  issued_to?: string | null;
  expires_label?: string | null;
  status?: string | null;
  created_at?: string;
}

interface GiftCardRow {
  id: string;
  code: string;
  initialValue: number;
  balance: number;
  issuedTo: string;
  expiresLabel: string;
  status: "not_redeemed" | "partially_used" | "fully_redeemed" | "expired";
}

type GiftCardTab =
  | "all"
  | "not_redeemed"
  | "partially_used"
  | "fully_redeemed"
  | "expired";

function normalizeGiftStatus(
  rawStatus: string | null | undefined,
  initialValue: number,
  balance: number
): GiftCardRow["status"] {
  const s = (rawStatus || "").toLowerCase().trim();
  if (s === "expired") return "expired";
  if (s === "fully_redeemed" || s === "redeemed" || balance <= 0) {
    return "fully_redeemed";
  }
  if (s === "partially_used" || (balance > 0 && balance < initialValue)) {
    return "partially_used";
  }
  return "not_redeemed";
}

const INITIAL_BEAUTYS_GIFT_CARDS: GiftCardRow[] = [
  {
    id: "gc-1",
    code: "GIFT-4K2P9X",
    initialValue: 500,
    balance: 500,
    issuedTo: "Salma El Mansouri",
    expiresLabel: "Never",
    status: "not_redeemed",
  },
  {
    id: "gc-2",
    code: "GIFT-7N1B3Q",
    initialValue: 300,
    balance: 115,
    issuedTo: "Yasmine Tazi",
    expiresLabel: "Dec 31, 2026",
    status: "partially_used",
  },
  {
    id: "gc-3",
    code: "GIFT-9A5T2R",
    initialValue: 800,
    balance: 0,
    issuedTo: "Kenza Berrada",
    expiresLabel: "Never",
    status: "fully_redeemed",
  },
  {
    id: "gc-4",
    code: "GIFT-2M8K1L",
    initialValue: 200,
    balance: 200,
    issuedTo: "Nadia Alaoui",
    expiresLabel: "Dec 28, 2026",
    status: "not_redeemed",
  },
  {
    id: "gc-5",
    code: "GIFT-5D3W7V",
    initialValue: 400,
    balance: 0,
    issuedTo: "Hajar Bennani",
    expiresLabel: "Never",
    status: "fully_redeemed",
  },
  {
    id: "gc-6",
    code: "GIFT-8X4Y2Z",
    initialValue: 600,
    balance: 370,
    issuedTo: "Imane Idrissi",
    expiresLabel: "Never",
    status: "partially_used",
  },
  {
    id: "gc-7",
    code: "GIFT-1C6E9F",
    initialValue: 250,
    balance: 250,
    issuedTo: "Sofia Chraibi",
    expiresLabel: "Sep 01, 2026",
    status: "expired",
  },
];

function generateRandomGiftCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let part = "";
  for (let i = 0; i < 6; i += 1) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GIFT-${part}`;
}

export default function AdminGiftCardsPage() {
  const [cards, setCards] = useState<GiftCardRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [cardSearch, setCardSearch] = useState("");
  const [activeTab, setActiveTab] = useState<GiftCardTab>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueCode, setIssueCode] = useState("");
  const [issueAmount, setIssueAmount] = useState("300");
  const [issueRecipient, setIssueRecipient] = useState("");
  const [issueExpires, setIssueExpires] = useState("Never");

  useEffect(() => {
    async function loadGiftCards() {
      setLoading(true);
      const { data, error } = await supabase
        .from("gift_cards")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        const mapped = (data as DbGiftCard[]).map((row, idx) => {
          const initVal = Number(row.initial_value ?? 200);
          const bal = Number(row.balance ?? initVal);
          return {
            id: row.id || `gc-${idx}`,
            code: (row.code || generateRandomGiftCode()).trim().toUpperCase(),
            initialValue: initVal,
            balance: bal,
            issuedTo: (row.issued_to || "Client Beautys").trim(),
            expiresLabel: (row.expires_label || "Never").trim(),
            status: normalizeGiftStatus(row.status, initVal, bal),
          };
        });
        setCards(mapped);
      } else {
        setCards(INITIAL_BEAUTYS_GIFT_CARDS);
      }
      setLoading(false);
    }

    loadGiftCards();
  }, []);

  const stats = useMemo(() => {
    let notRedeemed = 0;
    let partiallyUsed = 0;
    let fullyRedeemed = 0;
    let expired = 0;
    let totalIssued = 0;
    let outstandingBalance = 0;
    let expiredUnclaimed = 0;

    for (const c of cards) {
      totalIssued += c.initialValue;
      if (c.status !== "expired") {
        outstandingBalance += c.balance;
      }

      if (c.status === "not_redeemed") notRedeemed += 1;
      else if (c.status === "partially_used") partiallyUsed += 1;
      else if (c.status === "fully_redeemed") fullyRedeemed += 1;
      else if (c.status === "expired") {
        expired += 1;
        expiredUnclaimed += c.balance;
      }
    }

    const activeWithBalance = notRedeemed + partiallyUsed;

    return {
      all: cards.length,
      notRedeemed,
      partiallyUsed,
      fullyRedeemed,
      expired,
      activeWithBalance,
      totalIssued,
      outstandingBalance,
      expiredUnclaimed,
    };
  }, [cards]);

  const filteredCards = useMemo(() => {
    const q = `${cardSearch} ${globalSearch}`.trim().toLowerCase();
    return cards.filter((c) => {
      if (activeTab !== "all" && c.status !== activeTab) return false;
      if (q) {
        const match =
          c.code.toLowerCase().includes(q) ||
          c.issuedTo.toLowerCase().includes(q) ||
          c.expiresLabel.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [cards, cardSearch, globalSearch, activeTab]);

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const handleIssueCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(issueAmount || 0);
    if (!issueCode.trim() || amountNum <= 0) return;

    const cleanCode = issueCode.trim().toUpperCase();
    const created: GiftCardRow = {
      id: `gc-${Date.now()}`,
      code: cleanCode,
      initialValue: amountNum,
      balance: amountNum,
      issuedTo: issueRecipient.trim() || "Client Beautys",
      expiresLabel: issueExpires.trim() || "Never",
      status: "not_redeemed",
    };

    setCards((prev) => [created, ...prev]);

    await supabase.from("gift_cards").insert([
      {
        code: created.code,
        initial_value: created.initialValue,
        balance: created.balance,
        issued_to: created.issuedTo,
        expires_label: created.expiresLabel,
        status: created.status,
      },
    ]);

    setIssueCode(generateRandomGiftCode());
    setIssueAmount("300");
    setIssueRecipient("");
    setIssueExpires("Never");
    setIsIssueModalOpen(false);
  };

  const handleExportCsv = () => {
    const rows = filteredCards.map((c) => [
      c.code,
      `${c.initialValue.toFixed(2)} DH`,
      `${c.balance.toFixed(2)} DH`,
      c.issuedTo,
      c.expiresLabel,
      c.status,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Code,Initial value,Balance,Issued to,Expires,Status",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-gift-cards.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusPill = (status: GiftCardRow["status"]) => {
    if (status === "not_redeemed") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Not redeemed
        </span>
      );
    }
    if (status === "partially_used") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          Partially used
        </span>
      );
    }
    if (status === "expired") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Expired
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
        Fully redeemed
      </span>
    );
  };

  const tabs: { key: GiftCardTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.all },
    {
      key: "not_redeemed",
      label: "Not redeemed",
      count: stats.notRedeemed,
    },
    {
      key: "partially_used",
      label: "Partially used",
      count: stats.partiallyUsed,
    },
    {
      key: "fully_redeemed",
      label: "Fully redeemed",
      count: stats.fullyRedeemed,
    },
    { key: "expired", label: "Expired", count: stats.expired },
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

        {/* محتوى صفحة Gift Cards */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV و + Issue gift card */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Gift Cards
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Issue, track and redeem store gift cards.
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
                onClick={() => {
                  setIssueCode(generateRandomGiftCode());
                  setIsIssueModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>+</span>
                <span>Issue gift card</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات إحصائيات علوية كما في الصورة */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm shrink-0">
                🎁
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Active gift cards
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stats.activeWithBalance}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  With remaining balance
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0">
                👛
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Total value issued
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading
                    ? "..."
                    : `${stats.totalIssued.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })} DH`}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  All time
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-pink-50 text-[#9D2E6B] flex items-center justify-center text-sm shrink-0">
                💳
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Outstanding balance
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading
                    ? "..."
                    : `${stats.outstandingBalance.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })} DH`}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  Still redeemable
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center text-sm shrink-0">
                ⊗
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Expired</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stats.expired}
                </p>
                <p className="text-[11px] font-semibold text-rose-500 mt-1">
                  {stats.expiredUnclaimed.toFixed(2)} DH unclaimed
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
                  value={cardSearch}
                  onChange={(e) => setCardSearch(e.target.value)}
                  placeholder="Search by code or custome..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {/* جدول بطاقات الهدايا */}
            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-3">Initial value</th>
                    <th className="py-3 px-3">Balance</th>
                    <th className="py-3 px-3">Issued to</th>
                    <th className="py-3 px-3">Expires</th>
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
                        Loading gift cards...
                      </td>
                    </tr>
                  ) : filteredCards.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        No gift cards found.
                      </td>
                    </tr>
                  ) : (
                    filteredCards.map((card) => {
                      const isCopied = copiedId === card.id;
                      return (
                        <tr
                          key={card.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-block font-mono font-bold text-[11px] text-slate-800 bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 rounded">
                              {card.code}
                            </span>
                          </td>

                          <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                            {card.initialValue.toFixed(2)} DH
                          </td>

                          <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                            {card.balance.toFixed(2)} DH
                          </td>

                          <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                            {card.issuedTo}
                          </td>

                          <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                            {card.expiresLabel}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            {renderStatusPill(card.status)}
                          </td>

                          <td className="py-3.5 pl-2 pr-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleCopyCode(card.id, card.code)}
                              title="Copy gift card code"
                              className="w-7 h-7 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center justify-center text-xs cursor-pointer"
                            >
                              {isCopied ? "✓" : "📋"}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="pt-1 text-xs text-slate-400">
              Showing {filteredCards.length} of {cards.length} gift cards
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

      {/* نافذة إصدار بطاقة هدية (+ Issue gift card) */}
      {isIssueModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleIssueCard}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Issue gift card
              </h2>
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(false)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Gift card code
                </label>
                <input
                  type="text"
                  required
                  value={issueCode}
                  onChange={(e) => setIssueCode(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 font-mono uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Initial value (DH)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={issueAmount}
                    onChange={(e) => setIssueAmount(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Expires
                  </label>
                  <input
                    type="text"
                    value={issueExpires}
                    onChange={(e) => setIssueExpires(e.target.value)}
                    placeholder="Never أو Dec 31, 2027"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Issued to
                </label>
                <input
                  type="text"
                  required
                  value={issueRecipient}
                  onChange={(e) => setIssueRecipient(e.target.value)}
                  placeholder="Recipient full name"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Issue card
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
