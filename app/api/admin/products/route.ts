import { createClient } from "@supabase/supabase-js";
import { authorizeAdmin, errorResponse } from "@/lib/admin-server";
import { isProductCategory } from "@/lib/product-categories";
import { parseProductFormats, type ProductFormat } from "@/lib/product-formats";
import { parseProductRoutines, type ProductRoutine } from "@/lib/product-routines";

export const maxDuration = 60;

type ProductFields = {
  brand: string;
  name: string;
  sku: string | null;
  stock: number | null;
  status: ProductStatus;
  price: number;
  old_price: number | null;
  rating: number;
  short_description: string;
  description: string;
  category: string;
  is_bestseller: boolean;
};

type ProductInput = ProductFields & {
  formats: ProductFormat[];
  ingredients: string;
  precautions_usage: string;
  usage_tips: string;
  image_url: string;
  images: string[];
  video_url: string | null;
  routine_steps: number[];
  routines: ProductRoutine[];
};

type ProductExtras = Pick<ProductInput, "formats" | "ingredients" | "precautions_usage" | "usage_tips" | "routine_steps" | "routines">;

type ProductStatus = "active" | "low_stock" | "out_of_stock" | "draft";

const adminProductSelection =
  "*";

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

function parseProductExtras(input: Record<string, unknown>): ProductExtras | null {
  const formats = parseProductFormats(input.formats ?? []);
  const ingredients = input.ingredients ?? "";
  const precautionsUsage = input.precautions_usage ?? "";
  const usageTips = input.usage_tips ?? "";
  const routineSteps = input.routine_steps ?? [];
  const routines = parseProductRoutines(input.routines ?? []);
  const validRoutineSteps = Array.isArray(routineSteps) &&
    routineSteps.length <= 3 &&
    routineSteps.every((id) => typeof id === "number" && Number.isSafeInteger(id) && id > 0) &&
    new Set(routineSteps).size === routineSteps.length;
  if (
    !formats ||
    !routines ||
    !validRoutineSteps ||
    typeof ingredients !== "string" || ingredients.length > 20000 ||
    typeof precautionsUsage !== "string" || precautionsUsage.length > 10000 ||
    typeof usageTips !== "string" || usageTips.length > 10000
  ) return null;
  return {
    formats,
    ingredients: ingredients.trim(),
    precautions_usage: precautionsUsage.trim(),
    usage_tips: usageTips.trim(),
    routine_steps: routineSteps as number[],
    routines,
  };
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
    short_description,
    description,
    category,
    is_bestseller,
  } = input;

  const parsedShortDescription =
    short_description === undefined || short_description === null
      ? ""
      : typeof short_description === "string" && short_description.length <= 2000
        ? short_description.trim()
        : undefined;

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
    parsedShortDescription === undefined ||
    typeof description !== "string" ||
    description.length > 10000 ||
    !isProductCategory(category) ||
    (is_bestseller !== undefined && typeof is_bestseller !== "boolean")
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
    short_description: parsedShortDescription,
    description,
    category,
    is_bestseller: is_bestseller === true,
  };
}

function parseImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 2048) {
    return null;
  }

  if (value.trim().startsWith("/") && !value.trim().startsWith("//")) {
    return value.trim();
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

function parseOptionalVideoUrl(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const parsed = parseImageUrl(value);
  if (!parsed || parsed.length > 2048) return undefined;
  try {
    const url = new URL(parsed);
    const host = url.hostname.toLowerCase();
    const youtubeHost = [
      "youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be",
    ].includes(host);
    const youtubeId = host.includes("youtu.be")
      ? url.pathname.split("/").filter(Boolean)[0]
      : url.searchParams.get("v") ?? url.pathname.split("/").filter(Boolean).at(-1);
    const directVideo = /\.(mp4|webm)$/i.test(url.pathname);
    return directVideo || (youtubeHost && youtubeId && /^[\w-]{11}$/.test(youtubeId))
      ? parsed
      : undefined;
  } catch {
    return undefined;
  }
}

function parseProduct(input: unknown): ProductInput | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return null;
  }

  const product = input as Record<string, unknown>;
  const fields = parseProductFields(product);
  const extras = parseProductExtras(product);
  const videoUrl = parseOptionalVideoUrl(product.video_url);
  if (!fields || !extras || videoUrl === undefined) {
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
    ...extras,
    image_url: images[0],
    images,
    video_url: videoUrl,
  };
}

