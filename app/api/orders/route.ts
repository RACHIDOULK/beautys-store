import { createClient } from "@supabase/supabase-js";
import { errorResponse } from "@/lib/admin-server";
import { parseCoordinates } from "@/lib/order-tracking-geo";
import { parseProductFormats, type ProductFormat } from "@/lib/product-formats";
import { parseProductRoutines, type ProductRoutine } from "@/lib/product-routines";

type CheckoutProduct = {
  id: number;
  name: string;
  price: number | string;
  is_bestseller: boolean;
  formats: ProductFormat[] | null;
  routines: ProductRoutine[] | null;
};

type CheckoutLine = {
  id: number;
  quantity: number;
  formatId?: string;
  routineOwnerId?: number;
  routineIndex?: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseCheckoutLines(value: unknown): CheckoutLine[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 50) {
    return null;
  }

  const lines: CheckoutLine[] = [];
  const seenLines = new Set<string>();

  for (const lineValue of value) {
    if (
      !isRecord(lineValue) ||
      typeof lineValue.id !== "number" ||
      !Number.isInteger(lineValue.id) ||
      lineValue.id <= 0 ||
      typeof lineValue.quantity !== "number" ||
      !Number.isInteger(lineValue.quantity) ||
      lineValue.quantity < 1 ||
      lineValue.quantity > 99 ||
      (lineValue.formatId !== undefined &&
        (typeof lineValue.formatId !== "string" || lineValue.formatId.length > 80)) ||
      (lineValue.routineOwnerId !== undefined && (typeof lineValue.routineOwnerId !== "number" || !Number.isSafeInteger(lineValue.routineOwnerId) || lineValue.routineOwnerId <= 0)) ||
      (lineValue.routineIndex !== undefined && (typeof lineValue.routineIndex !== "number" || !Number.isSafeInteger(lineValue.routineIndex) || lineValue.routineIndex < 0)) ||
      ((lineValue.routineOwnerId === undefined) !== (lineValue.routineIndex === undefined))
    ) {
      return null;
    }

    const formatId = typeof lineValue.formatId === "string" ? lineValue.formatId : undefined;
    const routineOwnerId = lineValue.routineOwnerId as number | undefined;
    const routineIndex = lineValue.routineIndex as number | undefined;
    const key = `${lineValue.id}:${formatId ?? ""}:${routineOwnerId ?? ""}:${routineIndex ?? ""}`;
    if (seenLines.has(key)) return null;
    seenLines.add(key);
    lines.push({
      id: lineValue.id,
      quantity: lineValue.quantity,
      ...(formatId ? { formatId } : {}),
      ...(routineOwnerId !== undefined && routineIndex !== undefined ? { routineOwnerId, routineIndex } : {}),
    });
  }

  return lines;
}

function parseDeliveryField(
  value: unknown,
  maxLength: number,
): string | null {
  if (typeof value !== "string") return null;
  const field = value.trim();
  return field.length > 0 && field.length <= maxLength ? field : null;
}

