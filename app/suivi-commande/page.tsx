"use client";

import { useState, type FormEvent } from "react";
import OrderTrackingMap from "@/components/OrderTrackingMap";

type TrackedOrder = {
  id: string;
  status: string;
  customer_name: string | null;
  city: string | null;
  total_amount: number | null;
  created_at: string | null;
};

type TrackingResponse = {
  order?: TrackedOrder;
  error?: string;
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: {
    label: "En attente de confirmation",
    color: "border-amber-200 bg-amber-50 text-amber-800",
  },
  confirmed: {
    label: "Confirmée • En préparation",
    color: "border-blue-200 bg-blue-50 text-blue-800",
  },
  shipped: {
    label: "Expédiée • En cours de livraison",
    color: "border-purple-200 bg-purple-50 text-purple-800",
  },
  delivered: {
    label: "Livrée",
    color: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  cancelled: {
    label: "Annulée",
    color: "border-red-200 bg-red-50 text-red-800",
  },
};

export default function SuiviCommandePage() {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOrder(null);
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ orderId, phone }),
      });
      const result = (await response.json()) as TrackingResponse;

      if (!response.ok) {
        setMessage(result.error ?? "Impossible de retrouver cette commande.");
        return;
      }
      if (
        !result.order ||
        typeof result.order.id !== "string" ||
        typeof result.order.status !== "string"
      ) {
        setMessage("Réponse invalide du service de suivi.");
        return;
      }

      setOrder(result.order);
    } catch (error) {
      console.error("Could not track the order:", error);
      setMessage("Le suivi est momentanément indisponible. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  const status = order
    ? STATUS_LABELS[order.status] ?? {
        label: order.status,
        color: "border-gray-200 bg-gray-50 text-gray-800",
      }
    : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold text-[#1F1F1F] sm:text-3xl">
          Suivre ma commande
        </h1>
        <p className="mt-2 text-sm text-[#6B655F]">
          Saisissez votre numéro de commande et le téléphone utilisé lors de
          l’achat pour consulter son statut.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="space-y-4 rounded-2xl border border-[#EAE6E1] bg-[#FAF8F6] p-6"
      >
        <div>
          <label
            htmlFor="order-reference"
            className="mb-1.5 block text-xs font-semibold text-[#1F1F1F]"
          >
            Numéro de commande
          </label>
          <input
            id="order-reference"
            type="text"
            required
            value={orderId}
            onChange={(event) => setOrderId(event.target.value)}
            placeholder="Collez le numéro indiqué après votre commande"
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-[#DCD6CE] bg-white px-4 text-sm text-[#1F1F1F] focus:border-[#1F1F1F] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="tracking-phone"
            className="mb-1.5 block text-xs font-semibold text-[#1F1F1F]"
          >
            Numéro de téléphone
          </label>
          <input
            id="tracking-phone"
            type="tel"
            required
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="Le même numéro que lors de l’achat"
            autoComplete="tel"
            className="h-11 w-full rounded-xl border border-[#DCD6CE] bg-white px-4 text-sm text-[#1F1F1F] focus:border-[#1F1F1F] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="h-11 w-full cursor-pointer rounded-full bg-[#1F1F1F] text-sm font-semibold text-white transition-colors hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Recherche en cours..." : "Suivre ma commande"}
        </button>
      </form>

      {message && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-800"
        >
          {message}
        </p>
      )}

      {order && status && (
        <div className="mt-8 rounded-2xl border border-[#EAE6E1] bg-white p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-[#8C857E]">
                Commande #{order.id.split("-")[0].toUpperCase()}
                {order.created_at
                  ? ` • ${new Date(order.created_at).toLocaleDateString("fr-MA")}`
                  : ""}
              </p>
              {order.customer_name && (
                <p className="mt-1 text-sm font-semibold text-[#1F1F1F]">
                  {order.customer_name}
                  {typeof order.total_amount === "number"
                    ? ` — ${order.total_amount} DH`
                    : ""}
                </p>
              )}
            </div>
            <span
              className={`inline-flex self-start rounded-full border px-3 py-1.5 text-xs font-semibold sm:self-center ${status.color}`}
            >
              {status.label}
            </span>
          </div>
          <OrderTrackingMap
            city={order.city || ""}
            status={order.status}
            orderId={order.id}
          />
        </div>
      )}
    </div>
  );
}
