"use client";

import { Plus, Trash2 } from "lucide-react";
import type { ProductFormat } from "@/lib/product-formats";

type ProductFormatsEditorProps = {
  formats: ProductFormat[];
  onChange: (next: ProductFormat[]) => void;
};

export default function ProductFormatsEditor({
  formats,
  onChange,
}: ProductFormatsEditorProps) {
  const addFormat = () =>
    onChange([
      ...formats,
      {
        id: `fmt-${crypto.randomUUID()}`,
        label: "",
        sizeNote: "",
        priceDh: 0,
        inStock: true,
      },
    ]);

  const updateFormat = (id: string, patch: Partial<ProductFormat>) =>
    onChange(formats.map((format) =>
      format.id === id ? { ...format, ...patch } : format,
    ));

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-sm">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">Plusieurs formats</h3>
          <p className="mt-1 text-xs text-slate-500">
            Ajoutez les tailles, prix et disponibilités de ce produit.
          </p>
        </div>
        <button
          type="button"
          onClick={addFormat}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus size={14} /> Ajouter un format
        </button>
      </header>

      <div className="space-y-3">
        {formats.map((format, index) => (
          <div
            key={format.id}
            className="grid grid-cols-1 items-end gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-12"
          >
            <label className="text-xs font-semibold text-slate-700 sm:col-span-3">
              Format #{index + 1}
              <input
                required
                maxLength={80}
                value={format.label}
                onChange={(event) => updateFormat(format.id, { label: event.target.value })}
                placeholder="Ex. 90 ml"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-normal"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
              Note / type
              <input
                maxLength={120}
                value={format.sizeNote}
                onChange={(event) => updateFormat(format.id, { sizeNote: event.target.value })}
                placeholder="Standard"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-normal"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
              Prix (DH)
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={format.priceDh || ""}
                onChange={(event) => updateFormat(format.id, { priceDh: Number(event.target.value) })}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-normal"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
              Prix / 100 ml (DH)
              <input
                type="number"
                min="0"
                step="0.01"
                value={format.unitPriceDh ?? ""}
                onChange={(event) => updateFormat(format.id, {
                  unitPriceDh: event.target.value === "" ? undefined : Number(event.target.value),
                })}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-normal"
              />
            </label>
            <div className="flex items-center justify-between gap-2 sm:col-span-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={format.inStock}
                  onChange={(event) => updateFormat(format.id, { inStock: event.target.checked })}
                />
                En stock
              </label>
              <button
                type="button"
                aria-label={`Supprimer le format ${index + 1}`}
                onClick={() => onChange(formats.filter((item) => item.id !== format.id))}
                disabled={formats.length <= 1}
                className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
