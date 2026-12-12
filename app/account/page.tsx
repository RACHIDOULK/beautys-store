"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
  Package,
  Heart,
  Settings,
  ChevronRight,
  Clock,
} from "lucide-react";
import type { User as SupabaseUser } from "@supabase/supabase-js";

type Order = {
  id: string;
  created_at: string;
  total_amount: number;
  status: string;
};

function getOrderStatus(status: string) {
  switch (status) {
    case "pending":
      return { label: "En attente", className: "bg-yellow-50 text-yellow-600" };
    case "confirmed":
      return { label: "Confirmée", className: "bg-blue-50 text-blue-600" };
    case "shipped":
      return { label: "Expédiée", className: "bg-blue-50 text-blue-600" };
    case "delivered":
      return { label: "Livrée", className: "bg-green-50 text-green-600" };
    default:
      return { label: status, className: "bg-gray-50 text-gray-600" };
  }
}

export default function AccountPage() {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const fetchUserAndOrders = async () => {
      try {
        const { data: { user: currentUser }, error: userError } =
          await supabase.auth.getUser();

        if (userError) {
          if (
            userError.status === 401 ||
            userError.name === "AuthSessionMissingError"
          ) {
            router.replace("/login");
            return;
          }
          throw userError;
        }

        if (!currentUser) {
          router.replace("/login");
          return;
        }
        if (active) setUser(currentUser);

        const { data: ordersData, error: ordersError } = await supabase
          .from("orders")
          .select("id, created_at, total_amount, status")
          .eq("user_id", currentUser.id)
          .order("created_at", { ascending: false })
          .returns<Order[]>();

        if (ordersError) throw ordersError;
        if (active) setOrders(ordersData);
      } catch (error) {
        console.error("Could not load the account page:", error);
        if (active) setMessage("Impossible de charger votre compte. Veuillez réessayer.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchUserAndOrders();
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Could not sign out:", error.message);
        setMessage("Impossible de vous déconnecter. Veuillez réessayer.");
        return;
      }
      router.replace("/");
    } catch (error) {
      console.error("Could not sign out:", error);
      setMessage("Impossible de vous déconnecter. Veuillez réessayer.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-gray-500">Chargement...</div>;
  }

  const userInitial = user?.email?.charAt(0).toUpperCase() || "B";

  return (
    <div className="container mx-auto px-4 py-12 max-w-6xl">
      <h1 className="text-3xl font-serif font-bold text-gray-900 mb-10 text-center">
        Mon Compte
      </h1>

      <div className="flex flex-col md:flex-row gap-12">
        <aside className="w-full md:w-64 shrink-0">
          <div className="bg-gray-50 p-6 rounded-xl mb-6 text-center border border-gray-100">
            <div className="w-16 h-16 bg-[#0c1f1c] text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
              {userInitial}
            </div>
            <p className="text-sm font-medium text-gray-900 truncate">{user?.email}</p>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="mt-4 text-xs font-bold text-red-600 hover:text-red-700 uppercase tracking-widest border border-red-200 px-4 py-2 rounded-full hover:bg-red-50 transition w-full disabled:opacity-50"
            >
              {isLoggingOut ? "Déconnexion..." : "Déconnexion"}
            </button>
          </div>

          <nav className="space-y-1">
            <Link
              href="/account"
              className="flex items-center gap-3 px-4 py-3 bg-gray-100 text-gray-900 font-bold text-sm rounded-lg"
            >
              <User className="w-4 h-4" /> Mon Compte
            </Link>
            <Link
              href="/account"
              className="flex items-center justify-between px-4 py-3 text-gray-600 hover:bg-gray-50 text-sm rounded-lg transition"
            >
              <span className="flex items-center gap-3">
                <Package className="w-4 h-4" /> Mes achats
              </span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </Link>
            <Link
              href="#"
              className="flex items-center justify-between px-4 py-3 text-gray-600 hover:bg-gray-50 text-sm rounded-lg transition"
            >
              <span className="flex items-center gap-3">
                <Heart className="w-4 h-4" /> Mes favoris
              </span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </Link>
            <Link
              href="#"
              className="flex items-center justify-between px-4 py-3 text-gray-600 hover:bg-gray-50 text-sm rounded-lg transition"
            >
              <span className="flex items-center gap-3">
                <Settings className="w-4 h-4" /> Paramètres
              </span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </Link>
          </nav>
        </aside>

        <div className="flex-1">
          <div className="border border-gray-200 rounded-xl p-8 mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Package className="w-5 h-5" strokeWidth={1.5} />
                Historique des commandes
              </h2>
            </div>

            {message && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm mb-6" role="alert">
                {message}
              </div>
            )}

            {orders.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-gray-500 text-sm mb-4">
                  Vous n&apos;avez pas encore passé de commande.
                </p>
                <Link
                  href="/"
                  className="inline-block border border-black px-6 py-2 rounded-full text-xs font-bold hover:bg-black hover:text-white transition uppercase tracking-widest"
                >
                  Découvrir la boutique
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const status = getOrderStatus(order.status);

                  return (
                    <div
                      key={order.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 border border-gray-100 rounded-lg hover:bg-gray-50 transition gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="bg-white border border-gray-200 p-3 rounded-full text-gray-600">
                          <Package className="w-5 h-5" strokeWidth={1.5} />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm">
                            Commande #{order.id.split("-")[0].toUpperCase()}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(order.created_at).toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6 w-full sm:w-auto justify-between sm:justify-end">
                        <div className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full ${status.className}`}>
                          <Clock className="w-3 h-3" />
                          {status.label}
                        </div>
                        <p className="font-bold text-gray-900 text-sm">
                          {order.total_amount.toFixed(2)} DH
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div id="favoris" className="border border-gray-200 rounded-xl p-6 text-center">
              <h3 className="font-bold mb-2 text-sm">Mes favoris</h3>
              <p className="text-xs text-gray-500 mb-4">
                Retrouvez vos produits préférés.
              </p>
              <button
                type="button"
                className="w-full border border-black py-2 rounded-lg text-xs font-bold hover:bg-black hover:text-white transition uppercase tracking-widest"
              >
                Voir mes favoris
              </button>
            </div>
            <div className="border border-gray-200 rounded-xl p-6 text-center">
              <h3 className="font-bold mb-2 text-sm">Programme de fidélité</h3>
              <p className="text-xs text-gray-500 mb-4">
                Découvrez vos avantages exclusifs.
              </p>
              <button
                type="button"
                className="w-full border border-black py-2 rounded-lg text-xs font-bold hover:bg-black hover:text-white transition uppercase tracking-widest"
              >
                En savoir plus
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
