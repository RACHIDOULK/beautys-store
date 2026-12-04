import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import AddToCartButton from "./AddToCartButton";
import { Star, ShieldCheck, Truck, RotateCcw } from "lucide-react";
import Link from "next/link";

export const instant = false;

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;

  const { data: product, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", resolvedParams.id)
    .single();

  if (error || !product) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-8 md:py-16">
      <Link href="/" className="text-sm text-gray-500 hover:text-black mb-8 inline-block">
        ← Retour à la boutique
      </Link>

      <div className="flex flex-col md:flex-row gap-12">
        <div className="w-full md:w-1/2">
          <div className="bg-gray-50 rounded-2xl overflow-hidden aspect-square flex items-center justify-center p-8 border border-gray-100">
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-contain mix-blend-multiply"
            />
          </div>
        </div>

        <div className="w-full md:w-1/2 flex flex-col justify-center">
          <p className="text-xs font-bold text-pink-600 tracking-widest uppercase mb-2">
            {product.brand}
          </p>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-gray-900 mb-4">{product.name}</h1>

          <div className="flex items-center gap-2 mb-6">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className={`w-4 h-4 ${i < product.rating ? "fill-yellow-400 text-yellow-400" : "fill-gray-200 text-gray-200"}`} />
              ))}
            </div>
            <span className="text-sm text-gray-500">({product.rating}.0) - 124 Avis</span>
          </div>

          <div className="flex items-end gap-3 mb-8">
            <span className="text-3xl font-bold text-gray-900">{product.price} DH</span>
            {product.old_price && (
              <span className="text-xl text-gray-400 line-through mb-1">{product.old_price} DH</span>
            )}
          </div>

          <p className="text-gray-600 leading-relaxed mb-8 border-t border-b border-gray-100 py-6">
            {product.description || "Aucune description disponible pour ce produit."}
          </p>

          <AddToCartButton product={product} />

          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
              <ShieldCheck className="w-5 h-5 text-pink-600" />
              <span>Produit 100% Authentique</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
              <Truck className="w-5 h-5 text-pink-600" />
              <span>Livraison partout au Maroc</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
              <RotateCcw className="w-5 h-5 text-pink-600" />
              <span>Paiement à la livraison</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
