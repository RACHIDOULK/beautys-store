"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface OrderPaymentRecord {
  id: string;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  city?: string | null;
  total_price?: number | null;
  status?: string | null;
  payment_method?: string | null;
  created_at: string;
}

interface PaymentTransaction {
  txId: string;
  orderShortId: string;
  orderId: string;
  customerName: string;
  customerContact: string;
  method: string;
  amount: number;
  dateFormatted: string;
  dateTs: number;
  status: "completed" | "pending" | "failed" | "refunded";
}

type PaymentTab = "all" | "completed" | "pending" | "failed" | "refunded";

function deriveTxStatus(
  orderStatus?: string | null
): "completed" | "pending" | "failed" | "refunded" {
  const s = (orderStatus || "").toLowerCase().trim();
  if (s === "delivered") return "completed";
  if (s === "cancelled" || s === "canceled") return "refunded";
  if (s === "failed") return "failed";
  return "pending";
}

function formatTxDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return (
    d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }) +
    ", " +
    d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    })
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (name.trim().slice(0, 2) || "CL").toUpperCase();
}

export default function AdminPaymentsPage() {
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [txSearch, setTxSearch] = useState("");
  const [activeTab, setActiveTab] = useState<PaymentTab>("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");

  const [payouts, setPayouts] = useState([
    {
      id: "pay-1",
      dateLabel: "Dec 06, 2026",
      subtitle: "Weekly COD settlement",
      amount: 14850,
      state: "Paid" as const,
    },
    {
      id: "pay-2",
      dateLabel: "Nov 29, 2026",
      subtitle: "Weekly COD settlement",
      amount: 12420,
      state: "Paid" as const,
    },
    {
      id: "pay-3",
      dateLabel: "Dec 20, 2026",
      subtitle: "Scheduled payout",
      amount: 9640,
      state: "Scheduled" as const,
    },
  ]);

  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [payoutAmountInput, setPayoutAmountInput] = useState("");
  const [inspectedTx, setInspectedTx] = useState<PaymentTransaction | null>(
    null
  );

  useEffect(() => {
    async function loadTransactions() {
      setLoading(true);
      const { data } = await supabase
        .from("orders")
        .select(
          "id, customer_name, customer_email, customer_phone, city, total_price, status, payment_method, created_at"
        )
        .order("created_at", { ascending: false });

      const rows = (data as OrderPaymentRecord[]) || [];

      const mapped: PaymentTransaction[] = rows.map((ord, idx) => {
        const cleanName = (ord.customer_name || "Client Beautys").trim();
        const contact =
          (ord.customer_email || "").trim() ||
          (ord.customer_phone || "").trim() ||
          (ord.city || "").trim() ||
          "contact@beautys.ma";

        const digits = ord.id.replace(/[^0-9]/g, "");
        const txNum = (digits.slice(0, 5) || String(88200 + idx)).padStart(
          5,
          "8"
        );

        return {
          txId: `TXN-${txNum}`,
          orderShortId: `#${ord.id.slice(0, 5).toUpperCase()}`,
          orderId: ord.id,
          customerName: cleanName,
          customerContact: contact,
          method: (ord.payment_method || "Cash on Delivery").trim(),
          amount: Number(ord.total_price || 0),
          dateFormatted: formatTxDate(ord.created_at),
          dateTs: new Date(ord.created_at).getTime() || 0,
          status: deriveTxStatus(ord.status),
        };
      });

      setTransactions(mapped);
      setLoading(false);
    }

    loadTransactions();
  }, []);

  const counts = useMemo(() => {
    let completed = 0;
    let pending = 0;
    let failed = 0;
    let refunded = 0;
    let totalRevenue = 0;

    for (const tx of transactions) {
      if (tx.status === "completed") {
        completed += 1;
        totalRevenue += tx.amount;
      } else if (tx.status === "pending") {
        pending += 1;
        totalRevenue += tx.amount;
      } else if (tx.status === "failed") {
        failed += 1;
      } else if (tx.status === "refunded") {
        refunded += 1;
      }
    }

    const total = transactions.length;
    const successRate =
      total > 0 ? (((completed + pending) / total) * 100).toFixed(1) : "0.0";
    const failedRefundedCount = failed + refunded;
    const failedPct =
      total > 0 ? ((failedRefundedCount / total) * 100).toFixed(1) : "0.0";

    const pendingPayoutAmount = transactions
      .filter((t) => t.status === "completed" || t.status === "pending")
      .reduce((s, t) => s + t.amount, 0);

    return {
      all: total,
      completed,
      pending,
      failed,
      refunded,
      totalRevenue,
      successRate,
      failedRefundedCount,
      failedPct,
      pendingPayoutAmount,
    };
  }, [transactions]);

  const paymentMethodsBreakdown = useMemo(() => {
    if (transactions.length === 0) {
      return [
        { name: "Cash on Delivery", pct: 75 },
        { name: "Bank Transfer", pct: 15 },
        { name: "Card / CIH", pct: 10 },
      ];
    }

    const map = new Map<string, number>();
    for (const tx of transactions) {
      const m = tx.method || "Cash on Delivery";
      map.set(m, (map.get(m) || 0) + 1);
    }

    const total = transactions.length;
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name,
        pct: Math.max(1, Math.round((count / total) * 100)),
      }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 4);
  }, [transactions]);

  const methodOptions = useMemo(() => {
    const set = new Set<string>(["Cash on Delivery"]);
    for (const tx of transactions) {
      if (tx.method) set.add(tx.method);
    }
    return Array.from(set);
  }, [transactions]);

  const filteredTx = useMemo(() => {
    const q = `${txSearch} ${globalSearch}`.trim().toLowerCase();

    return transactions.filter((tx) => {
      if (activeTab !== "all" && tx.status !== activeTab) return false;

      if (
        methodFilter !== "all" &&
        tx.method.toLowerCase() !== methodFilter.toLowerCase()
      ) {
        return false;
      }

      if (q) {
        const match =
          tx.txId.toLowerCase().includes(q) ||
          tx.orderShortId.toLowerCase().includes(q) ||
          tx.customerName.toLowerCase().includes(q) ||
          tx.customerContact.toLowerCase().includes(q) ||
          tx.method.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [transactions, txSearch, globalSearch, activeTab, methodFilter]);

  const handleRequestPayout = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(payoutAmountInput || counts.pendingPayoutAmount || 1000);
    if (Number.isNaN(num) || num <= 0) return;

    setPayouts((prev) => [
      {
        id: `pay-${Date.now()}`,
        dateLabel: "Dec 27, 2026",
        subtitle: "Requested payout",
        amount: num,
        state: "Scheduled",
      },
      ...prev,
    ]);
    setPayoutAmountInput("");
    setIsPayoutModalOpen(false);
  };

  const handleExportCsv = () => {
    const rows = filteredTx.map((tx) => [
      tx.txId,
      tx.orderShortId,
      tx.customerName,
      tx.method,
      `${tx.amount.toFixed(2)} DH`,
      tx.dateFormatted,
      tx.status,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Transaction,Order,Customer,Method,Amount,Date,Status",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-payments.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusPill = (status: PaymentTransaction["status"]) => {
    if (status === "completed") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Completed
        </span>
      );
    }
    if (status === "pending") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Pending
        </span>
      );
    }
    if (status === "failed") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Failed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
        Refunded
      </span>
    );
  };

  const tabs: { key: PaymentTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "completed", label: "Completed", count: counts.completed },
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "failed", label: "Failed", count: counts.failed },
    { key: "refunded", label: "Refunded", count: counts.refunded },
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

        {/* محتوى صفحة Payments */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV و Request payout */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Payments
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Monitor transactions, methods and payout status.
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
                onClick={() => setIsPayoutModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>💳</span>
                <span>Request payout</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات إحصائيات علوية */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Total revenue
                </span>
                <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                  💳
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading
                  ? "..."
                  : `${counts.totalRevenue.toLocaleString()} DH`}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                ↗ Beautys.ma revenue
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Successful payments
                </span>
                <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">
                  ✓
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading
                  ? "..."
                  : (counts.completed + counts.pending).toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                {counts.successRate}% success rate
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Failed / refunded
                </span>
                <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center text-xs font-bold">
                  ⊗
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : counts.failedRefundedCount}
              </p>
              <p className="text-[11px] font-semibold text-rose-500 mt-2">
                {counts.failedPct}% of total
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Pending payout
                </span>
                <span className="w-8 h-8 rounded-lg bg-pink-50 text-[#9D2E6B] flex items-center justify-center text-xs font-bold">
                  🏦
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading
                  ? "..."
                  : `${counts.pendingPayoutAmount.toLocaleString()} DH`}
              </p>
              <p className="text-[11px] font-medium text-slate-400 mt-2">
                Next payout Dec 20
              </p>
            </div>
          </section>

          {/* القسم الأوسط: Payment Methods + Payout Schedule */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Payment Methods */}
            <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-xl p-5 flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Payment Methods
                </h2>
                <span className="text-[11px] text-slate-400">Last 30 days</span>
              </div>

              <div className="space-y-4">
                {paymentMethodsBreakdown.map((m) => (
                  <div
                    key={m.name}
                    className="flex items-center justify-between gap-4 text-xs"
                  >
                    <span className="font-medium text-slate-800 w-36 truncate">
                      {m.name}
                    </span>
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${m.pct}%` }}
                        className="h-full bg-[#4F46E5] rounded-full"
                      />
                    </div>
                    <span className="font-bold text-slate-900 w-9 text-right">
                      {m.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Payout Schedule */}
            <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 mb-2">
                Payout Schedule
              </h2>

              <div className="space-y-2.5">
                {payouts.map((p) => {
                  const isPaid = p.state === "Paid";
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/70 bg-white"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold ${
                            isPaid
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-amber-50 text-amber-600"
                          }`}
                        >
                          {isPaid ? "✓" : "🕒"}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {p.dateLabel}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {p.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-xs font-bold text-slate-900">
                          {p.amount.toLocaleString()} DH
                        </p>
                        <p
                          className={`text-[11px] font-semibold ${
                            isPaid ? "text-emerald-600" : "text-amber-600"
                          }`}
                        >
                          {p.state}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* الحاوية الرئيسية للتبويبات والبحث والجدول */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            {/* تبويبات حالة المعاملات */}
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

            {/* شريط البحث وفلترة طريقة الدفع */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Search by transaction ID or .."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">All methods</option>
                {methodOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* جدول المعاملات */}
            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Transaction</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Method</th>
                    <th className="py-3 px-3">Amount</th>
                    <th className="py-3 px-3">Date</th>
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
                        Loading transactions...
                      </td>
                    </tr>
                  ) : filteredTx.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        No transactions found.
                      </td>
                    </tr>
                  ) : (
                    filteredTx.map((tx) => (
                      <tr
                        key={tx.txId + tx.orderId}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => setInspectedTx(tx)}
                            className="font-mono font-semibold text-indigo-600 hover:underline cursor-pointer text-left"
                          >
                            {tx.txId}
                          </button>
                          <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                            {tx.orderShortId}
                          </p>
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                              {getInitials(tx.customerName)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate max-w-[200px]">
                                {tx.customerName}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                                {tx.customerContact}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                          {tx.method}
                        </td>

                        <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                          {tx.amount.toFixed(2)} DH
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {tx.dateFormatted}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {renderStatusPill(tx.status)}
                        </td>

                        <td className="py-3.5 pl-2 pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => setInspectedTx(tx)}
                            title="Inspect transaction"
                            className="w-7 h-7 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center justify-center text-xs cursor-pointer"
                          >
                            👁
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="pt-1 text-xs text-slate-400">
              Showing {filteredTx.length} of {transactions.length} transactions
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

      {/* نافذة طلب صرف (Request payout) */}
      {isPayoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleRequestPayout}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Request payout
              </h2>
              <button
                type="button"
                onClick={() => setIsPayoutModalOpen(false)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-500">
                Available balance:{" "}
                <strong className="text-slate-900">
                  {counts.pendingPayoutAmount.toLocaleString()} DH
                </strong>
              </p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payout amount (DH)
                </label>
                <input
                  type="number"
                  required
                  value={payoutAmountInput}
                  onChange={(e) => setPayoutAmountInput(e.target.value)}
                  placeholder={String(counts.pendingPayoutAmount || 1000)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPayoutModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Confirm payout
              </button>
            </div>
          </form>
        </div>
      )}

      {/* نافذة تفاصيل المعاملة */}
      {inspectedTx && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs text-slate-400">{inspectedTx.orderShortId}</p>
                <h2 className="text-base font-bold font-mono text-slate-900">
                  {inspectedTx.txId}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectedTx(null)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-400">Customer</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {inspectedTx.customerName}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Method</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {inspectedTx.method}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Amount</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {inspectedTx.amount.toFixed(2)} DH
                </p>
              </div>
              <div>
                <p className="text-slate-400">Date</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {inspectedTx.dateFormatted}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
