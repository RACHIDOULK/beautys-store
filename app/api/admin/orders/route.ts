import { createClient } from "@supabase/supabase-js";
import { authorizeAdmin, errorResponse } from "@/lib/admin-server";

type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered";

function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    value === "pending" ||
    value === "confirmed" ||
    value === "shipped" ||
    value === "delivered"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function createAdminClient(supabaseUrl: string, serviceRoleKey: string) {
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

export async function GET(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.authorized) return authorization.response;

  const adminClient = createAdminClient(
    authorization.supabaseUrl,
    authorization.serviceRoleKey,
  );
  const { data: orders, error } = await adminClient
    .from("orders")
    .select(`
      id,
      created_at,
      total_amount,
      status,
      customer_name,
      phone,
      address,
      city,
      coupon_code,
      discount_amount,
      order_items (
        id,
        product_title,
        quantity,
        unit_price
      )
    `)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Admin API could not fetch orders:", error.message);
    return errorResponse("تعذر تحميل الطلبات.", 500);
  }

  return Response.json(
    { orders },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PATCH(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.authorized) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("بيانات الطلب غير صالحة.", 400);
  }

  if (!isRecord(body)) {
    return errorResponse("تحقق من بيانات تحديث الطلب.", 400);
  }

  const { orderId, status } = body;
  if (
    typeof orderId !== "string" ||
    orderId.trim().length === 0 ||
    !isOrderStatus(status)
  ) {
    return errorResponse("تحقق من بيانات تحديث الطلب.", 400);
  }

  const adminClient = createAdminClient(
    authorization.supabaseUrl,
    authorization.serviceRoleKey,
  );
  const { data, error } = await adminClient
    .from("orders")
    .update({
      status,
      ...(status === "shipped"
        ? {}
        : {
            courier_lat: null,
            courier_lng: null,
            courier_location_updated_at: null,
          }),
    })
    .eq("id", orderId.trim())
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Admin API could not update an order:", error.message);
    return errorResponse("تعذر تحديث حالة الطلب.", 500);
  }
  if (!data) {
    return errorResponse("الطلب غير موجود.", 404);
  }

  return Response.json(
    { message: "تم تحديث حالة الطلب." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
