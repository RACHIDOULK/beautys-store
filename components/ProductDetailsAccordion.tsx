"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { ProductFormat } from "@/lib/product-formats";

type ProductDetailsAccordionProps = {
  description: string;
  brand: string;
  category: string | null;
  sku: string | null;
  stock: number | null;
  status: string | null;
  formats?: ProductFormat[] | null;
  usageTips?: string | null;
  ingredients?: string | null;
  precautionsUsage?: string | null;
};

export default function ProductDetailsAccordion({
  description,
  brand,
  category,
  sku,
  stock,
  status,
  formats = [],
  usageTips,
  ingredients,
  precautionsUsage,
}: ProductDetailsAccordionProps) {
  const [openSection, setOpenSection] = useState("description");
  const isOutOfStock = stock === 0 || status === "out_of_stock";
  const availability =
    isOutOfStock
      ? "En rupture de stock"
      : stock !== null
        ? `En stock (${stock})`
        : status === "active" || status === "low_stock"
          ? "En stock"
          : null;
  const details = [
    { label: "Marque", value: brand },
    ...(category ? [{ label: "Catégorie", value: category }] : []),
    ...(sku ? [{ label: "Référence", value: sku }] : []),
    ...(availability ? [{ label: "Disponibilité", value: availability }] : []),
  ];

  return (
    <div className="divide-y divide-zinc-200 border-y border-zinc-200 text-sm">
      <section className="py-3">
        <button
          type="button"
          aria-expanded={openSection === "description"}
          onClick={() =>
            setOpenSection((current) =>
              current === "description" ? "" : "description",
            )
          }
          className="flex w-full items-center justify-between text-left font-semibold text-zinc-900"
        >
          Description détaillée
          {openSection === "description" ? (
            <ChevronUp size={16} />
          ) : (
            <ChevronDown size={16} />
          )}
        </button>
        {openSection === "description" && (
          <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-zinc-600">
            {description || "Aucune description disponible pour ce produit."}
          </p>
        )}
      </section>

      <section className="py-3">
        <button
          type="button"
          aria-expanded={openSection === "details"}
          onClick={() =>
            setOpenSection((current) => (current === "details" ? "" : "details"))
          }
          className="flex w-full items-center justify-between text-left font-semibold text-zinc-900"
        >
          Informations produit
          {openSection === "details" ? (
            <ChevronUp size={16} />
          ) : (
            <ChevronDown size={16} />
          )}
        </button>
        {openSection === "details" && (
          <dl className="mt-3 space-y-2 text-xs">
            {details.map((detail) => (
              <div
                key={detail.label}
                className="flex items-start justify-between gap-4"
              >
                <dt className="text-zinc-500">{detail.label}</dt>
                <dd className="text-right font-medium text-zinc-800">
                  {detail.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {formats && formats.length > 0 && (
        <section className="py-3">
          <button
            type="button"
            aria-expanded={openSection === "formats"}
            onClick={() => setOpenSection((current) => current === "formats" ? "" : "formats")}
            className="flex w-full items-center justify-between text-left font-semibold text-zinc-900"
          >
            Formats disponibles
            {openSection === "formats" ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {openSection === "formats" && (
            <ul className="mt-3 space-y-2 text-xs">
              {formats.map((format) => (
                <li key={format.id} className="flex items-start justify-between gap-4">
                  <span className="text-zinc-700">
                    {format.label}{format.sizeNote ? ` · ${format.sizeNote}` : ""}
                  </span>
                  <span className="text-right font-medium text-zinc-800">
                    {format.priceDh.toFixed(2)} DH · {format.inStock ? "En stock" : "Rupture"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {[
        { key: "usage", label: "Conseils d'utilisation", value: usageTips },
        { key: "ingredients", label: "Ingrédients", value: ingredients },
        { key: "precautions", label: "Précautions d'usage", value: precautionsUsage },
      ].filter((item) => item.value?.trim()).map((item) => (
        <section key={item.key} className="py-3">
          <button
            type="button"
            aria-expanded={openSection === item.key}
            onClick={() => setOpenSection((current) => current === item.key ? "" : item.key)}
            className="flex w-full items-center justify-between text-left font-semibold text-zinc-900"
          >
            {item.label}
            {openSection === item.key ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {openSection === item.key && (
            <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-zinc-600">
              {item.value}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
