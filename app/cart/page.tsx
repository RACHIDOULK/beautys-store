"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { Trash2, ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useState } from "react";
import DeliveryLocationCapture from "@/components/DeliveryLocationCapture";
import type { Coordinates } from "@/lib/order-tracking-geo";

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, clearCart, cartTotal, routineDiscount } = useCart();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [deliveryCoordinates, setDeliveryCoordinates] =
    useState<Coordinates | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const router = useRouter();
  const eligibleProduct = cart.find((item) => item.is_bestseller);
  const eligibleSubtotal = eligibleProduct?.price ?? 0;
  const couponDiscount =
    appliedCoupon === "BEAUTY5" && eligibleSubtotal > 0
      ? Number((eligibleSubtotal * 0.05).toFixed(2))
      : 0;

  const handleCheckout = async () => {
    if (!customerName.trim() || !phone.trim() || !address.trim() || !city.trim()) {
      alert("يرجى ملء جميع معلومات التوصيل (الاسم، الهاتف، المدينة، العنوان).");
      return;
    }

    setIsCheckingOut(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        alert("يجب عليك تسجيل الدخول أولاً لإتمام الطلب.");
        router.push("/login");
        return;
      }

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cart.map(({ id, quantity, formatId, routineOwnerId, routineIndex }) => ({ id, quantity, formatId, routineOwnerId, routineIndex })),
          customerName,
          phone,
          address,
          city,
          destinationLat: deliveryCoordinates?.lat,
          destinationLng: deliveryCoordinates?.lng,
          couponCode: couponDiscount > 0 ? appliedCoupon : null,
        }),
      });
      const result = await response.json() as {
        order?: { id?: string };
        error?: string;
        destinationCoordinatesSaved?: boolean;
      };

      if (response.status === 401) {
        alert(result.error ?? "يجب عليك تسجيل الدخول أولاً لإتمام الطلب.");
        router.push("/login");
        return;
      }
      if (!response.ok || !result.order?.id) {
        alert(result.error ?? "حدث خطأ أثناء إتمام الطلب. يرجى المحاولة مرة أخرى.");
        return;
      }

      if (
        deliveryCoordinates &&
        result.destinationCoordinatesSaved !== true
      ) {
        alert(
          "Votre commande est enregistrée, mais la position GPS n’a pas pu être sauvegardée. Le suivi précis ne sera pas disponible.",
        );
      }
      clearCart();
      router.push(`/order-success/${result.order.id}`);
    } catch (error) {
      console.error("خطأ في إتمام الطلب:", error);
      alert("حدث خطأ أثناء إتمام الطلب. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  const applyCoupon = () => {
    const normalizedCode = couponCode.trim().toUpperCase();
    if (normalizedCode !== "BEAUTY5") {
      setAppliedCoupon("");
      setCouponMessage("رمز الخصم غير صالح.");
      return;
    }
    if (eligibleSubtotal <= 0) {
      setAppliedCoupon("");
      setCouponMessage("Le code s’applique une seule fois à un produit éligible.");
      return;
    }

    setAppliedCoupon(normalizedCode);
    setCouponMessage("Remise de 5 % appliquée une fois à un produit éligible.");
  };

  if (cart.length === 0) {
    return (
      <div className="container mx-auto px-4 py-24 text-center max-w-md">
        <h1 className="text-3xl font-serif font-bold text-gray-900 mb-4">Votre panier est vide</h1>
        <p className="text-gray-500 mb-8 text-sm">Découvrez nos produits et faites-vous plaisir.</p>
        <Link href="/" className="inline-block bg-black text-white px-8 py-3 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-gray-800 transition">
          Continuer mes achats
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-6xl">
      <h1 className="text-3xl font-serif font-bold text-gray-900 mb-10 text-center">Mon Panier</h1>

      <div className="flex flex-col lg:flex-row gap-12">
        <div className="flex-1">
          <div className="border-t border-gray-200">
            {cart.map((item) => (
              <div key={`${item.id}-${item.formatId ?? "default"}-${item.routineOwnerId ?? "single"}-${item.routineIndex ?? "single"}`} className="flex items-center gap-4 md:gap-6 border-b border-gray-200 py-6">
                <div className="relative w-24 h-24 bg-gray-50 rounded-lg flex items-center justify-center p-2 shrink-0">
                  <Image
                    src={item.image_url}
                    alt={item.name}
                    className="object-contain mix-blend-multiply"
                    fill
                    sizes="96px"
                    unoptimized
                  />
                </div>

                <div className="flex-1">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{item.brand}</p>
                  <h3 className="font-medium text-gray-900 text-sm md:text-base">{item.name}</h3>
                  {item.formatLabel && <p className="text-xs text-gray-500">Format : {item.formatLabel}</p>}
                  <p className="text-black font-bold mt-1 text-sm">{item.price} DH</p>
                </div>

                <div className="flex items-center border border-gray-200 rounded-md">
                  <button
                    type="button"
                    aria-label={`Diminuer la quantité de ${item.name}`}
                    onClick={() => updateQuantity(item.id, item.quantity - 1, item.formatId, item.routineOwnerId, item.routineIndex)}
                    className="px-3 py-1.5 text-gray-500 hover:text-black transition"
                  >
                    -
                  </button>
                  <span className="px-2 text-sm font-medium">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label={`Augmenter la quantité de ${item.name}`}
                    onClick={() => updateQuantity(item.id, item.quantity + 1, item.formatId, item.routineOwnerId, item.routineIndex)}
                    className="px-3 py-1.5 text-gray-500 hover:text-black transition"
                  >
                    +
                  </button>
                </div>

                <p className="font-bold text-gray-900 w-20 text-right hidden sm:block">{item.price * item.quantity} DH</p>

                <button
                  type="button"
                  aria-label={`Supprimer ${item.name} du panier`}
                  onClick={() => removeFromCart(item.id, item.formatId, item.routineOwnerId, item.routineIndex)}
                  className="text-gray-400 hover:text-red-500 transition ml-2"
                >
                  <Trash2 className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full lg:w-[400px]">
          <div className="bg-gray-50 p-8 rounded-2xl border border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-6">Résumé de la commande</h2>

            <div className="space-y-3 mb-6 pb-6 border-b border-gray-200">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Sous-total</span>
                <span>{cartTotal.toFixed(2)} DH</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-sm text-green-700">
                  <span>Réduction BEAUTY5</span>
                  <span>-{couponDiscount.toFixed(2)} DH</span>
                </div>
              )}
              {routineDiscount > 0 && (
                <div className="flex justify-between text-sm text-green-700">
                  <span>Remise routine complète</span>
                  <span>-{routineDiscount.toFixed(2)} DH</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-gray-600">
                <span>Livraison</span>
                <span className="text-green-600 font-medium">Gratuite</span>
              </div>
            </div>

            <div className="flex justify-between font-bold text-lg text-gray-900 mb-8">
              <span>Total</span>
              <span>{(cartTotal - couponDiscount - routineDiscount).toFixed(2)} DH</span>
            </div>

            <div className="mb-8">
              <label htmlFor="coupon-code" className="block text-sm font-bold text-gray-900 mb-2">
                Code promo
              </label>
              <div className="flex gap-2">
                <input
                  id="coupon-code"
                  type="text"
                  value={couponCode}
                  onChange={(event) => {
                    setCouponCode(event.target.value);
                    setAppliedCoupon("");
                    setCouponMessage("");
                  }}
                  placeholder="BEAUTY5"
                  maxLength={32}
                  className="min-w-0 flex-1 px-4 py-3 border border-gray-200 rounded-lg text-sm uppercase focus:outline-none focus:border-black transition-colors"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="px-4 py-3 border border-black rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors"
                >
                  Appliquer
                </button>
              </div>
              <p
                className={`mt-2 text-xs ${appliedCoupon ? "text-green-700" : "text-gray-500"}`}
                aria-live="polite"
              >
                {couponMessage || "5 % sur un seul produit éligible de la boutique."}
              </p>
            </div>

            <div className="space-y-3 mb-8">
              <h3 className="font-bold text-gray-900 text-sm mb-3">Informations de livraison</h3>
              <input
                type="text"
                placeholder="Nom complet"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                autoComplete="name"
                maxLength={200}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-black transition-colors"
                required
              />
              <input
                type="tel"
                placeholder="Numéro de téléphone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                autoComplete="tel"
                maxLength={40}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-black transition-colors"
                required
              />
              <input
                type="text"
                placeholder="Ville (ex: Salé, Rabat)"
                value={city}
                onChange={(event) => {
                  setCity(event.target.value);
                  setDeliveryCoordinates(null);
                }}
                autoComplete="address-level2"
                maxLength={100}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-black transition-colors"
                required
              />
              <textarea
                placeholder="Adresse complète"
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value);
                  setDeliveryCoordinates(null);
                }}
                autoComplete="street-address"
                maxLength={1000}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-black transition-colors"
                rows={2}
                required
              />
              <DeliveryLocationCapture
                key={`${city}\n${address}`}
                city={city}
                address={address}
                coordinates={deliveryCoordinates}
                disabled={isCheckingOut}
                onCoordinatesChange={setDeliveryCoordinates}
              />
            </div>

            <button
              onClick={handleCheckout}
              disabled={isCheckingOut}
              className="w-full bg-black text-white font-bold py-4 rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 text-sm uppercase tracking-widest"
            >
              {isCheckingOut ? "Traitement..." : "Passer la commande"}
              {!isCheckingOut && <ArrowRight className="w-4 h-4" />}
            </button>

            <div className="mt-6 space-y-2">
              <div className="flex items-center gap-2 text-xs text-gray-500 justify-center">
                <ShieldCheck className="w-4 h-4 text-[#0c1f1c]" />
                Paiement à la livraison sécurisé
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500 justify-center">
                <Truck className="w-4 h-4 text-[#0c1f1c]" />
                Livraison rapide partout au Maroc
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
