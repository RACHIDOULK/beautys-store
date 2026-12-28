"use client";

import type { ProductRoutine } from "@/lib/product-routines";

type RoutineProductOption = { id: number; brand: string; name: string };

export default function ProductRoutineEditor({
  products,
  routines,
  excludeId,
  currentBrand,
  currentName,
  onChange,
}: {
  products: RoutineProductOption[];
  routines: ProductRoutine[];
  excludeId?: number;
  currentBrand: string;
  currentName: string;
  onChange: (routines: ProductRoutine[]) => void;
}) {
  const options = products.filter((product) => product.id !== excludeId);
  const updateRoutine = (index: number, patch: Partial<ProductRoutine>) => {
    const next = [...routines];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div>
        <h3 className="font-bold text-slate-900">Routines complémentaires</h3>
        <p className="mt-1 text-xs text-slate-500">Ajoutez autant de routines que nécessaire. Le produit modifié sera la première étape de chacune.</p>
      </div>
      {routines.map((routine, routineIndex) => {
        return (
          <div key={routineIndex} className="space-y-3 rounded-lg border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-bold text-slate-800">Routine {routineIndex + 1}</h4>
              <button type="button" onClick={() => onChange(routines.filter((_, index) => index !== routineIndex))} className="text-xs font-semibold text-rose-600 hover:text-rose-700">Supprimer cette routine</button>
            </div>
            <label className="block text-xs font-semibold text-slate-700">
              Nom de la routine
              <input
                value={routine.title}
                maxLength={120}
                onChange={(event) => updateRoutine(routineIndex, { title: event.target.value })}
                placeholder={routineIndex === 0 ? "Ex. Routine hydratation" : "Ex. Routine du soir"}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              Présentation
              <textarea
                value={routine.description}
                maxLength={1000}
                rows={2}
                onChange={(event) => updateRoutine(routineIndex, { description: event.target.value })}
                placeholder="Décrivez les étapes et l’objectif de cette routine."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              Remise sur la routine complète (%)
              <input
                type="number"
                min={0}
                max={90}
                step={1}
                value={routine.discountPercent ?? 10}
                onChange={(event) => updateRoutine(routineIndex, { discountPercent: Number(event.target.value) })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="min-w-0 text-xs font-semibold text-slate-700">
                Étape 1 · Produit en cours
                <div className="mt-1 flex h-10 items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 px-2 font-normal text-slate-600" title={`${currentBrand} — ${currentName}`}>
                  <span className="truncate">{currentBrand || "Marque"} — {currentName || "Produit en cours"}</span>
                </div>
              </div>
              {[0, 1].map((stepIndex) => (
                <label key={stepIndex} className="block text-xs font-semibold text-slate-700">
                  Étape {stepIndex + 2}
                  <select
                    value={routine.productIds[stepIndex] ? String(routine.productIds[stepIndex]) : ""}
                    disabled={stepIndex > routine.productIds.length}
                    onChange={(event) => {
                      const productIds = [...routine.productIds];
                      if (event.target.value) productIds[stepIndex] = Number(event.target.value);
                      else productIds.splice(stepIndex, 1);
                      updateRoutine(routineIndex, { productIds: productIds.filter((id) => Number.isSafeInteger(id) && id > 0) });
                    }}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2 font-normal"
                  >
                    <option value="">Aucun produit</option>
                    {options.map((product) => (
                      <option key={product.id} value={product.id} disabled={routine.productIds.some((id, index) => id === product.id && index !== stepIndex)}>
                        {product.brand} — {product.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => onChange([...routines, { title: "", description: "", productIds: [], discountPercent: 10 }])}
        className="rounded-lg bg-zinc-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
      >
        + Ajouter une routine
      </button>
    </section>
  );
}
