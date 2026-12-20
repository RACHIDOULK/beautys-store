"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import CopyOrderIdButton from "@/components/CopyOrderIdButton";
import DeliveryLocationCapture from "@/components/DeliveryLocationCapture";
import type { Coordinates } from "@/lib/order-tracking-geo";

type QuickOrderFormProps = {
  product: {
    id: number;
    title: string;
    price: number;
    formatId?: string;
  };
};

type OrderSuccess = {
  id: string;
  total: number;
  locationSaveFailed: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getErrorMessage(value: unknown) {
  if (isRecord(value) && typeof value.error === "string") {
    return value.error;
  }
  return null;
}

export default function QuickOrderForm({ product }: QuickOrderFormProps) {
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [deliveryCoordinates, setDeliveryCoordinates] =
    useState<Coordinates | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loginRequired, setLoginRequired] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<OrderSuccess | null>(null);

  const totalAmount = product.price * quantity;
  const loginHref = `/login?next=${encodeURIComponent(`/produit/${product.id}`)}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setLoginRequired(false);
    setLoading(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }
      if (!session?.access_token) {
        setLoginRequired(true);
        setErrorMessage("Connectez-vous pour confirmer votre commande.");
        return;
      }

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: [{ id: product.id, quantity, ...(product.formatId ? { formatId: product.formatId } : {}) }],
          customerName,
          phone,
          city,
          address,
          destinationLat: deliveryCoordinates?.lat,
          destinationLng: deliveryCoordinates?.lng,
        }),
      });

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error("Réponse invalide du serveur. Veuillez réessayer.");
      }

      if (!response.ok) {
        if (response.status === 401) {
          setLoginRequired(true);
        }
        throw new Error(
          getErrorMessage(payload) ??
            "La commande n'a pas pu être enregistrée. Veuillez réessayer.",
        );
      }

      if (
        !isRecord(payload) ||
        !isRecord(payload.order) ||
        typeof payload.order.id !== "string" ||
        typeof payload.total !== "number"
      ) {
        throw new Error("Réponse invalide du serveur. Veuillez réessayer.");
      }

      setOrderSuccess({
        id: payload.order.id,
        total: payload.total,
        locationSaveFailed:
          deliveryCoordinates !== null &&
          payload.destinationCoordinatesSaved !== true,
      });
    } catch (error) {
      console.error("Could not submit quick order:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue. Veuillez réessayer.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (orderSuccess) {
    return (
      <div className="space-y-3 rounded-2xl border border-[#D8C3C8] bg-[#FAF8F6] p-6 text-center">
        <span className="inline-block rounded-full bg-[#C58F99] px-3 py-1 text-xs text-white">
          Commande confirmée
        </span>
        <h3 className="text-lg font-medium text-[#1F1F1F]">
          Merci {customerName} !
        </h3>
        <p className="text-xs text-[#6B655F]">Order ID à conserver pour le suivi :</p>
        <p className="break-all font-mono text-xs text-[#1F1F1F]">
          {orderSuccess.id}
        </p>
        <CopyOrderIdButton orderId={orderSuccess.id} />
        <p className="text-sm leading-relaxed text-[#6B655F]">
          Notre équipe vous contactera pour confirmer la livraison à{" "}
          <strong>{city}</strong>. Paiement en espèces à réception (
          {orderSuccess.total.toFixed(2)} DH).
        </p>
        {orderSuccess.locationSaveFailed && (
          <p role="alert" className="text-xs text-red-700">
            Votre commande est enregistrée, mais la position GPS n’a pas pu
            être sauvegardée. Le suivi précis ne sera pas disponible.
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setOrderSuccess(null);
            setCustomerName("");
            setPhone("");
            setCity("");
            setAddress("");
            setDeliveryCoordinates(null);
            setQuantity(1);
          }}
          className="pt-2 text-xs text-[#1F1F1F] underline"
        >
          Passer une autre commande
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-[#EAE6E1] bg-[#FAF8F6] p-6"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#EAE6E1] pb-3">
        <div>
          <h3 className="text-base font-medium text-[#1F1F1F]">
            Commander maintenant
          </h3>
          <p className="text-xs text-[#7A746E]">
            Paiement en espèces à la livraison
          </p>
        </div>
        <div className="flex items-center rounded-full border border-[#EAE6E1] bg-white px-2 py-1">
          <button
            type="button"
            aria-label="Diminuer la quantité"
            onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            disabled={quantity <= 1 || loading}
            className="h-7 w-7 rounded-full text-sm text-[#1F1F1F] hover:bg-[#FAF8F6] disabled:opacity-40"
          >
            -
          </button>
          <span className="px-3 text-sm font-medium text-[#1F1F1F]">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Augmenter la quantité"
            onClick={() => setQuantity((current) => Math.min(99, current + 1))}
            disabled={quantity >= 99 || loading}
            className="h-7 w-7 rounded-full text-sm text-[#1F1F1F] hover:bg-[#FAF8F6] disabled:opacity-40"
          >
            +
          </button>
        </div>
      </div>

      {errorMessage && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          role="alert"
        >
          {errorMessage}
          {loginRequired && (
            <>
              {" "}
              <Link href={loginHref} className="font-semibold underline">
                Se connecter
              </Link>
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="quick-order-name"
            className="mb-1 block text-xs text-[#4A4A4A]"
          >
            Nom complet *
          </label>
          <input
            id="quick-order-name"
            type="text"
            required
            maxLength={200}
            autoComplete="name"
            placeholder="Ex: Salma Benali"
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            className="w-full rounded-lg border border-[#EAE6E1] bg-white px-3.5 py-2.5 text-sm text-[#1F1F1F] focus:border-[#C58F99] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="quick-order-phone"
            className="mb-1 block text-xs text-[#4A4A4A]"
          >
            Téléphone (WhatsApp) *
          </label>
          <input
            id="quick-order-phone"
            type="tel"
            required
            maxLength={40}
            autoComplete="tel"
            placeholder="Ex: 06 XX XX XX XX"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="w-full rounded-lg border border-[#EAE6E1] bg-white px-3.5 py-2.5 text-sm text-[#1F1F1F] focus:border-[#C58F99] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="quick-order-city"
            className="mb-1 block text-xs text-[#4A4A4A]"
          >
            Ville *
          </label>
          <input
            id="quick-order-city"
            type="text"
            required
            maxLength={100}
            autoComplete="address-level2"
            placeholder="Ex: Rabat, Salé, Casablanca..."
            value={city}
            onChange={(event) => {
              setCity(event.target.value);
              setDeliveryCoordinates(null);
            }}
            className="w-full rounded-lg border border-[#EAE6E1] bg-white px-3.5 py-2.5 text-sm text-[#1F1F1F] focus:border-[#C58F99] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="quick-order-address"
            className="mb-1 block text-xs text-[#4A4A4A]"
          >
            Adresse de livraison *
          </label>
          <input
            id="quick-order-address"
            type="text"
            required
            maxLength={1000}
            autoComplete="street-address"
            placeholder="Quartier, rue, N°..."
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              setDeliveryCoordinates(null);
            }}
            className="w-full rounded-lg border border-[#EAE6E1] bg-white px-3.5 py-2.5 text-sm text-[#1F1F1F] focus:border-[#C58F99] focus:outline-none"
          />
        </div>
      </div>
      <DeliveryLocationCapture
        key={`${city}\n${address}`}
        city={city}
        address={address}
        coordinates={deliveryCoordinates}
        disabled={loading}
        onCoordinatesChange={setDeliveryCoordinates}
      />

      <div className="border-t border-[#EAE6E1] pt-3">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-[#6B655F]">
            Total à payer à la livraison :
          </span>
          <span className="text-lg font-semibold text-[#1F1F1F]">
            {totalAmount.toFixed(2)} DH
          </span>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full cursor-pointer rounded-full bg-[#1F1F1F] py-3.5 text-sm font-medium text-white transition hover:bg-[#383838] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? "Envoi en cours..."
            : `Confirmer la commande • ${totalAmount.toFixed(2)} DH`}
        </button>
      </div>
    </form>
  );
}