function parseProductFormData(formData: FormData): {
  fields: ProductFields;
  extras: ProductExtras;
  imageUrl: string | null;
  files: File[];
  videoUrl: string | null;
  formatImageFiles: { formatId: string; file: File }[];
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
    short_description: formData.get("short_description") ?? "",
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

  let formatsPayload: unknown = [];
  const rawFormats = formData.get("formats");
  if (rawFormats !== null) {
    if (typeof rawFormats !== "string") return null;
    try {
      formatsPayload = JSON.parse(rawFormats);
    } catch {
      return null;
    }
  }
  let routineStepsPayload: unknown = [];
  const rawRoutineSteps = formData.get("routine_steps");
  if (rawRoutineSteps !== null) {
    if (typeof rawRoutineSteps !== "string") return null;
    try { routineStepsPayload = JSON.parse(rawRoutineSteps); } catch { return null; }
  }
  let routinesPayload: unknown = [];
  const rawRoutines = formData.get("routines");
  if (rawRoutines !== null) {
    if (typeof rawRoutines !== "string") return null;
    try { routinesPayload = JSON.parse(rawRoutines); } catch { return null; }
  }
  const extras = parseProductExtras({
    formats: formatsPayload,
    routine_steps: routineStepsPayload,
    routines: routinesPayload,
    ingredients: formData.get("ingredients") ?? "",
    precautions_usage: formData.get("precautions_usage") ?? "",
    usage_tips: formData.get("usage_tips") ?? "",
  });
  if (!extras) return null;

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

  const formatImageFiles: { formatId: string; file: File }[] = [];
  for (const format of extras.formats) {
    const entry = formData.get(`format_image_${format.id}`);
    if (entry === null) continue;
    if (
      typeof entry === "string" ||
      !imageExtensions[entry.type] ||
      entry.size <= 0 ||
      entry.size > maxImageSizeBytes
    ) return null;
    totalImageSize += entry.size;
    if (totalImageSize > maxTotalImageSizeBytes) return null;
    formatImageFiles.push({ formatId: format.id, file: entry });
  }

  const imageUrl = parseImageUrl(formData.get("image_url"));
  const videoUrl = parseOptionalVideoUrl(formData.get("video_url"));
  if (videoUrl === undefined) return null;
  if (files.length === 0 && !imageUrl) return null;

  return { fields, extras, imageUrl, files, videoUrl, formatImageFiles };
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

function parseCsvRows(csv: string): Record<string, string>[] {
  const text = csv.replace(/^\uFEFF/, "");
  const delimiter = (text.split(/\r?\n/, 1)[0].match(/;/g)?.length ?? 0) >
    (text.split(/\r?\n/, 1)[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];
    if (character === '"' && quoted && next === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === delimiter && !quoted) {
      row.push(value);
      value = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && next === "\n") index += 1;
      row.push(value);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      value = "";
    } else {
      value += character;
    }
  }
  row.push(value);
  if (row.some((cell) => cell.trim())) rows.push(row);
  if (rows.length < 2) return [];
  const headers = rows[0].map((header) =>
    header.trim().toLowerCase().replace(/[\s-]+/g, "_"),
  );
  return rows.slice(1).map((cells) => Object.fromEntries(
    headers.map((header, index) => [header, cells[index]?.trim() ?? ""]),
  ));
}

