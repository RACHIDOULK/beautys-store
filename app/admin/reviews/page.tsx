"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface DbReview {
  id: string;
  customer_name?: string | null;
  product_title?: string | null;
  rating: number | null;
  comment?: string | null;
  status?: string | null;
  reply?: string | null;
  created_at: string;
}

type ReviewTab = "all" | "pending" | "published" | "reported";

function normalizeReviewStatus(
  status?: string | null
): "pending" | "published" | "reported" {
  const s = (status || "").toLowerCase().trim();
  if (s === "published" || s === "approved") return "published";
  if (s === "reported" || s === "flagged") return "reported";
  return "pending";
}

function formatReviewDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getInitials(name?: string | null): string {
  const parts = (name || "CL").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return ((name || "CL").trim().slice(0, 2) || "CL").toUpperCase();
}

const FALLBACK_BEAUTYS_REVIEWS: DbReview[] = [
  {
    id: "rev-1",
    customer_name: "Salma El Mansouri",
    product_title: "Sérum Niacinamide 10% + Zinc",
    rating: 5,
    comment:
      "Texture légère qui pénètre vite et réduit visiblement les imperfections après deux semaines d'utilisation.",
    status: "pending",
    created_at: "2026-09-28T10:00:00Z",
  },
  {
    id: "rev-2",
    customer_name: "Yasmine Tazi",
    product_title: "Crème Hydratante Barrière Cutanée",
    rating: 3,
    comment:
      "Hydrate bien en hiver mais le flacon pompe était un peu serré au début. Livraison rapide à Salé.",
    status: "pending",
    created_at: "2026-09-27T14:20:00Z",
  },
  {
    id: "rev-3",
    customer_name: "Kenza Berrada",
    product_title: "Eau de Parfum Fleur d'Ambre",
    rating: 5,
    comment:
      "Tenue longue durée et parfum authentique. Parfait pour un cadeau ou un usage quotidien.",
    status: "published",
    created_at: "2026-09-26T16:05:00Z",
  },
  {
    id: "rev-4",
    customer_name: "Nadia Alaoui",
    product_title: "Nettoyant Doux Visage pH 5.5",
    rating: 4,
    comment:
      "Ne dessèche pas la peau après le rinçage. Très bon rapport qualité-prix sur Beautys.ma.",
    status: "published",
    created_at: "2026-09-25T11:30:00Z",
  },
  {
    id: "rev-5",
    customer_name: "Omar Chraibi",
    product_title: "Baume Réparateur Lèvres & Zone Sèche",
    rating: 2,
    comment:
      "Avis signalé automatiquement pour vérification avant publication définitive sur la fiche produit.",
    status: "reported",
    created_at: "2026-09-24T09:15:00Z",
  },
];

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<DbReview[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [reviewSearch, setReviewSearch] = useState("");
  const [activeTab, setActiveTab] = useState<ReviewTab>("all");
  const [ratingFilter, setRatingFilter] = useState<string>("all");

  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  useEffect(() => {
    async function loadReviews() {
      setLoading(true);
      const { data, error } = await supabase
        .from("reviews")
        .select("id, customer_name, product_title, rating, comment, status, reply, created_at")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        setReviews(data as DbReview[]);
      } else {
        setReviews(FALLBACK_BEAUTYS_REVIEWS);
      }
      setLoading(false);
    }

    loadReviews();
  }, []);

  const counts = useMemo(() => {
    let pending = 0;
    let published = 0;
    let reported = 0;

    for (const r of reviews) {
      const st = normalizeReviewStatus(r.status);
      if (st === "pending") pending += 1;
      else if (st === "published") published += 1;
      else if (st === "reported") reported += 1;
    }

    return {
      all: reviews.length,
      pending,
      published,
      reported,
    };
  }, [reviews]);

  const ratingSummary = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return {
        avg: "4.6",
        breakdown: [5, 4, 3, 2, 1].map((star) => ({
          star,
          pct: 0,
        })),
      };
    }

    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0);
    const avg = (sum / total).toFixed(1);

    const breakdown = [5, 4, 3, 2, 1].map((star) => {
      const count = reviews.filter(
        (r) => Math.round(Number(r.rating || 0)) === star
      ).length;
      return {
        star,
        pct: Math.round((count / total) * 100),
      };
    });

    return { avg, breakdown };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const q = `${reviewSearch} ${globalSearch}`.trim().toLowerCase();

    return reviews.filter((rev) => {
      const st = normalizeReviewStatus(rev.status);
      if (activeTab !== "all" && st !== activeTab) return false;

      if (ratingFilter !== "all") {
        const rounded = Math.round(Number(rev.rating || 0));
        if (rounded !== Number(ratingFilter)) return false;
      }

      if (q) {
        const customer = (rev.customer_name || "").toLowerCase();
        const product = (rev.product_title || "").toLowerCase();
        const comment = (rev.comment || "").toLowerCase();
        if (!customer.includes(q) && !product.includes(q) && !comment.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [reviews, reviewSearch, globalSearch, activeTab, ratingFilter]);

  const updateReviewStatus = async (
    id: string,
    nextStatus: "published" | "pending" | "reported"
  ) => {
    setReviews((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item
      )
    );
    await supabase
      .from("reviews")
      .update({ status: nextStatus })
      .eq("id", id);
  };

  const handleRemoveReview = async (id: string) => {
    setReviews((prev) => prev.filter((item) => item.id !== id));
    await supabase.from("reviews").delete().eq("id", id);
  };

  const handleSaveReply = async (id: string) => {
    if (!replyText.trim()) {
      setReplyingId(null);
      return;
    }
    const cleanReply = replyText.trim();
    setReviews((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, reply: cleanReply, status: "published" } : item
      )
    );
    await supabase
      .from("reviews")
      .update({ reply: cleanReply, status: "published" })
      .eq("id", id);

    setReplyingId(null);
    setReplyText("");
  };

  const handleExportCsv = () => {
    const rows = filteredReviews.map((r) => [
      r.customer_name || "",
      r.product_title || "",
      r.rating ?? 5,
      normalizeReviewStatus(r.status),
      r.comment || "",
      formatReviewDate(r.created_at),
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Customer,Product,Rating,Status,Comment,Date",
        ...rows.map((row) =>
          row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-reviews.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStars = (rating?: number | null) => {
    const activeCount = Math.max(0, Math.min(5, Math.round(Number(rating ?? 5))));
    return (
      <span className="inline-flex items-center gap-0.5 text-amber-400 text-xs">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= activeCount ? "text-amber-400" : "text-slate-200"}>
            ★
          </span>
        ))}
      </span>
    );
  };

  const renderStatusPill = (status?: string | null) => {
    const st = normalizeReviewStatus(status);
    if (st === "published") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Published
        </span>
      );
    }
    if (st === "reported") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Reported
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Pending
      </span>
    );
  };

  const barColorByStar = (star: number) => {
    if (star === 5) return "bg-emerald-500";
    if (star === 4) return "bg-lime-500";
    if (star === 3) return "bg-amber-400";
    if (star === 2) return "bg-orange-400";
    return "bg-rose-500";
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
              <span>Beautys Store</span>
            </Link>
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
              R
            </div>
          </div>
        </header>

        {/* محتوى صفحة Reviews */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Reviews
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Moderate customer feedback and keep an eye on product ratings.
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span>↓</span>
              <span>Export CSV</span>
            </button>
          </div>

          {/* بطاقات التقييم العام والمؤشرات كما في الصورة */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* بطاقة Overall rating مع أشرطة النجوم 5 إلى 1 */}
            <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-xl p-5 flex flex-col justify-between space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-600">
                  Overall rating
                </p>
                <div className="flex items-center gap-2.5 mt-1.5">
                  <span className="text-3xl font-bold text-slate-900">
                    {ratingSummary.avg}
                  </span>
                  <div>
                    {renderStars(Number(ratingSummary.avg))}
                    <p className="text-[11px] text-slate-400">
                      Based on {reviews.length} reviews
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {ratingSummary.breakdown.map((row) => (
                  <div
                    key={row.star}
                    className="flex items-center gap-2.5 text-[11px]"
                  >
                    <span className="w-3 font-medium text-slate-500">
                      {row.star}
                    </span>
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${row.pct}%` }}
                        className={`h-full rounded-full ${barColorByStar(
                          row.star
                        )}`}
                      />
                    </div>
                    <span className="w-8 text-right text-slate-400">
                      {row.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* العمود الأيمن: Pending moderation + Reported reviews + This week + Response rate */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-sm shrink-0">
                    ⏳
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Pending moderation
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">
                      {counts.pending}
                    </p>
                    <p className="text-[11px] font-semibold text-amber-600 mt-1">
                      Needs review
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center text-sm shrink-0">
                    ⚑
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Reported reviews
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">
                      {counts.reported}
                    </p>
                    <p className="text-[11px] font-semibold text-rose-500 mt-1">
                      Flagged by filter
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0">
                    📈
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      This week
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">
                      +{counts.all}
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                      New reviews
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm shrink-0">
                    ↩
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Response rate
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">
                      91%
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                      Avg. reply in 4h
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* الحاوية الرئيسية: تبويبات + بحث وفلترة + بطاقات التقييمات */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            {/* تبويبات التقييمات */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "all", label: "All", count: counts.all },
                  { key: "pending", label: "Pending", count: counts.pending },
                  { key: "published", label: "Published", count: counts.published },
                  { key: "reported", label: "Reported", count: counts.reported },
                ] as const
              ).map((tab) => {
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

            {/* شريط البحث وفلتر النجوم */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={reviewSearch}
                  onChange={(e) => setReviewSearch(e.target.value)}
                  placeholder="Search by customer or prod..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">All ratings</option>
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="3">3 stars</option>
                <option value="2">2 stars</option>
                <option value="1">1 star</option>
              </select>
            </div>

            {/* قائمة بطاقات التقييمات */}
            {loading ? (
              <p className="py-10 text-center text-xs text-slate-500">
                Loading reviews...
              </p>
            ) : filteredReviews.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                No reviews found matching your filters.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredReviews.map((rev) => {
                  const st = normalizeReviewStatus(rev.status);
                  return (
                    <div
                      key={rev.id}
                      className="border border-slate-200/80 rounded-xl p-4 sm:p-5 bg-white space-y-3"
                    >
                      {/* الصف العلوي: اسم الزبون + التاريخ + شارة الحالة */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(rev.customer_name)}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              {rev.customer_name || "Client Beautys"}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {formatReviewDate(rev.created_at)}
                            </p>
                          </div>
                        </div>

                        {renderStatusPill(rev.status)}
                      </div>

                      {/* النجوم + اسم المنتج */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {renderStars(rev.rating)}
                        <span className="text-slate-300">•</span>
                        <span className="font-medium text-slate-600">
                          {rev.product_title || "Produit Beautys.ma"}
                        </span>
                      </div>

                      {/* نص التقييم */}
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {rev.comment || "Avis client sur Beautys.ma."}
                      </p>

                      {rev.reply && (
                        <div className="bg-slate-50 border border-slate-200/70 rounded-lg px-3 py-2 text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">
                            Store reply:{" "}
                          </span>
                          {rev.reply}
                        </div>
                      )}

                      {/* حقل الرد الفوري عند الضغط على Reply */}
                      {replyingId === rev.id && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Write a public reply to this review..."
                            className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveReply(rev.id)}
                            className="px-3.5 h-9 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                          >
                            Send reply
                          </button>
                        </div>
                      )}

                      {/* أزرار الإجراءات في أسفل البطاقة حسب الحالة */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {st === "pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                updateReviewStatus(rev.id, "published")
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                            >
                              <span>✓</span>
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveReview(rev.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <span>✕</span>
                              <span>Reject</span>
                            </button>
                          </>
                        )}

                        {st === "published" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingId(
                                  replyingId === rev.id ? null : rev.id
                                );
                                setReplyText(rev.reply || "");
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                            >
                              <span>↩</span>
                              <span>Reply</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateReviewStatus(rev.id, "pending")
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <span>⚑</span>
                              <span>Unpublish</span>
                            </button>
                          </>
                        )}

                        {st === "reported" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                updateReviewStatus(rev.id, "published")
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                            >
                              <span>✓</span>
                              <span>Keep published</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveReview(rev.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50/60 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <span>🗑</span>
                              <span>Remove</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-1 text-xs text-slate-400">
              Showing {filteredReviews.length} of {reviews.length} reviews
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
    </div>
  );
}
