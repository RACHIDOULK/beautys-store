"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Package, Clock, CheckCircle, Truck, ArrowRight } from "lucide-react";
import AdminLiveDeliveryButton from "@/components/AdminLiveDeliveryButton";

type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered";

type AdminOrderItem = {
  id: number;
  product_title: string;
  quantity: number;
  unit_price: number;
};

type AdminOrder = {
  id: string;
  created_at: string;
  total_amount: number;
  status: string;
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  coupon_code: string | null;
  discount_amount: number;
  order_items?: AdminOrderItem[];
};

type OrdersApiResponse = {
  orders?: AdminOrder[];
  error?: string;
  message?: string;
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const fetchOrders = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          router.replace("/login");
          return;
        }

        const response = await fetch("/api/admin/orders", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        });
        const result = await response.json() as OrdersApiResponse;

        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (response.status === 403) {
          router.replace("/");
          return;
        }
        if (!response.ok) {
          if (active) setMessage(result.error ?? "تعذر تحميل الطلبات.");
          return;
        }
        if (!Array.isArray(result.orders)) {
          if (active) setMessage("استجابة غير صالحة من خادم الطلبات.");
          return;
        }

        if (active) setOrders(result.orders);
      } catch {
        if (active) setMessage("تعذر الاتصال بخادم الطلبات.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchOrders();
    return () => {
      active = false;
    };
  }, [router]);

  const updateStatus = async (orderId: string, status: OrderStatus) => {
    setMessage("");
    setUpdatingOrderId(orderId);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/login");
        return;
      }

      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orderId, status }),
      });
      const result = await response.json() as OrdersApiResponse;

      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/");
        return;
      }
      if (!response.ok) {
        setMessage(result.error ?? "تعذر تحديث حالة الطلب.");
        return;
      }

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId ? { ...order, status } : order,
        ),
      );
    } catch {
      setMessage("تعذر الاتصال بخادم الطلبات.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <span className="bg-yellow-50 text-yellow-600 px-2 py-1 rounded text-xs font-bold flex items-center gap-1"><Clock className="w-3 h-3" /> En attente</span>;
      case "confirmed":
        return <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-bold flex items-center gap-1"><Clock className="w-3 h-3" /> Confirmée</span>;
      case "shipped":
        return <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-bold flex items-center gap-1"><Truck className="w-3 h-3" /> Expédiée</span>;
      case "delivered":
        return <span className="bg-green-50 text-green-600 px-2 py-1 rounded text-xs font-bold flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Livrée</span>;
      default:
        return <span className="bg-gray-50 text-gray-600 px-2 py-1 rounded text-xs font-bold">{status}</span>;
    }
  };

  if (loading) return <div className="text-center py-20">جاري تحميل الطلبات...</div>;

  return (
    <div className="container mx-auto px-4 py-12 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Package className="w-7 h-7" />
          إدارة الطلبات (Orders)
        </h1>
        <Link href="/admin" className="text-sm font-bold text-pink-600 hover:underline flex items-center gap-1">
          <ArrowRight className="w-4 h-4 rotate-180" />
          العودة للوحة التحكم
        </Link>
      </div>

      {message && (
        <div className="p-3 rounded-lg text-sm mb-6 bg-red-50 text-red-700" role="alert">
          {message}
        </div>
      )}

      <AdminLiveDeliveryButton
        orderIds={orders
          .filter((order) => order.status === "shipped")
          .map((order) => order.id)}
      />

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-sm text-gray-600">
                <th className="p-4 font-semibold">رقم الطلب</th>
                <th className="p-4 font-semibold">معلومات التوصيل</th>
                <th className="p-4 font-semibold">التاريخ</th>
                <th className="p-4 font-semibold">المجموع</th>
                <th className="p-4 font-semibold">الحالة</th>
                <th className="p-4 font-semibold">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">لا توجد طلبات حالياً.</td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                    <td className="p-4 font-medium text-sm">#{order.id.split("-")[0].toUpperCase()}</td>
                    <td className="p-4 text-sm">
                      <p className="font-bold">{order.customer_name || "—"}</p>
                      <p className="text-gray-500">{order.phone || "—"}</p>
                      <p className="text-gray-500 text-xs">
                        {order.city || "—"} - {order.address || "—"}
                      </p>
                      {order.order_items && order.order_items.length > 0 && (
                        <ul className="mt-2 space-y-1 border-t border-gray-100 pt-2">
                          {order.order_items.map((item) => (
                            <li
                              key={item.id}
                              className="flex justify-between gap-4 text-xs"
                            >
                              <span>
                                {item.quantity} × {item.product_title}
                              </span>
                              <span className="shrink-0">
                                {(item.unit_price * item.quantity).toFixed(2)} DH
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="p-4 text-sm text-gray-600">
                      {new Date(order.created_at).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="p-4 font-bold text-sm">
                      {order.total_amount.toFixed(2)} DH
                      {order.coupon_code && (
                        <span className="block text-xs font-medium text-green-700">
                          {order.coupon_code} · -{order.discount_amount.toFixed(2)} DH
                        </span>
                      )}
                    </td>
                    <td className="p-4">{getStatusBadge(order.status)}</td>
                    <td className="p-4">
                      <select
                        aria-label={`تحديث حالة الطلب ${order.id}`}
                        value={order.status}
                        disabled={updatingOrderId === order.id}
                        onChange={(event) => {
                          const status = event.target.value;
                          if (status === "pending" || status === "confirmed" || status === "shipped" || status === "delivered") {
                            void updateStatus(order.id, status);
                          }
                        }}
                        className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-pink-500 disabled:opacity-50"
                      >
                        <option value="pending">En attente</option>
                        <option value="confirmed">Confirmée</option>
                        <option value="shipped">Expédiée</option>
                        <option value="delivered">Livrée</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