function csvRowToProduct(row: Record<string, string>): ProductInput | null {
  const images = row.images
    ? row.images.split("|").map((image) => image.trim()).filter(Boolean)
    : undefined;
  const routineSteps = row.routine_steps
    ? row.routine_steps.split("|").map((id) => Number(id.trim())).filter(Number.isSafeInteger)
    : [];
  let routines: unknown = [];
  if (row.routines) {
    try { routines = JSON.parse(row.routines); } catch { return null; }
  }
  let formats: unknown = [];
  if (row.formats) {
    try { formats = JSON.parse(row.formats); } catch { return null; }
  }
  const rawStock = row.stock?.trim();
  const rawOldPrice = row.old_price?.trim();
  const rawRating = row.rating?.trim();
  const rawPrice = row.price?.trim().replace(",", ".");
  return parseProduct({
    brand: row.brand?.trim() || row.marque?.trim() || "Beautys",
    name: row.name?.trim() || row.product?.trim() || row.product_name?.trim() || row.title?.trim(),
    sku: row.sku?.trim() || null,
    stock: !rawStock ? null : Number(rawStock),
    status: row.status?.trim() || "active",
    price: Number(rawPrice),
    old_price: !rawOldPrice ? null : Number(rawOldPrice),
    rating: !rawRating ? 5 : Number(rawRating),
    short_description: row.short_description?.trim() || "",
    description: row.description || "",
    category: row.category?.trim() || row.categorie?.trim() || "Soin",
    is_bestseller: row.is_bestseller?.toLowerCase() === "true",
    image_url: (images?.[0] ?? row.image_url) || "/product-placeholder.svg",
    ...(images ? { images } : {}),
    video_url: row.video_url || null,
    formats,
    ingredients: row.ingredients || "",
    precautions_usage: row.precautions_usage || "",
    usage_tips: row.usage_tips || "",
    routine_steps: routineSteps,
    routines,
  });
}

