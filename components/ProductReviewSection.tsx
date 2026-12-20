"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Star } from "lucide-react";

type ProductReview = {
  id: string;
  name: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
};

function isProductReview(value: unknown): value is ProductReview {
  if (!value || typeof value !== "object") return false;
  const review = value as Partial<ProductReview>;
  return (
    typeof review.id === "string" &&
    typeof review.name === "string" &&
    typeof review.rating === "number" &&
    review.rating >= 1 &&
    review.rating <= 5 &&
    typeof review.title === "string" &&
    typeof review.comment === "string" &&
    typeof review.createdAt === "string"
  );
}

export default function ProductReviewSection({
  productId,
}: {
  productId: number;
}) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [sort, setSort] = useState<"recent" | "highest">("recent");

  const storageKey = `beautys:product-reviews:${productId}`;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
        setReviews(Array.isArray(stored) ? stored.filter(isProductReview) : []);
      } catch {
        setReviews([]);
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [storageKey]);

  const sortedReviews = useMemo(
    () =>
      [...reviews].sort((a, b) =>
        sort === "highest"
          ? b.rating - a.rating || b.createdAt.localeCompare(a.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
      ),
    [reviews, sort],
  );

  const submitReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const review: ProductReview = {
      id: globalThis.crypto.randomUUID(),
      name: name.trim(),
      rating,
      title: title.trim(),
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };
    const next = [review, ...reviews];
    localStorage.setItem(storageKey, JSON.stringify(next));
    setReviews(next);
    setName("");
    setRating(5);
    setTitle("");
    setComment("");
  };

  return (
    <section className="mt-14 space-y-5" aria-labelledby="product-reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-zinc-200 pb-3">
        <div>
          <h2 id="product-reviews-heading" className="text-lg font-bold text-zinc-900">
            Avis clients
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            {reviews.length === 0
              ? "Aucun avis enregistré sur cet appareil pour le moment."
              : `${reviews.length} ${reviews.length === 1 ? "avis enregistré" : "avis enregistrés"} sur cet appareil.`}
          </p>
        </div>
        {reviews.length > 1 && (
          <label className="flex items-center gap-2 text-xs text-zinc-600">
            Trier par
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as "recent" | "highest")}
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-zinc-900"
            >
              <option value="recent">Plus récents</option>
              <option value="highest">Meilleures notes</option>
            </select>
          </label>
        )}
      </div>

      <form onSubmit={submitReview} className="grid gap-3 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 sm:grid-cols-2">
        <h3 className="text-sm font-semibold text-zinc-900 sm:col-span-2">Écrire un avis</h3>
        <label className="grid gap-1 text-xs font-medium text-zinc-700">
          Votre prénom
          <input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm" />
        </label>
        <label className="grid gap-1 text-xs font-medium text-zinc-700">
          Note
          <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm">
            {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-medium text-zinc-700 sm:col-span-2">
          Titre
          <input required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm" />
        </label>
        <label className="grid gap-1 text-xs font-medium text-zinc-700 sm:col-span-2">
          Votre commentaire
          <textarea required maxLength={2000} rows={3} value={comment} onChange={(event) => setComment(event.target.value)} className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm" />
        </label>
        <p className="text-[11px] text-zinc-500 sm:col-span-2">Cet avis est enregistré uniquement dans ce navigateur.</p>
        <button type="submit" className="h-10 rounded-lg bg-zinc-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 sm:col-span-2 sm:justify-self-end">
          Publier l’avis
        </button>
      </form>

      {sortedReviews.length > 0 && (
        <div className="divide-y divide-zinc-200">
          {sortedReviews.map((review) => (
            <article key={review.id} className="space-y-2 py-4 first:pt-0">
              <div className="flex items-center gap-1 text-amber-500" aria-label={`Note : ${review.rating} sur 5`}>
                {[1, 2, 3, 4, 5].map((value) => <Star key={value} size={14} fill={value <= review.rating ? "currentColor" : "none"} />)}
              </div>
              <h3 className="text-sm font-semibold text-zinc-900">{review.title}</h3>
              <p className="text-sm leading-relaxed text-zinc-700">{review.comment}</p>
              <p className="text-xs text-zinc-500">{review.name} · {new Intl.DateTimeFormat("fr-MA", { dateStyle: "medium" }).format(new Date(review.createdAt))}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
