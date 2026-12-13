import { createClient } from "@supabase/supabase-js";
import { authorizeAdmin, errorResponse } from "@/lib/admin-server";

type ProductFields = {
  brand: string;
  name: string;
  sku: string | null;
  stock: number | null;
  status: ProductStatus;
  price: number;
  old_price: number | null;
  rating: number;
  description: string;
  category: "Parfums" | "Maquillage" | "Soin" | "Cheveux";
  is_bestseller: boolean;
};

type ProductInput = ProductFields & {
  image_url: string;
  images: string[];
};

type ProductStatus = "active" | "low_stock" | "out_of_stock" | "draft";

const adminProductSelection =
  "id, brand, name, sku, stock, status, category, price, old_price, rating, image_url, images, description, is_bestseller, created_at";

const imageExtensions: Record<string, string> = {
  "image/avif": "avif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const maxProductImages = 8;
const maxImageSizeBytes = 3 * 1024 * 1024;
const maxTotalImageSizeBytes = 4 * 1024 * 1024;
const imageBucket = "product-images";

function normalizeProductStatus(
  stock: number | null,
  status: ProductStatus,
): ProductStatus {
  if (status === "draft") return "draft";
  if (status === "out_of_stock" || stock === 0) return "out_of_stock";
  if (status === "low_stock" || (stock !== null && stock <= 15)) {
    return "low_stock";
  }
  return "active";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseProductFields(input: unknown): ProductFields | null {
  if (!isRecord(input)) {
    return null;
  }

  const {
    brand,
    name,
    sku,
    stock,
    status,
    price,
    old_price,
    rating,
    description,
    category,
    is_bestseller,
  } = input;

  const parsedSku =
    sku === undefined || sku === null || sku === ""
      ? null
      : typeof sku === "string" && sku.trim().length <= 100
        ? sku.trim() || null
        : undefined;
  const parsedStock =
    stock === undefined || stock === null || stock === ""
      ? null
      : typeof stock === "number" &&
          Number.isSafeInteger(stock) &&
          stock >= 0
        ? stock
        : undefined;
  const parsedStatus = status === undefined ? "active" : status;

  if (
    typeof brand !== "string" ||
    brand.trim().length === 0 ||
    brand.length > 200 ||
    typeof name !== "string" ||
    name.trim().length === 0 ||
    name.length > 200 ||
    parsedSku === undefined ||
    parsedStock === undefined ||
    (parsedStatus !== "active" &&
      parsedStatus !== "low_stock" &&
      parsedStatus !== "out_of_stock" &&
      parsedStatus !== "draft") ||
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price <= 0 ||
    (old_price !== null &&
      (typeof old_price !== "number" ||
        !Number.isFinite(old_price) ||
        old_price <= 0)) ||
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    typeof description !== "string" ||
    description.length > 10000 ||
    (category !== "Parfums" &&
      category !== "Maquillage" &&
      category !== "Soin" &&
      category !== "Cheveux") ||
    (is_bestseller !== undefined && typeof is_bestseller !== "boolean") ||
    (is_bestseller === true && category !== "Parfums")
  ) {
    return null;
  }

  const normalizedStatus = normalizeProductStatus(parsedStock, parsedStatus);

  return {
    brand: brand.trim(),
    name: name.trim(),
    sku: parsedSku,
    stock: parsedStock,
    status: normalizedStatus,
    price,
    old_price,
    rating,
    description,
    category,
    is_bestseller: is_bestseller === true,
  };
}

function parseImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 2048) {
    return null;
  }

  try {
    const imageUrl = new URL(value.trim());
    if (imageUrl.protocol === "http:" || imageUrl.protocol === "https:") {
      return imageUrl.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function parseProduct(input: unknown): ProductInput | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return null;
  }

  const product = input as Record<string, unknown>;
  const fields = parseProductFields(product);
  if (!fields) {
    return null;
  }

  let images: string[];
  if (product.images === undefined) {
    const imageUrl = parseImageUrl(product.image_url);
    if (!imageUrl) return null;
    images = [imageUrl];
  } else {
    if (
      !Array.isArray(product.images) ||
      product.images.length === 0 ||
      product.images.length > maxProductImages
    ) {
      return null;
    }
    const parsedImages = product.images.map(parseImageUrl);
    if (parsedImages.some((image) => image === null)) return null;
    images = parsedImages.filter((image): image is string => image !== null);
  }

  if (images.length === 0) {
    return null;
  }

  return {
    ...fields,
    image_url: images[0],
    images,
  };
}

function parseProductFormData(formData: FormData): {
  fields: ProductFields;
  imageUrl: string | null;
  files: File[];
} | null {
  const oldPriceValue = formData.get("old_price");
  const bestsellerValue = formData.get("is_bestseller");
  const fields = parseProductFields({
    brand: formData.get("brand"),
    name: formData.get("name"),
    sku: formData.get("sku"),
    stock:
      formData.get("stock") === null || formData.get("stock") === ""
        ? null
        : Number(formData.get("stock")),
    status: formData.get("status") ?? undefined,
    price: Number(formData.get("price")),
    old_price:
      oldPriceValue === null || oldPriceValue === ""
        ? null
        : Number(oldPriceValue),
    rating: Number(formData.get("rating")),
    description: formData.get("description"),
    category: formData.get("category"),
    is_bestseller:
      bestsellerValue === "true"
        ? true
        : bestsellerValue === "false"
          ? false
          : null,
  });
  if (!fields) return null;

  const fileEntries = formData.getAll("images");
  if (fileEntries.length > maxProductImages) return null;

  let totalImageSize = 0;
  const files: File[] = [];
  for (const entry of fileEntries) {
    if (
      typeof entry === "string" ||
      !imageExtensions[entry.type] ||
      entry.size <= 0 ||
      entry.size > maxImageSizeBytes
    ) {
      return null;
    }
    totalImageSize += entry.size;
    if (totalImageSize > maxTotalImageSizeBytes) return null;
    files.push(entry);
  }

  const imageUrl = parseImageUrl(formData.get("image_url"));
  if (files.length === 0 && !imageUrl) return null;

  return { fields, imageUrl, files };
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
  const { data: products, error } = await adminClient
    .from("products")
    .select(adminProductSelection)
    .order("name", { ascending: true });

  if (error) {
    console.error("Admin API could not fetch products:", error.message);
    return errorResponse("تعذر تحميل المنتجات.", 500);
  }

  const { data: productSales, error: salesError } = await adminClient
    .from("product_sales_counts")
    .select("product_id, sales_count");

  if (salesError) {
    console.error("Admin API could not fetch product sales counts:", salesError.message);
    return errorResponse("تعذر تحميل بيانات مبيعات المنتجات.", 500);
  }

  const salesByProductId = new Map<number, number>();
  for (const sale of productSales ?? []) {
    salesByProductId.set(Number(sale.product_id), Number(sale.sales_count));
  }

  return Response.json(
    {
      email: authorization.email,
      products: (products ?? []).map((product) => ({
        ...product,
        sales_count: salesByProductId.get(Number(product.id)) ?? 0,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.authorized) return authorization.response;

  let product: ProductInput | null = null;
  let productFields: ProductFields | null = null;
  let imageFiles: File[] = [];
  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return errorResponse("بيانات الطلب غير صالحة.", 400);
    }

    const parsedForm = parseProductFormData(formData);
    if (!parsedForm) {
      return errorResponse("تحقق من بيانات المنتج والصور وأعد المحاولة.", 400);
    }
    productFields = parsedForm.fields;
    imageFiles = parsedForm.files;
    if (imageFiles.length === 0 && parsedForm.imageUrl) {
      product = parseProduct({
        ...productFields,
        image_url: parsedForm.imageUrl,
      });
    }
  } else {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse("بيانات الطلب غير صالحة.", 400);
    }
    product = parseProduct(body);
  }

  if (!product && (imageFiles.length === 0 || !productFields)) {
    return errorResponse("تحقق من بيانات المنتج وأعد المحاولة.", 400);
  }

  const adminClient = createAdminClient(
    authorization.supabaseUrl,
    authorization.serviceRoleKey,
  );
  const uploadedPaths: string[] = [];

  if (imageFiles.length > 0 && productFields) {
    const imageUrls: string[] = [];
    const imageStorage = adminClient.storage.from(imageBucket);

    for (const file of imageFiles) {
      const path = `products/${crypto.randomUUID()}.${imageExtensions[file.type]}`;
      const { error: uploadError } = await imageStorage.upload(path, file, {
        cacheControl: "31536000",
        contentType: file.type,
        upsert: false,
      });

      if (uploadError) {
        if (uploadedPaths.length > 0) {
          const { error: cleanupError } = await imageStorage.remove(uploadedPaths);
          if (cleanupError) {
            console.error("Admin API could not clean up uploaded product images:", cleanupError.message);
          }
        }
        console.error("Admin API could not upload a product image:", uploadError.message);
        return errorResponse("تعذر رفع صور المنتج.", 500);
      }

      uploadedPaths.push(path);
      imageUrls.push(imageStorage.getPublicUrl(path).data.publicUrl);
    }

    product = {
      ...productFields,
      image_url: imageUrls[0],
      images: imageUrls,
    };
  }

  if (!product) {
    return errorResponse("تحقق من بيانات المنتج وأعد المحاولة.", 400);
  }

  const { data: createdProduct, error } = await adminClient
    .from("products")
    .insert([product])
    .select(adminProductSelection)
    .single();

  if (error || !createdProduct) {
    if (uploadedPaths.length > 0) {
      const { error: cleanupError } = await adminClient.storage
        .from(imageBucket)
        .remove(uploadedPaths);
      if (cleanupError) {
        console.error("Admin API could not clean up uploaded product images:", cleanupError.message);
      }
    }
    console.error("Admin API could not insert a product:", error?.message ?? "No product returned.");
    if (error?.code === "23505") {
      return errorResponse("رمز SKU مستخدم لمنتج آخر.", 409);
    }
    return errorResponse("تعذر إضافة المنتج. تحقق من قاعدة البيانات.", 500);
  }

  return Response.json(
    {
      message: "تم إضافة المنتج بنجاح.",
      product: { ...createdProduct, sales_count: 0 },
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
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

  if (
    !isRecord(body) ||
    typeof body.productId !== "number" ||
    !Number.isSafeInteger(body.productId) ||
    body.productId <= 0
  ) {
    return errorResponse("تحقق من بيانات المنتج وأعد المحاولة.", 400);
  }

  const adminClient = createAdminClient(
    authorization.supabaseUrl,
    authorization.serviceRoleKey,
  );

  if (body.action === "update") {
    const fields = parseProductFields({
      ...body,
      is_bestseller: false,
    });
    if (
      !fields ||
      (body.is_bestseller !== undefined &&
        typeof body.is_bestseller !== "boolean")
    ) {
      return errorResponse("تحقق من بيانات المنتج وأعد المحاولة.", 400);
    }

    const { data: existingProduct, error: lookupError } = await adminClient
      .from("products")
      .select("id, is_bestseller")
      .eq("id", body.productId)
      .maybeSingle();

    if (lookupError) {
      console.error("Admin API could not look up a product:", lookupError.message);
      return errorResponse("تعذر تحديث المنتج.", 500);
    }
    if (!existingProduct) {
      return errorResponse("المنتج غير موجود.", 404);
    }

    const isBestseller =
      fields.category === "Parfums" &&
      (typeof body.is_bestseller === "boolean"
        ? body.is_bestseller
        : existingProduct.is_bestseller === true);
    const { data: updatedProduct, error: updateError } = await adminClient
      .from("products")
      .update({ ...fields, is_bestseller: isBestseller })
      .eq("id", body.productId)
      .select(adminProductSelection)
      .single();

    if (updateError || !updatedProduct) {
      if (updateError?.code === "23505") {
        return errorResponse("رمز SKU مستخدم لمنتج آخر.", 409);
      }
      console.error(
        "Admin API could not update a product:",
        updateError?.message ?? "No product returned.",
      );
      return errorResponse("تعذر تحديث المنتج.", 500);
    }

    return Response.json(
      { message: "تم تحديث بيانات المنتج بنجاح.", product: updatedProduct },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (typeof body.is_bestseller !== "boolean") {
    return errorResponse("تحقق من بيانات المنتج وأعد المحاولة.", 400);
  }

  const { data: product, error: productError } = await adminClient
    .from("products")
    .select("id, category")
    .eq("id", body.productId)
    .maybeSingle();

  if (productError) {
    console.error("Admin API could not look up a product:", productError.message);
    return errorResponse("تعذر تحديث المنتج.", 500);
  }
  if (!product) {
    return errorResponse("المنتج غير موجود.", 404);
  }
  if (body.is_bestseller && product.category !== "Parfums") {
    return errorResponse("يمكن اختيار منتجات قسم Parfums فقط لهذا العرض.", 400);
  }

  const { error } = await adminClient
    .from("products")
    .update({ is_bestseller: body.is_bestseller })
    .eq("id", body.productId);

  if (error) {
    console.error("Admin API could not update a product:", error.message);
    return errorResponse("تعذر تحديث المنتج.", 500);
  }

  return Response.json(
    { message: "تم تحديث أهلية المنتج للعرض." },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.authorized) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("بيانات الطلب غير صالحة.", 400);
  }

  if (
    !isRecord(body) ||
    typeof body.productId !== "number" ||
    !Number.isSafeInteger(body.productId) ||
    body.productId <= 0
  ) {
    return errorResponse("تحقق من بيانات المنتج وأعد المحاولة.", 400);
  }

  const adminClient = createAdminClient(
    authorization.supabaseUrl,
    authorization.serviceRoleKey,
  );
  const { data: deletedProduct, error } = await adminClient
    .from("products")
    .delete()
    .eq("id", body.productId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23503") {
      return errorResponse(
        "لا يمكن حذف هذا المنتج لأنه مرتبط بطلبات سابقة.",
        409,
      );
    }
    console.error("Admin API could not delete a product:", error.message);
    return errorResponse("تعذر حذف المنتج.", 500);
  }
  if (!deletedProduct) {
    return errorResponse("المنتج غير موجود.", 404);
  }

  return Response.json(
    { message: "تم حذف المنتج بنجاح." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