async function uploadFormatImages(
  adminClient: ReturnType<typeof createAdminClient>,
  files: { formatId: string; file: File }[],
): Promise<{ urls: Map<string, string>; paths: string[] } | null> {
  const storage = adminClient.storage.from(imageBucket);
  const urls = new Map<string, string>();
  const paths: string[] = [];
  for (const { formatId, file } of files) {
    const path = `products/${crypto.randomUUID()}.${imageExtensions[file.type]}`;
    const { error } = await storage.upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false,
    });
    if (error) {
      if (paths.length) await storage.remove(paths);
      console.error("Admin API could not upload a product format image:", error.message);
      return null;
    }
    paths.push(path);
    urls.set(formatId, storage.getPublicUrl(path).data.publicUrl);
  }
  return { urls, paths };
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
  let productExtras: ProductExtras | null = null;
  let productVideoUrl: string | null = null;
  let imageFiles: File[] = [];
  let formatImageFiles: { formatId: string; file: File }[] = [];
  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return errorResponse("بيانات الطلب غير صالحة.", 400);
    }

    if (formData.get("action") === "import_csv") {
      const file = formData.get("file");
      if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) {
        return errorResponse("CSV file is required and must be smaller than 5 MB.", 400);
      }
      const rows = parseCsvRows(await file.text());
      if (rows.length === 0) return errorResponse("The CSV file has no data rows.", 400);
      let importedCount = 0;
      const importedPreview: Record<string, unknown>[] = [];
      const errors: string[] = [];
      const seenSkus = new Set<string>();
      const importClient = createAdminClient(authorization.supabaseUrl, authorization.serviceRoleKey);
      const validRows: { rowNumber: number; product: ProductInput }[] = [];
      for (const [index, row] of rows.entries()) {
        const rowNumber = index + 2;
        const parsedProduct = csvRowToProduct(row);
        if (!parsedProduct) {
          errors.push(`Row ${rowNumber}: invalid or missing product data.`);
          continue;
        }
        if (parsedProduct.sku && seenSkus.has(parsedProduct.sku)) {
          errors.push(`Row ${rowNumber}: duplicate SKU in this file (${parsedProduct.sku}).`);
          continue;
        }
        if (parsedProduct.sku) seenSkus.add(parsedProduct.sku);
        validRows.push({ rowNumber, product: parsedProduct });
      }
      for (let start = 0; start < validRows.length; start += 500) {
        const batch = validRows.slice(start, start + 500);
        const needPreview = importedPreview.length < 100;
        const { data, error } = await importClient
          .from("products")
          .insert(batch.map(({ product }) => product))
          .select(needPreview ? adminProductSelection : "id");
        if (!error && data) {
          importedCount += data.length;
          if (needPreview) {
            importedPreview.push(
              ...data
                .slice(0, 100 - importedPreview.length)
                .map((product) => ({ ...product, sales_count: 0 })),
            );
          }
          continue;
        }
        for (const { rowNumber, product } of batch) {
          const result = await importClient
            .from("products")
            .insert([product])
            .select(importedPreview.length < 100 ? adminProductSelection : "id")
            .single();
          if (result.error || !result.data) {
            if (result.error?.code === "23505") {
              errors.push(`Row ${rowNumber}: SKU already exists (${product.sku ?? ""}).`);
            } else {
              console.error("Admin API could not import product:", result.error?.message ?? "No product returned.");
              errors.push(`Row ${rowNumber}: could not save product.`);
            }
          } else {
            importedCount += 1;
            if (importedPreview.length < 100) {
              importedPreview.push({ ...result.data, sales_count: 0 });
            }
          }
        }
      }
      return Response.json({
        message: `${importedCount} product(s) imported${errors.length ? `, ${errors.length} row(s) skipped.` : "."}`,
        imported: importedCount,
        errors,
        products: importedPreview,
      }, { status: errors.length && importedCount === 0 ? 400 : 200, headers: { "Cache-Control": "no-store" } });
    }

    const parsedForm = parseProductFormData(formData);
    if (!parsedForm) {
      return errorResponse("تحقق من بيانات المنتج والصور وأعد المحاولة.", 400);
    }
    productFields = parsedForm.fields;
    productExtras = parsedForm.extras;
    productVideoUrl = parsedForm.videoUrl;
    imageFiles = parsedForm.files;
    formatImageFiles = parsedForm.formatImageFiles;
    if (imageFiles.length === 0 && parsedForm.imageUrl) {
      product = parseProduct({
        ...productFields,
        ...productExtras,
        image_url: parsedForm.imageUrl,
        video_url: parsedForm.videoUrl,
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
      ...(productExtras ?? { formats: [], ingredients: "", precautions_usage: "", usage_tips: "", routine_steps: [], routines: [] }),
      image_url: imageUrls[0],
      images: imageUrls,
      video_url: productVideoUrl,
    };
  }

  let formatImagePaths: string[] = [];
  if (formatImageFiles.length > 0 && productExtras) {
    const uploaded = await uploadFormatImages(adminClient, formatImageFiles);
    if (!uploaded) {
      if (uploadedPaths.length) await adminClient.storage.from(imageBucket).remove(uploadedPaths);
      return errorResponse("تعذر رفع صورة إحدى الصيغ.", 500);
    }
    formatImagePaths = uploaded.paths;
    productExtras = {
      ...productExtras,
      formats: productExtras.formats.map((format) => ({
        ...format,
        ...(uploaded.urls.has(format.id) ? { imageUrl: uploaded.urls.get(format.id) } : {}),
      })),
    };
    if (product) product = { ...product, ...productExtras };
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
    if (uploadedPaths.length > 0 || formatImagePaths.length > 0) {
      const { error: cleanupError } = await adminClient.storage
        .from(imageBucket)
        .remove([...uploadedPaths, ...formatImagePaths]);
      if (cleanupError) {
        console.error("Admin API could not clean up uploaded product images:", cleanupError.message);
      }
    }
    console.error("Admin API could not insert a product:", error?.message ?? "No product returned.");
    if (error?.code === "23505") {
      return errorResponse("رمز SKU مستخدم لمنتج آخر.", 409);
    }
    if (error?.code === "42703") {
      return errorResponse("Exécutez d'abord la migration SQL des formats et informations produit dans Supabase.", 503);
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
  const updateImageFiles: File[] = [];
  const updateFormatImageFiles: { formatId: string; file: File }[] = [];
  let imageUpdate: { retained: string[]; added: string[] } | null = null;
  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return errorResponse("بيانات الطلب غير صالحة.", 400);
    }
    const text = (key: string) => {
      const value = formData.get(key);
      return typeof value === "string" ? value : null;
    };
    const jsonField = (key: string): unknown => {
      const value = text(key);
      if (value === null) return undefined;
      try { return JSON.parse(value); } catch { return undefined; }
    };
    const retainedValue = jsonField("retained_images");
    const addedValue = jsonField("image_urls");
    const parseImageList = (value: unknown): string[] | null => {
      if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) return null;
      const urls = value.map(parseImageUrl);
      return urls.some((url) => url === null) ? null : urls as string[];
    };
    const retained = parseImageList(retainedValue);
    const added = parseImageList(addedValue);
    if (!retained || !added) return errorResponse("تحقق من روابط الصور.", 400);
    imageUpdate = { retained, added };
    const files = formData.getAll("new_images");
    let totalSize = 0;
    for (const file of files) {
      if (typeof file === "string" || !imageExtensions[file.type] || file.size <= 0 || file.size > maxImageSizeBytes) {
        return errorResponse("تحقق من ملفات الصور.", 400);
      }
      totalSize += file.size;
      if (totalSize > maxTotalImageSizeBytes) return errorResponse("حجم الصور يتجاوز الحد المسموح.", 400);
      updateImageFiles.push(file);
    }
    for (const [key, entry] of formData.entries()) {
      if (!key.startsWith("format_image_")) continue;
      const formatId = key.slice("format_image_".length);
      if (
        !formatId ||
        typeof entry === "string" ||
        !imageExtensions[entry.type] ||
        entry.size <= 0 ||
        entry.size > maxImageSizeBytes
      ) return errorResponse("تحقق من صورة الصيغة.", 400);
      totalSize += entry.size;
      if (totalSize > maxTotalImageSizeBytes) return errorResponse("حجم الصور يتجاوز الحد المسموح.", 400);
      updateFormatImageFiles.push({ formatId, file: entry });
    }
    body = {
      action: text("action"),
      productId: Number(text("productId")),
      brand: text("brand"), name: text("name"), sku: text("sku"),
      stock: text("stock") === "" ? null : Number(text("stock")),
      status: text("status"), price: Number(text("price")),
      old_price: text("old_price") === "" ? null : Number(text("old_price")),
      rating: Number(text("rating")),
      short_description: text("short_description") ?? "",
      description: text("description"),
      category: text("category"), is_bestseller: text("is_bestseller") === "true",
      formats: jsonField("formats"), ingredients: text("ingredients"),
      precautions_usage: text("precautions_usage"), usage_tips: text("usage_tips"),
      routine_steps: jsonField("routine_steps"),
      routines: jsonField("routines"),
      video_url: text("video_url"),
    };
  } else {
    try {
      body = await request.json();
    } catch {
      return errorResponse("بيانات الطلب غير صالحة.", 400);
    }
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
    if (imageUpdate && imageUpdate.retained.length + imageUpdate.added.length + updateImageFiles.length > maxProductImages) {
      return errorResponse("يمكن إضافة 8 صور كحد أقصى.", 400);
    }
    const fields = parseProductFields({
      ...body,
      is_bestseller: false,
    });
    const videoUrl = Object.prototype.hasOwnProperty.call(body, "video_url")
      ? parseOptionalVideoUrl(body.video_url)
      : null;
    const hasProductExtras = [
      "formats",
      "ingredients",
      "precautions_usage",
      "usage_tips",
      "routine_steps",
      "routines",
    ].some((key) => Object.prototype.hasOwnProperty.call(body, key));
    let extras = hasProductExtras ? parseProductExtras(body) : null;
    if (
      !fields ||
      videoUrl === undefined ||
      (hasProductExtras && !extras) ||
      (body.is_bestseller !== undefined &&
        typeof body.is_bestseller !== "boolean")
    ) {
      return errorResponse("تحقق من بيانات المنتج وأعد المحاولة.", 400);
    }

    const { data: existingProduct, error: lookupError } = await adminClient
      .from("products")
      .select("id, is_bestseller, formats, ingredients, precautions_usage, usage_tips, routine_steps, routines, images, image_url")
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
      typeof body.is_bestseller === "boolean"
        ? body.is_bestseller
        : existingProduct.is_bestseller === true;
    const existingExtras = parseProductExtras(existingProduct);
    if (!extras && !existingExtras) {
      return errorResponse("Données détaillées du produit invalides.", 500);
    }
    const uploadedPaths: string[] = [];
    let formatImagePaths: string[] = [];
    let finalImages: string[] | undefined;
    if (imageUpdate) {
      const storage = adminClient.storage.from(imageBucket);
      const uploadedUrls: string[] = [];
      for (const file of updateImageFiles) {
        const path = `products/${crypto.randomUUID()}.${imageExtensions[file.type]}`;
        const { error: uploadError } = await storage.upload(path, file, {
          cacheControl: "31536000", contentType: file.type, upsert: false,
        });
        if (uploadError) {
          if (uploadedPaths.length) await storage.remove(uploadedPaths);
          console.error("Admin API could not upload an edited product image:", uploadError.message);
          return errorResponse("تعذر رفع صور المنتج.", 500);
        }
        uploadedPaths.push(path);
        uploadedUrls.push(storage.getPublicUrl(path).data.publicUrl);
      }
      finalImages = [...imageUpdate.retained, ...imageUpdate.added, ...uploadedUrls];
      if (finalImages.length === 0) return errorResponse("يجب أن يحتوي المنتج على صورة واحدة على الأقل.", 400);
    }

    if (updateFormatImageFiles.length > 0) {
      if (!extras || updateFormatImageFiles.some(({ formatId }) => !extras?.formats.some((format) => format.id === formatId))) {
        return errorResponse("اربط كل صورة بصيغة موجودة.", 400);
      }
      const uploaded = await uploadFormatImages(adminClient, updateFormatImageFiles);
      if (!uploaded) {
        if (uploadedPaths.length) await adminClient.storage.from(imageBucket).remove(uploadedPaths);
        return errorResponse("تعذر رفع صورة إحدى الصيغ.", 500);
      }
      formatImagePaths = uploaded.paths;
      extras = {
        ...extras,
        formats: extras.formats.map((format) => ({
          ...format,
          ...(uploaded.urls.has(format.id) ? { imageUrl: uploaded.urls.get(format.id) } : {}),
        })),
      };
    }

    const { data: updatedProduct, error: updateError } = await adminClient
      .from("products")
      .update({
        ...fields,
        ...(extras ?? existingExtras),
        is_bestseller: isBestseller,
        ...(Object.prototype.hasOwnProperty.call(body, "video_url") ? { video_url: videoUrl } : {}),
        ...(finalImages ? { images: finalImages, image_url: finalImages[0] } : {}),
      })
      .eq("id", body.productId)
      .select(adminProductSelection)
      .single();

    if (updateError || !updatedProduct) {
      if (uploadedPaths.length || formatImagePaths.length) {
        await adminClient.storage.from(imageBucket).remove([...uploadedPaths, ...formatImagePaths]);
      }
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
    .select("id")
    .eq("id", body.productId)
    .maybeSingle();

  if (productError) {
    console.error("Admin API could not look up a product:", productError.message);
    return errorResponse("تعذر تحديث المنتج.", 500);
  }
  if (!product) {
    return errorResponse("المنتج غير موجود.", 404);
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