export async function POST(request: Request) {
  const authorizationHeader = request.headers.get("authorization");
  const tokenMatch = authorizationHeader?.match(/^Bearer\s+(.+)$/i);

  if (!tokenMatch) {
    return errorResponse("يجب عليك تسجيل الدخول أولاً لإتمام الطلب.", 401);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error("Order API is missing required server environment variables.");
    return errorResponse("تعذر إتمام الطلب حالياً.", 503);
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(tokenMatch[1]);

  if (authError) {
    if (authError.status !== 401) {
      console.error("Order API could not verify the user's session:", authError.message);
    }
    return errorResponse(
      authError.status === 401
        ? "جلسة الدخول غير صالحة. سجل الدخول مجدداً."
        : "تعذر التحقق من جلسة الدخول.",
      authError.status === 401 ? 401 : 503,
    );
  }
  if (!authData.user) {
    return errorResponse("جلسة الدخول غير صالحة. سجل الدخول مجدداً.", 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("بيانات الطلب غير صالحة.", 400);
  }
  if (!isRecord(body)) {
    return errorResponse("بيانات الطلب غير صالحة.", 400);
  }

  const lines = parseCheckoutLines(body.items);
  const customerName = parseDeliveryField(body.customerName, 200);
  const phone = parseDeliveryField(body.phone, 40);
  const address = parseDeliveryField(body.address, 1000);
  const city = parseDeliveryField(body.city, 100);
  if (!lines || !customerName || !phone || !address || !city) {
    return errorResponse("تحقق من المنتجات ومعلومات التوصيل.", 400);
  }

  const hasDestinationLat =
    body.destinationLat !== undefined && body.destinationLat !== null;
  const hasDestinationLng =
    body.destinationLng !== undefined && body.destinationLng !== null;
  if (hasDestinationLat !== hasDestinationLng) {
    return errorResponse("إحداثيات عنوان التوصيل غير صالحة.", 400);
  }
  const destinationCoordinates = hasDestinationLat
    ? parseCoordinates(body.destinationLat, body.destinationLng)
    : null;
  if (hasDestinationLat && !destinationCoordinates) {
    return errorResponse("إحداثيات عنوان التوصيل غير صالحة.", 400);
  }

  const rawCouponCode = body.couponCode;
  if (
    rawCouponCode !== undefined &&
    rawCouponCode !== null &&
    typeof rawCouponCode !== "string"
  ) {
    return errorResponse("رمز الخصم غير صالح.", 400);
  }
  const couponCode =
    typeof rawCouponCode === "string" ? rawCouponCode.trim().toUpperCase() : "";
  if (couponCode && couponCode !== "BEAUTY5") {
    return errorResponse("رمز الخصم غير صالح.", 400);
  }

  const orderClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  const hasRoutineBundleLines = lines.some((line) => line.routineOwnerId !== undefined);
  let { data: products, error: productsError } = await orderClient
    .from("products")
    .select("id, name, price, is_bestseller, formats, routines")
    .in("id", [...new Set(lines.map((line) => line.id))])
    .returns<CheckoutProduct[]>();

  if (productsError?.code === "42703") {
    if (hasRoutineBundleLines) {
      return errorResponse("تعذر التحقق من خصم الروتين. يرجى المحاولة لاحقًا.", 503);
    }
    const fallback = await orderClient
      .from("products")
      .select("id, name, price, is_bestseller")
      .in("id", [...new Set(lines.map((line) => line.id))]);
    productsError = fallback.error;
    products = (fallback.data ?? []).map((product) => ({ ...product, formats: [], routines: [] }));
  }

  if (productsError) {
    console.error("Order API could not fetch product prices:", productsError.message);
    return errorResponse("تعذر التحقق من أسعار المنتجات.", 500);
  }
  if (!products || products.length !== new Set(lines.map((line) => line.id)).size) {
    return errorResponse("أحد المنتجات لم يعد متاحاً. حدّث السلة ثم أعد المحاولة.", 400);
  }

  const productsById = new Map(products.map((product) => [product.id, product]));
  const orderItems: {
    product_id: number;
    product_title: string;
    quantity: number;
    unit_price: number;
  }[] = [];
  let subtotalCents = 0;
  let eligibleSubtotalCents = 0;
  const unitPriceByLineKey = new Map<string, number>();

  for (const line of lines) {
    const product = productsById.get(line.id);
    const productFormats = product ? parseProductFormats(product.formats ?? []) : null;
    const selectedFormat = line.formatId
      ? productFormats?.find((format) => format.id === line.formatId)
      : null;
    const price = line.formatId
      ? selectedFormat?.priceDh ?? Number.NaN
      : product ? Number(product.price) : Number.NaN;
    if (
      !product ||
      !Number.isFinite(price) ||
      price <= 0 ||
      typeof product.name !== "string" ||
      product.name.trim().length === 0 ||
      typeof product.is_bestseller !== "boolean" ||
      (line.formatId !== undefined && (!selectedFormat || !selectedFormat.inStock))
    ) {
      console.error("Order API encountered invalid product pricing or promotion data.");
      return errorResponse("تعذر التحقق من بيانات أحد المنتجات.", 500);
    }

    const lineTotalCents = Math.round(price * 100) * line.quantity;
    subtotalCents += lineTotalCents;
    unitPriceByLineKey.set(`${line.id}:${line.formatId ?? ""}:${line.routineOwnerId ?? ""}:${line.routineIndex ?? ""}`, Math.round(price * 100));
    orderItems.push({
      product_id: product.id,
      product_title: selectedFormat
        ? `${product.name} — ${selectedFormat.label}`
        : product.name,
      quantity: line.quantity,
      unit_price: price,
    });
    if (product.is_bestseller && eligibleSubtotalCents === 0) {
      eligibleSubtotalCents = Math.round(price * 100);
    }
  }

  const routineBundles = new Map<string, CheckoutLine[]>();
  for (const line of lines) {
    if (line.routineOwnerId === undefined || line.routineIndex === undefined) continue;
    const key = `${line.routineOwnerId}:${line.routineIndex}`;
    routineBundles.set(key, [...(routineBundles.get(key) ?? []), line]);
  }
  let routineDiscountCents = 0;
  for (const groupedLines of routineBundles.values()) {
    const ownerId = groupedLines[0]?.routineOwnerId;
    const routineIndex = groupedLines[0]?.routineIndex;
    if (ownerId === undefined || routineIndex === undefined) continue;
    const owner = productsById.get(ownerId);
    const routines = parseProductRoutines(owner?.routines ?? []);
    const routine = routines?.[routineIndex];
    if (!routine || routine.productIds.length === 0 || routine.productIds.includes(ownerId)) continue;
    const expectedIds = new Set([ownerId, ...routine.productIds]);
    if (
      groupedLines.length !== expectedIds.size ||
      new Set(groupedLines.map((line) => line.id)).size !== expectedIds.size ||
      groupedLines.some((line) => !expectedIds.has(line.id))
    ) continue;
    const bundleQuantity = Math.min(...groupedLines.map((line) => line.quantity));
    const bundleSubtotalCents = groupedLines.reduce((sum, line) => {
      const priceCents = unitPriceByLineKey.get(`${line.id}:${line.formatId ?? ""}:${line.routineOwnerId}:${line.routineIndex}`) ?? 0;
      return sum + priceCents * bundleQuantity;
    }, 0);
    routineDiscountCents += Math.round(bundleSubtotalCents * routine.discountPercent / 100);
  }

  if (couponCode && eligibleSubtotalCents === 0) {
    return errorResponse(
      "BEAUTY5 s’applique une seule fois à un produit éligible.",
      400,
    );
  }

  const couponDiscountCents = couponCode
    ? Math.round((eligibleSubtotalCents * 5) / 100)
    : 0;
  const discountCents = couponDiscountCents + routineDiscountCents;
  const totalCents = subtotalCents - discountCents;
  let orderId: string | null = null;
  let destinationCoordinatesSaved = false;
  let orderCreatedWithRpc = false;
  const { data: rpcOrderId, error: rpcError } = await orderClient.rpc(
    "create_order_with_items",
    {
      p_user_id: authData.user.id,
      p_total_amount: totalCents / 100,
      p_customer_name: customerName,
      p_phone: phone,
      p_address: address,
      p_city: city,
      p_coupon_code: couponCode || null,
      p_discount_amount: discountCents / 100,
      p_items: orderItems,
    },
  );

  if (!rpcError && typeof rpcOrderId === "string") {
    orderId = rpcOrderId;
    orderCreatedWithRpc = true;
  } else {
    if (rpcError) {
      console.error("Order API RPC failed, using direct insert:", rpcError.message);
    }

    const { data: insertedOrder, error: insertError } = await orderClient
      .from("orders")
      .insert({
        user_id: authData.user.id,
        total_amount: totalCents / 100,
        status: "pending",
        customer_name: customerName,
        phone,
        address,
        city,
        dest_lat: destinationCoordinates?.lat ?? null,
        dest_lng: destinationCoordinates?.lng ?? null,
        coupon_code: couponCode || null,
        discount_amount: discountCents / 100,
      })
      .select("id")
      .single();

    if (insertError || typeof insertedOrder?.id !== "string") {
      console.error("Order API could not save an order:", insertError?.message);
      return errorResponse("حدث خطأ أثناء إتمام الطلب. يرجى المحاولة مرة أخرى.", 500);
    }

    const insertedOrderId = insertedOrder.id;
    const { error: itemsError } = await orderClient
      .from("order_items")
      .insert(
        orderItems.map((item) => ({
          order_id: insertedOrderId,
          product_id: item.product_id,
          product_title: item.product_title,
          quantity: item.quantity,
          unit_price: item.unit_price,
        })),
      );

    if (itemsError) {
      await orderClient.from("orders").delete().eq("id", insertedOrderId);
      console.error("Order API could not save order items:", itemsError.message);
      return errorResponse("حدث خطأ أثناء إتمام الطلب. يرجى المحاولة مرة أخرى.", 500);
    }

    orderId = insertedOrderId;
    destinationCoordinatesSaved = destinationCoordinates !== null;
  }

  if (!orderId) {
    return errorResponse("حدث خطأ أثناء إتمام الطلب. يرجى المحاولة مرة أخرى.", 500);
  }

  if (orderCreatedWithRpc && destinationCoordinates) {
    const { data: updatedOrder, error: locationError } = await orderClient
      .from("orders")
      .update({
        dest_lat: destinationCoordinates.lat,
        dest_lng: destinationCoordinates.lng,
      })
      .eq("id", orderId)
      .select("id")
      .maybeSingle();

    if (locationError || !updatedOrder) {
      console.error(
        "Order API could not save the delivery coordinates:",
        locationError?.message ?? "The created order was not found.",
      );
    } else {
      destinationCoordinatesSaved = true;
    }
  }

  return Response.json(
    {
      order: { id: orderId },
      subtotal: subtotalCents / 100,
      discount: discountCents / 100,
      routineDiscount: routineDiscountCents / 100,
      total: totalCents / 100,
      destinationCoordinatesSaved,
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
