"use client";

type RoutineProductOption = { id: number; brand: string; name: string };

export default function ProductRoutineEditor({
  products,
  selectedIds,
  excludeId,
  currentBrand,
  currentName,
  onChange,
}: {
  products: RoutineProductOption[];
  selectedIds: number[];
  excludeId?: number;
  currentBrand: string;
  currentName: string;
  onChange: (ids: number[]) => void;
}) {
  const options = products.filter((product) => product.id !== excludeId);
  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
      <div>
        <h3 className="font-bold text-slate-900">Complétez votre routine</h3>
        <p className="mt-1 text-xs text-slate-500">Le produit en cours est l’étape 1. Choisissez ensuite les produits complémentaires.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="block min-w-0 text-xs font-semibold text-slate-700">
          Étape 1 · Produit en cours
          <div className="mt-1 flex h-10 items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 px-2 font-normal text-slate-600" title={`${currentBrand} — ${currentName}`}>
            <span className="truncate">{currentBrand || "Marque"} — {currentName || "Produit en cours"}</span>
          </div>
        </div>
        {[0, 1].map((stepIndex) => (
          <label key={stepIndex} className="block text-xs font-semibold text-slate-700">
            Étape {stepIndex + 2}
            <select
              value={selectedIds[stepIndex] ? String(selectedIds[stepIndex]) : ""}
              disabled={stepIndex > selectedIds.length}
              onChange={(event) => {
                const next = [...selectedIds];
                const id = Number(event.target.value);
                if (event.target.value) next[stepIndex] = id;
                else next.splice(stepIndex, 1);
                onChange(next.filter((item) => Number.isSafeInteger(item) && item > 0));
              }}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2 font-normal"
            >
              <option value="">Aucun produit</option>
              {options.map((product) => {
                const selectedElsewhere = selectedIds.some((id, index) => id === product.id && index !== stepIndex);
                return (
                  <option key={product.id} value={product.id} disabled={selectedElsewhere}>
                    {product.brand} — {product.name}
                  </option>
                );
              })}
            </select>
          </label>
        ))}
      </div>
    </section>
  );
}
