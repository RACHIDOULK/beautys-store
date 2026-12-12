import { createClient } from "@supabase/supabase-js";
import { errorResponse } from "@/lib/admin-server";

type TrackedOrderRecord = {
  id: string;
  status: string;
  customer_name: string | null;
  phone: string | null;
  city: string | null;
  total_amount: number | null;
  created_at: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  const nationalNumber = digits.startsWith("212")
    ? digits.slice(3)
    : digits;
  return nationalNumber.replace(/^0/, "");
}

function toResponseOrder(order: TrackedOrderRecord) {
  return {
    id: order.id,
    status: order.status,
    customer_name: order.customer_name,
    city: order.city,
    total_amount: order.total_amount,
    created_at: order.created_at,
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Données de suivi invalides.", 400);
  }

  if (
    !isRecord(body) ||
    typeof body.phone !== "string" ||
    typeof body.orderId !== "string"
  ) {
    return errorResponse("Données de suivi invalides.", 400);
  }

  const phone = body.phone.trim();
  const orderIdInput = body.orderId.trim().replace(/^#/, "");
  const normalizedPhone = normalizePhone(phone);
  const isFullOrderId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      orderIdInput,
    ) || /^[0-9a-f]{32}$/i.test(orderIdInput);
  const compactOrderId = orderIdInput.replace(/-/g, "").toLowerCase();
  if (
    phone.length > 40 ||
    normalizedPhone.length < 9 ||
    orderIdInput.length > 40 ||
    !isFullOrderId ||
    !/^[0-9a-f]{32}$/.test(compactOrderId)
  ) {
    return errorResponse(
      "Saisissez un téléphone et l’Order ID complet.",
      400,
    );
  }
  const orderId = [
    compactOrderId.slice(0, 8),
    compactOrderId.slice(8, 12),
    compactOrderId.slice(12, 16),
    compactOrderId.slice(16, 20),
    compactOrderId.slice(20),
  ].join("-");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Order tracking API is missing required server environment variables.");
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 503);
  }

  const orderClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  const { data: orders, error } = await orderClient
    .from("orders")
    .select("id, status, customer_name, phone, city, total_amount, created_at")
    .eq("id", orderId)
    .returns<TrackedOrderRecord[]>();

  if (error) {
    console.error("Order tracking API could not fetch the order:", error.message);
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 500);
  }

  const order = orders?.[0];
  if (
    !order ||
    typeof order.phone !== "string" ||
    normalizePhone(order.phone) !== normalizedPhone
  ) {
    return errorResponse(
      "Aucune commande ne correspond à ce téléphone et à cet Order ID.",
      404,
    );
  }
  if (typeof order.status !== "string") {
    console.error("Order tracking API encountered an invalid order status.");
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 500);
  }

  return Response.json(
    { orders: [toResponseOrder(order)] },
    { headers: { "Cache-Control": "no-store" } },
  );
}
