import Link from "next/link";
import { getCatalogBrands } from "@/lib/brands";

export const instant = false;

export default async function BrandsIndexPage() {
  const { brands, error } = await getCatalogBrands();

  if (error) {
    console.error("Could not load catalog brands:", error);
    throw new Error("Impossible de charger les marques.");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 border-b border-[#EAE6E1] pb-6">
        <h1 className="text-2xl font-light text-[#1F1F1F] sm:text-3xl">
          Nos Marques Partenaires
        </h1>
        <p className="mt-2 text-sm text-[#6B655F]">
          Toutes nos marques sont 100% authentiques et sélectionnées avec soin.
        </p>
      </div>

      {brands.length > 0 ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4">
          {brands.map((brand) => (
            <Link
              key={brand.id}
              href={`/marques/${brand.slug}`}
              className="group flex flex-col items-center justify-center rounded-2xl border border-[#EAE6E1] bg-white p-6 text-center shadow-xs transition hover:border-[#C58F99] hover:shadow-sm"
            >
              <span className="text-lg font-semibold tracking-wider text-[#1F1F1F] transition group-hover:text-[#C58F99]">
                {brand.name}
              </span>
              <span className="mt-2 text-xs text-[#8C857E]">
                Découvrir les produits →
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#EAE6E1] bg-[#FAF8F6] py-14 text-center">
          <p className="text-sm text-[#6B655F]">
            Aucune marque n&apos;est encore associée aux produits du catalogue.
          </p>
        </div>
      )}
    </div>
  );
}
