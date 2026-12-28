"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import AdminPageShell from "@/components/AdminPageShell";
import ProductFormatsEditor from "@/components/admin/ProductFormatsEditor";
import ProductRoutineEditor from "@/components/admin/ProductRoutineEditor";
import type { ProductFormat } from "@/lib/product-formats";
import type { ProductRoutine } from "@/lib/product-routines";
import {
  PRODUCT_CATEGORY_GROUPS,
} from "@/lib/product-categories";

type AdminApiResponse = {
  email?: string;
  products?: AdminProduct[];
  product?: AdminProduct;
  error?: string;
  message?: string;
  imported?: number;
  errors?: string[];
};

type AdminProduct = {
  id: number;
  brand: string;
  name: string;
  sku: string | null;
  stock: number | null;
  status: ProductStatus;
  sales_count: number;
  created_at?: string | null;
  price: number;
  old_price: number | null;
  rating: number;
  image_url: string;
  images: string[] | null;
  video_url: string | null;
  routine_steps: number[] | null;
  routines?: ProductRoutine[] | null;
  short_description?: string | null;
  description: string | null;
  category: string | null;
  is_bestseller: boolean;
  formats: ProductFormat[] | null;
  ingredients: string | null;
  precautions_usage: string | null;
  usage_tips: string | null;
};

type ProductStatus = "active" | "low_stock" | "out_of_stock" | "draft";
type ProductStatusTab = "all" | ProductStatus | "untracked";
type SortOrder = "newest" | "price_high" | "price_low" | "sales";

type ProductEditForm = {
  brand: string;
  name: string;
  sku: string;
  stock: string;
  status: ProductStatus;
  price: string;
  old_price: string;
  short_description: string;
  description: string;
  category: string;
  formats: ProductFormat[];
  ingredients: string;
  precautions_usage: string;
  usage_tips: string;
  images: string[];
  image_urls: string;
  video_url: string;
  routine_steps: number[];
  routines: ProductRoutine[];
};

type AdminTab = "bestsellers" | "products" | "add";

const initialFormData = {
  brand: "",
  name: "",
  sku: "",
  stock: "25",
  price: "",
  old_price: "",
  rating: "5",
  image_url: "",
  video_url: "",
  routine_steps: [] as number[],
  routines: [] as ProductRoutine[],
  short_description: "",
  description: "",
  category: "Parfums",
  is_bestseller: false,
};

function getProductTitle(product: AdminProduct): string {
  return product.name.trim() || "Produit Beautys";
}

function getFirstImage(product: AdminProduct): string | null {
  return product.images?.[0] || product.image_url || null;
}

function deriveProductStatus(product: AdminProduct): ProductStatusTab {
  const rawStatus = product.status;
  if (rawStatus === "draft") return "draft";
  if (rawStatus === "out_of_stock" || product.stock === 0) {
    return "out_of_stock";
  }
  if (
    rawStatus === "low_stock" ||
    (product.stock !== null && product.stock <= 15)
  ) {
    return "low_stock";
  }
  return product.stock === null ? "untracked" : "active";
}

function getSkuLabel(product: AdminProduct): string {
  if (product.sku?.trim()) return product.sku.trim();
  const categoryPrefix =
    (product.category || "BT").replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase() ||
    "BT";
  return `SKU ${categoryPrefix}-${String(product.id).padStart(4, "0")}`;
}

function getFrenchProductError(message?: string): string {
  const normalized = message?.toLowerCase() ?? "";
  if (normalized.includes("migration sql")) {
    return "La base Supabase doit être mise à jour avant l'ajout : exécutez la migration SQL des formats et informations produit.";
  }
  if (normalized.includes("sku") || normalized.includes("رمز")) {
    return "Cette référence SKU est déjà utilisée ou invalide.";
  }
  if (normalized.includes("image") || normalized.includes("صورة")) {
    return "Vérifiez les images sélectionnées et réessayez.";
  }
  if (normalized.includes("beauty5")) {
    return "BEAUTY5 s’applique une seule fois à un produit éligible.";
  }
  return "Impossible d’ajouter le produit. Vérifiez les informations puis réessayez.";
}

export default function AdminPage() {
  const [adminEmail, setAdminEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [updatingProductId, setUpdatingProductId] = useState<number | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<number | null>(null);
  const [isUpdatingProduct, setIsUpdatingProduct] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [statusTab, setStatusTab] = useState<ProductStatusTab>("all");
  const [globalSearch, setGlobalSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [editFormData, setEditFormData] = useState<ProductEditForm | null>(null);
  const [editSelectedImages, setEditSelectedImages] = useState<File[]>([]);
  const [editFormatImageFiles, setEditFormatImageFiles] = useState<Record<string, File>>({});
  const editImagesInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [formData, setFormData] = useState(initialFormData);
  const [formats, setFormats] = useState<ProductFormat[]>([]);
  const [formatImageFiles, setFormatImageFiles] = useState<Record<string, File>>({});
  const [ingredients, setIngredients] = useState("");
  const [precautionsUsage, setPrecautionsUsage] = useState("");
  const [usageTips, setUsageTips] = useState("");
  const [message, setMessage] = useState("");
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const imagePreviewsRef = useRef<string[]>([]);
  const productImagesInputRef = useRef<HTMLInputElement>(null);
  const importCsvInputRef = useRef<HTMLInputElement>(null);
  const pageSize = 10;

  useEffect(
    () => () => {
      imagePreviewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  useEffect(() => {
    let active = true;

    const checkAdminAccess = async () => {
      setLoading(true);
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session) {
          router.replace("/admin/login");
          return;
        }

        const response = await fetch("/api/admin/products", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        });
        const result = await response.json() as AdminApiResponse;

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (response.status === 403) {
          router.replace("/");
          return;
        }
        if (!response.ok) {
          if (active) setMessage(result.error ?? "تعذر التحقق من صلاحيات المدير.");
          return;
        }
        if (!result.email || !Array.isArray(result.products)) {
          if (active) setMessage("استجابة غير صالحة من خادم الإدارة.");
          return;
        }

        if (active) {
          setAdminEmail(result.email);
          setProducts(result.products);
          setIsAuthorized(true);
        }
      } catch {
        if (active) setMessage("تعذر الاتصال بخادم الإدارة.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void checkAdminAccess();
    return () => {
      active = false;
    };
  }, [router, refreshKey]);

  const clearSelectedImages = () => {
    imagePreviewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    imagePreviewsRef.current = [];
    setSelectedImages([]);
    setImagePreviews([]);
  };

  const handleImageSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    imagePreviewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    const previews = files.map((file) => URL.createObjectURL(file));
    imagePreviewsRef.current = previews;
    setSelectedImages(files);
    setImagePreviews(previews);
    event.currentTarget.value = "";
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    const stock = Number(formData.stock);
    if (!Number.isSafeInteger(stock) || stock < 0) {
      setMessage("Saisissez une quantité en stock valide, égale ou supérieure à zéro.");
      return;
    }

    const totalImageSize = selectedImages.reduce(
      (total, image) => total + image.size,
      Object.values(formatImageFiles).reduce((total, image) => total + image.size, 0),
    );
    if (
      selectedImages.length > 8 ||
      selectedImages.some((image) => image.size > 3 * 1024 * 1024) ||
      Object.values(formatImageFiles).some((image) => image.size > 3 * 1024 * 1024) ||
      totalImageSize > 4 * 1024 * 1024
    ) {
      setMessage("Sélectionnez jusqu’à 8 images, de 3 Mo maximum chacune et 4 Mo au total.");
      return;
    }
    if (selectedImages.length === 0 && !formData.image_url.trim()) {
      setMessage("Ajoutez une URL ou sélectionnez au moins une image.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/admin/login");
        return;
      }

      const requestBody = new FormData();
      requestBody.set("brand", formData.brand);
      requestBody.set("name", formData.name);
      requestBody.set("sku", formData.sku);
      requestBody.set("stock", String(stock));
      requestBody.set(
        "status",
        stock === 0 ? "out_of_stock" : stock <= 15 ? "low_stock" : "active",
      );
      requestBody.set("price", formData.price);
      requestBody.set("old_price", formData.old_price);
      requestBody.set("rating", formData.rating);
      requestBody.set("image_url", formData.image_url);
      requestBody.set("video_url", formData.video_url);
      requestBody.set("short_description", formData.short_description);
      requestBody.set("description", formData.description);
      requestBody.set("category", formData.category);
      requestBody.set("is_bestseller", String(formData.is_bestseller));
      requestBody.set("formats", JSON.stringify(formats));
      requestBody.set("routine_steps", JSON.stringify(formData.routine_steps));
      requestBody.set("routines", JSON.stringify(formData.routines));
      Object.entries(formatImageFiles).forEach(([formatId, image]) => requestBody.append(`format_image_${formatId}`, image));
      requestBody.set("ingredients", ingredients);
      requestBody.set("precautions_usage", precautionsUsage);
      requestBody.set("usage_tips", usageTips);
      selectedImages.forEach((image) => requestBody.append("images", image));

      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: requestBody,
      });
      const result = await response.json() as AdminApiResponse;

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/");
        return;
      }
      if (!response.ok) {
        setMessage(getFrenchProductError(result.error));
        return;
      }

      setMessage(result.message ?? "Le produit a été ajouté.");
      const addedProduct = result.product;
      if (addedProduct) {
        setProducts((currentProducts) => [...currentProducts, addedProduct]);
      }
      setFormData({ ...initialFormData });
      setFormats([]);
      setFormatImageFiles({});
      setIngredients("");
      setPrecautionsUsage("");
      setUsageTips("");
      clearSelectedImages();
      setActiveTab("products");
    } catch {
      setMessage("Impossible de joindre le serveur d’administration.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateBestsellerStatus = async (product: AdminProduct, isBestseller: boolean) => {
    setMessage("");
    setUpdatingProductId(product.id);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/admin/login");
        return;
      }

      const response = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ productId: product.id, is_bestseller: isBestseller }),
      });
      const result = await response.json() as AdminApiResponse;

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/");
        return;
      }
      if (!response.ok) {
        setMessage(result.error ?? "تعذر تحديث المنتج.");
        return;
      }

      setProducts((currentProducts) =>
        currentProducts.map((currentProduct) =>
          currentProduct.id === product.id
            ? { ...currentProduct, is_bestseller: isBestseller }
            : currentProduct,
        ),
      );
      setMessage(result.message ?? "تم تحديث أهلية المنتج للعرض.");
    } catch {
      setMessage("تعذر الاتصال بخادم الإدارة.");
    } finally {
      setUpdatingProductId(null);
    }
  };

  const handleUpdateProduct = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingProduct || !editFormData) return;

    setMessage("");
    const price = Number(editFormData.price);
    const stock = editFormData.stock.trim()
      ? Number(editFormData.stock)
      : null;
    const oldPrice = editFormData.old_price.trim()
      ? Number(editFormData.old_price)
      : null;
    const imageUrls = editFormData.image_urls
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean);
    const allImageUrls = [...editFormData.images, ...imageUrls];
    const validImageUrls = allImageUrls.every((value) => {
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    });
    const totalNewImageSize = editSelectedImages.reduce(
      (total, image) => total + image.size,
      Object.values(editFormatImageFiles).reduce((total, image) => total + image.size, 0),
    );
    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      (stock !== null && (!Number.isSafeInteger(stock) || stock < 0)) ||
      editFormData.sku.trim().length > 100 ||
      (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice <= 0)) ||
      !validImageUrls ||
      allImageUrls.length + editSelectedImages.length > 8 ||
      editSelectedImages.some((image) => image.size > 3 * 1024 * 1024) ||
      Object.values(editFormatImageFiles).some((image) => image.size > 3 * 1024 * 1024) ||
      totalNewImageSize > 4 * 1024 * 1024 ||
      allImageUrls.length + editSelectedImages.length === 0
    ) {
      setMessage("تحقق من رمز SKU والمخزون والسعر والسعر القديم.");
      return;
    }

    setIsUpdatingProduct(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/admin/login");
        return;
      }

      const requestBody = new FormData();
      requestBody.set("action", "update");
      requestBody.set("productId", String(editingProduct.id));
      requestBody.set("brand", editFormData.brand);
      requestBody.set("name", editFormData.name);
      requestBody.set("sku", editFormData.sku.trim());
      requestBody.set("stock", stock === null ? "" : String(stock));
      requestBody.set("status", editFormData.status);
      requestBody.set("price", String(price));
      requestBody.set("old_price", oldPrice === null ? "" : String(oldPrice));
      requestBody.set("rating", String(editingProduct.rating));
      requestBody.set("short_description", editFormData.short_description);
      requestBody.set("description", editFormData.description);
      requestBody.set("category", editFormData.category);
      requestBody.set("is_bestseller", String(editingProduct.is_bestseller));
      requestBody.set("formats", JSON.stringify(editFormData.formats));
      requestBody.set("routine_steps", JSON.stringify(editFormData.routine_steps));
      requestBody.set("routines", JSON.stringify(editFormData.routines));
      Object.entries(editFormatImageFiles).forEach(([formatId, image]) => requestBody.append(`format_image_${formatId}`, image));
      requestBody.set("ingredients", editFormData.ingredients);
      requestBody.set("precautions_usage", editFormData.precautions_usage);
      requestBody.set("usage_tips", editFormData.usage_tips);
      requestBody.set("video_url", editFormData.video_url);
      requestBody.set("retained_images", JSON.stringify(editFormData.images));
      requestBody.set("image_urls", JSON.stringify(imageUrls));
      editSelectedImages.forEach((image) => requestBody.append("new_images", image));

      const response = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: requestBody,
      });
      const result = await response.json() as AdminApiResponse;

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/");
        return;
      }
      if (!response.ok) {
        setMessage(result.error ?? "تعذر تحديث المنتج.");
        return;
      }
      const updatedProduct = result.product;
      if (!updatedProduct) {
        setMessage("استجابة غير صالحة من خادم الإدارة.");
        return;
      }

      setProducts((currentProducts) =>
        currentProducts.map((product) =>
          product.id === editingProduct.id
            ? { ...updatedProduct, sales_count: editingProduct.sales_count }
            : product,
        ),
      );
      setEditingProduct(null);
      setEditFormData(null);
      setEditSelectedImages([]);
      setEditFormatImageFiles({});
      setMessage(result.message ?? "تم تحديث بيانات المنتج بنجاح.");
    } catch {
      setMessage("تعذر الاتصال بخادم الإدارة.");
    } finally {
      setIsUpdatingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: AdminProduct) => {
    if (!window.confirm(`هل تريد حذف المنتج «${product.name}»؟`)) return;

    setMessage("");
    setDeletingProductId(product.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/admin/login");
        return;
      }

      const response = await fetch("/api/admin/products", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ productId: product.id }),
      });
      const result = await response.json() as AdminApiResponse;

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/");
        return;
      }
      if (!response.ok) {
        setMessage(result.error ?? "تعذر حذف المنتج.");
        return;
      }

      setProducts((currentProducts) =>
        currentProducts.filter((currentProduct) => currentProduct.id !== product.id),
      );
      if (editingProduct?.id === product.id) {
        setEditingProduct(null);
        setEditFormData(null);
      }
      setMessage(result.message ?? "تم حذف المنتج بنجاح.");
    } catch {
      setMessage("تعذر الاتصال بخادم الإدارة.");
    } finally {
      setDeletingProductId(null);
    }
  };

  const categoriesList = useMemo(() => {
    const categories = new Set(
      products
        .map((product) => product.category?.trim())
        .filter((category): category is string => Boolean(category)),
    );
    return Array.from(categories).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const stats = useMemo(() => {
    const counts: Record<ProductStatusTab, number> = {
      all: products.length,
      active: 0,
      low_stock: 0,
      out_of_stock: 0,
      draft: 0,
      untracked: 0,
    };
    for (const product of products) {
      counts[deriveProductStatus(product)] += 1;
    }
    return {
      ...counts,
      activePct:
        products.length > 0
          ? Math.round((counts.active / products.length) * 100)
          : 0,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const terms = [globalSearch, productSearch]
      .map((term) => term.trim().toLowerCase())
      .filter(Boolean);

    const filtered = products.filter((product) => {
      const status = deriveProductStatus(product);
      if (statusTab !== "all" && status !== statusTab) return false;
      if (
        categoryFilter !== "all" &&
        product.category?.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }

      const searchableValues = [
        getProductTitle(product).toLowerCase(),
        product.brand.toLowerCase(),
        getSkuLabel(product).toLowerCase(),
        (product.category || "").toLowerCase(),
      ];
      return terms.every((term) =>
        searchableValues.some((value) => value.includes(term)),
      );
    });

    return filtered.sort((a, b) => {
      if (sortOrder === "price_high") return b.price - a.price;
      if (sortOrder === "price_low") return a.price - b.price;
      if (sortOrder === "sales") return b.sales_count - a.sales_count;
      return (
        new Date(b.created_at || 0).getTime() -
        new Date(a.created_at || 0).getTime()
      );
    });
  }, [
    products,
    globalSearch,
    productSearch,
    statusTab,
    categoryFilter,
    sortOrder,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, safePage, pageSize]);
  const allVisibleSelected =
    paginatedProducts.length > 0 &&
    paginatedProducts.every((product) => selectedIds.includes(product.id));
  const startIndex =
    filteredProducts.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, filteredProducts.length);

  const productTabs: { key: ProductStatusTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.all },
    { key: "active", label: "Active", count: stats.active },
    { key: "low_stock", label: "Low stock", count: stats.low_stock },
    { key: "out_of_stock", label: "Out of stock", count: stats.out_of_stock },
    { key: "draft", label: "Draft", count: stats.draft },
    { key: "untracked", label: "Stock not set", count: stats.untracked },
  ];

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((previous) =>
        previous.filter(
          (id) => !paginatedProducts.some((product) => product.id === id),
        ),
      );
    } else {
      setSelectedIds((previous) =>
        Array.from(
          new Set([...previous, ...paginatedProducts.map((product) => product.id)]),
        ),
      );
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((selectedId) => selectedId !== id)
        : [...previous, id],
    );
  };

  const openProductEditor = (product: AdminProduct) => {
    setEditingProduct(product);
    setEditFormData({
      brand: product.brand,
      name: product.name,
      sku: product.sku ?? "",
      stock: product.stock === null ? "" : String(product.stock),
      status: product.status,
      price: String(product.price),
      old_price:
        product.old_price === null ? "" : String(product.old_price),
      short_description: product.short_description ?? "",
      description: product.description ?? "",
      category: product.category ?? "",
      formats: product.formats ?? [],
      ingredients: product.ingredients ?? "",
      precautions_usage: product.precautions_usage ?? "",
      usage_tips: product.usage_tips ?? "",
      images: (product.images?.length ? product.images : [product.image_url]).filter(Boolean),
      image_urls: "",
      video_url: product.video_url ?? "",
      routine_steps: product.routine_steps ?? [],
      routines: product.routines?.length
        ? product.routines
        : product.routine_steps?.length
          ? [{ title: "Complétez votre routine", description: "", productIds: product.routine_steps.slice(0, 2), discountPercent: 10 }]
          : [],
    });
    setEditSelectedImages([]);
    setEditFormatImageFiles({});
    setMessage("");
  };

  const handleExportCsv = () => {
    const quote = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;
    const rows = filteredProducts.map((product) => [
      getSkuLabel(product),
      getProductTitle(product),
      product.category || "",
      product.price.toFixed(2),
      product.stock === null ? "Not tracked" : product.stock,
      deriveProductStatus(product),
      product.sales_count,
    ]);
    const csv = [
      ["SKU", "Product", "Category", "Price", "Stock", "Status", "Sales"]
        .map(quote)
        .join(","),
      ...rows.map((row) => row.map(quote).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "beautys-products.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const handleDownloadImportTemplate = () => {
    const headers = [
      "brand", "name", "sku", "stock", "status", "price", "old_price",
      "rating", "short_description", "description", "category", "image_url", "images", "video_url",
      "formats", "ingredients", "precautions_usage", "usage_tips", "routine_steps", "routines",
    ];
    const example = [
      "Beautys Morocco", "Produit exemple", "SKU-0001", "25", "active", "99",
      "", "5", "Résumé court affiché en haut", "Description détaillée affichée en bas", "Soin", "https://example.com/image.jpg",
      "", "", "[]", "", "", "", "", "[]",
    ];
    const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const csv = [headers, example].map((row) => row.map(quote).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "beautys-products-import-template.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const handleImportCsv = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setMessage("Please select a CSV file.");
      return;
    }
    setMessage("Importing CSV...");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/admin/login");
        return;
      }
      const requestBody = new FormData();
      requestBody.set("action", "import_csv");
      requestBody.set("file", file);
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: requestBody,
      });
      const result = await response.json() as AdminApiResponse;
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/");
        return;
      }
      if (result.errors?.length) {
        setMessage(`${result.message ?? "Import finished."} ${result.errors.slice(0, 3).join(" ")}`);
      } else if (!response.ok) {
        setMessage(result.error ?? "CSV import failed.");
        return;
      } else {
        setMessage(result.message ?? "CSV imported successfully.");
      }
      setRefreshKey((key) => key + 1);
    } catch {
      setMessage("Could not connect to the administration server.");
    }
  };

  const renderStockCell = (product: AdminProduct) => {
    if (product.stock === null) {
      return <span className="text-[11px] text-slate-400">Not tracked</span>;
    }
    const stock = product.stock;
    const percentage = Math.min(100, Math.round((stock / 120) * 100));
    const color =
      stock === 0
        ? "bg-rose-500"
        : stock <= 15
          ? "bg-amber-400"
          : "bg-emerald-500";
    return (
      <div className="w-32 space-y-1">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            style={{ width: `${stock === 0 ? 12 : Math.max(14, percentage)}%` }}
            className={`h-full rounded-full ${color}`}
          />
        </div>
        <p className="text-[11px] text-slate-400">{stock} in stock</p>
      </div>
    );
  };

  const renderStatusPill = (product: AdminProduct) => {
    const status = deriveProductStatus(product);
    const appearance: Record<ProductStatusTab, { label: string; classes: string }> = {
      all: { label: "All", classes: "" },
      active: {
        label: "Active",
        classes: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      },
      low_stock: {
        label: "Low stock",
        classes: "bg-amber-50 text-amber-700 border-amber-200/80",
      },
      out_of_stock: {
        label: "Out of stock",
        classes: "bg-rose-50 text-rose-700 border-rose-200/80",
      },
      draft: {
        label: "Draft",
        classes: "bg-slate-100 text-slate-600 border-slate-200",
      },
      untracked: {
        label: "Stock not set",
        classes: "bg-blue-50 text-blue-700 border-blue-200/80",
      },
    };
    const badge = appearance[status];
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {badge.label}
      </span>
    );
  };

  if (loading) {
    return (
      <AdminPageShell
        title="Products"
        subtitle="Gestion du catalogue de produits."
      >
        <p className="py-20 text-center text-sm text-slate-500">
          جاري التحقق...
        </p>
      </AdminPageShell>
    );
  }
  if (!isAuthorized) {
    return (
      <AdminPageShell
        title="Products"
        subtitle="Gestion du catalogue de produits."
      >
        <p role="alert" className="py-20 text-center text-sm text-red-600">
          {message || "ليس لديك صلاحية الوصول."}
        </p>
      </AdminPageShell>
    );
  }

  return (
    <AdminPageShell
      title="Products"
      subtitle={`Gestion du catalogue de produits · ${adminEmail}`}
      actionLabel="Orders"
      actionHref="/admin/orders"
    >
      <nav className="mb-6 flex flex-wrap gap-2" aria-label="أقسام لوحة الإدارة">
        {([
          ["products", "إدارة المنتجات"],
          ["add", "إضافة منتج"],
          ["bestsellers", "عرض BEAUTY5"],
        ] as const).map(([tab, title]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            aria-current={activeTab === tab ? "page" : undefined}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab
                ? "bg-gray-900 text-white"
                : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {title}
          </button>
        ))}
      </nav>

      {message && (
        <div
          role="status"
          className={`mb-6 rounded-lg p-3 text-sm ${
            message.includes("بنجاح") ||
            message.includes("تم تحديث") ||
            message.includes("Le produit a été ajouté") ||
            message.includes("product(s) imported") ||
            message.includes("imported successfully")
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      {activeTab === "products" && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              Inventory overview · {adminEmail}
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                ref={importCsvInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleImportCsv}
              />
              <button
                type="button"
                onClick={() => importCsvInputRef.current?.click()}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                ↑ Import CSV
              </button>
              <button
                type="button"
                onClick={handleDownloadImportTemplate}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                ↓ CSV template
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredProducts.length === 0}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                ↓ Export CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessage("");
                  setActiveTab("add");
                }}
                className="rounded-lg bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                + Ajouter un produit
              </button>
              <button
                type="button"
                onClick={() => setRefreshKey((key) => key + 1)}
                disabled={loading}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {loading ? "Loading..." : "Refresh"}
              </button>
            </div>
          </div>

          <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Total products</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "..." : stats.all}
              </p>
              <p className="mt-2 text-[11px] font-semibold text-slate-400">
                Beautys.ma catalog
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Active products</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "..." : stats.active}
              </p>
              <p className="mt-2 text-[11px] font-semibold text-emerald-600">
                {stats.activePct}% of catalog
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Low stock</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "..." : stats.low_stock}
              </p>
              <p className="mt-2 text-[11px] font-semibold text-amber-600">
                Needs reorder
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">
                Out of stock / not tracked
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading
                  ? "..."
                  : stats.out_of_stock + stats.untracked}
              </p>
              <p className="mt-2 text-[11px] font-semibold text-rose-500">
                {stats.out_of_stock} out · {stats.untracked} not set
              </p>
            </div>
          </section>
        </>
      )}

      {activeTab === "bestsellers" && (
        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
          <h2 className="mb-2 text-xl font-bold text-gray-800">Produits éligibles à BEAUTY5</h2>
          <p className="mb-5 text-sm text-gray-500">
            Sélectionnez les produits de la boutique éligibles à une remise de 5 %, utilisable une seule fois par commande.
          </p>
          {products.length === 0 ? (
            <p className="text-sm text-gray-500">لا توجد منتجات حالياً.</p>
          ) : (
            <div className="max-h-96 divide-y divide-gray-100 overflow-y-auto">
              {products.map((product) => (
                <label
                  key={product.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <span>
                    <span className="font-semibold text-gray-900">{product.name}</span>
                    <span className="block text-xs text-gray-500">
                      {product.brand} · {product.category || "Sans catégorie"}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={product.is_bestseller}
                    disabled={updatingProductId === product.id}
                    onChange={(event) =>
                      void updateBestsellerStatus(product, event.target.checked)
                    }
                    aria-label={`Rendre ${product.name} éligible à BEAUTY5`}
                    className="h-4 w-4 accent-pink-600 disabled:opacity-40"
                  />
                </label>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "products" && (
        <section className="space-y-5">
          {editingProduct && editFormData && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  setEditingProduct(null);
                  setEditFormData(null);
                }
              }}
            >
              <form
                onSubmit={handleUpdateProduct}
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-product-title"
                className="max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
              <h2 id="edit-product-title" className="mb-5 text-xl font-bold text-gray-800">
                Modifier le produit : {editingProduct.name}
              </h2>
              {message && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {message}
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-gray-700">
                  Marque
                  <input
                    required
                    maxLength={200}
                    value={editFormData.brand}
                    onChange={(event) =>
                      setEditFormData({ ...editFormData, brand: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Nom du produit
                  <input
                    required
                    maxLength={200}
                    value={editFormData.name}
                    onChange={(event) =>
                      setEditFormData({ ...editFormData, name: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Référence SKU (facultative)
                  <input
                    maxLength={100}
                    value={editFormData.sku}
                    onChange={(event) =>
                      setEditFormData({ ...editFormData, sku: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                    placeholder="Code unique facultatif"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Quantité en stock
                  <input
                    min="0"
                    step="1"
                    type="number"
                    value={editFormData.stock}
                    onChange={(event) =>
                      setEditFormData({ ...editFormData, stock: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                    placeholder="Laisser vide si non renseigné"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Statut
                  <select
                    value={editFormData.status}
                    onChange={(event) =>
                      setEditFormData({
                        ...editFormData,
                        status: event.target.value as ProductStatus,
                      })
                    }
                    className="mt-1 w-full rounded-lg border bg-white px-4 py-2"
                  >
                    <option value="active">Actif</option>
                    <option value="low_stock">Stock faible</option>
                    <option value="out_of_stock">En rupture de stock</option>
                    <option value="draft">Brouillon</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Prix (DH)
                  <input
                    required
                    min="0.01"
                    step="0.01"
                    type="number"
                    value={editFormData.price}
                    onChange={(event) =>
                      setEditFormData({ ...editFormData, price: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Ancien prix (DH)
                  <input
                    min="0.01"
                    step="0.01"
                    type="number"
                    value={editFormData.old_price}
                    onChange={(event) =>
                      setEditFormData({ ...editFormData, old_price: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700 sm:col-span-2">
                  Catégorie
                  <select
                    required
                    value={editFormData.category}
                    onChange={(event) =>
                      setEditFormData({ ...editFormData, category: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border bg-white px-4 py-2"
                  >
                    <option value="" disabled>
                      Choisissez une catégorie
                    </option>
                    {PRODUCT_CATEGORY_GROUPS.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.options.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium text-gray-700 sm:col-span-2">
                  Short Description (en haut de la page produit)
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={editFormData.short_description}
                    onChange={(event) =>
                      setEditFormData({
                        ...editFormData,
                        short_description: event.target.value,
                      })
                    }
                    placeholder="Résumé court affiché en haut dans la présentation produit…"
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700 sm:col-span-2">
                  Description détaillée (en bas de la page produit)
                  <textarea
                    rows={4}
                    maxLength={10000}
                    value={editFormData.description}
                    onChange={(event) =>
                      setEditFormData({
                        ...editFormData,
                        description: event.target.value,
                      })
                    }
                    placeholder="Description complète affichée en bas de la page produit…"
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
              </div>
              <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900">Images du produit</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {editFormData.images.map((url, index) => (
                    <div key={`${url}-${index}`} className="relative rounded-lg border border-slate-200 p-2">
                      <div className="relative h-24 overflow-hidden rounded bg-slate-50">
                        <Image src={url} alt={`Image produit ${index + 1}`} fill sizes="120px" className="object-contain" unoptimized />
                      </div>
                      <p className="mt-1 truncate text-[10px] text-slate-500">Image {index + 1}</p>
                      <button
                        type="button"
                        onClick={() => setEditFormData({
                          ...editFormData,
                          images: editFormData.images.filter((_, imageIndex) => imageIndex !== index),
                        })}
                        className="mt-1 text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Supprimer
                      </button>
                    </div>
                  ))}
                </div>
                <label className="block text-sm font-medium text-gray-700">
                  Ajouter des liens d&apos;images (un lien par ligne)
                  <textarea
                    rows={3}
                    value={editFormData.image_urls}
                    onChange={(event) => setEditFormData({ ...editFormData, image_urls: event.target.value })}
                    placeholder="https://exemple.com/image-1.jpg\nhttps://exemple.com/image-2.jpg"
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Charger une ou plusieurs images
                    <input
                      ref={editImagesInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      onChange={(event) => setEditSelectedImages(Array.from(event.currentTarget.files ?? []))}
                      className="mt-1 block w-full rounded-lg border p-2 text-xs"
                    />
                  </label>
                  <p className="mt-1 text-xs text-slate-500">
                    Jusqu&apos;à 8 images au total, 3 Mo maximum par image et 4 Mo au total.
                  </p>
                  {editSelectedImages.length > 0 && (
                    <p className="mt-1 text-xs text-slate-600">
                      {editSelectedImages.length} nouvelle(s) image(s) sélectionnée(s)
                    </p>
                  )}
                </div>
              </section>
              <label className="block text-sm font-medium text-gray-700">
                URL de la vidéo du produit (facultative)
                <input
                  type="url"
                  maxLength={2048}
                  value={editFormData.video_url}
                  onChange={(event) => setEditFormData({ ...editFormData, video_url: event.target.value })}
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                  placeholder="https://... (MP4, WebM ou YouTube)"
                />
              </label>
              <ProductFormatsEditor
                formats={editFormData.formats}
                onChange={(formats) => {
                  setEditFormData({ ...editFormData, formats });
                  const validIds = new Set(formats.map((format) => format.id));
                  setEditFormatImageFiles((current) => Object.fromEntries(
                    Object.entries(current).filter(([id]) => validIds.has(id)),
                  ));
                }}
                imageFiles={editFormatImageFiles}
                onImageFileChange={(formatId, file) => setEditFormatImageFiles((current) => {
                  const next = { ...current };
                  if (file) next[formatId] = file;
                  else delete next[formatId];
                  return next;
                })}
              />
              <ProductRoutineEditor
                products={products}
                routines={editFormData.routines}
                excludeId={editingProduct.id}
                currentBrand={editFormData.brand}
                currentName={editFormData.name}
                onChange={(routines) => setEditFormData({ ...editFormData, routines })}
              />
              <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900">
                  Informations détaillées
                </h3>
                <label className="block text-sm font-medium text-gray-700">
                  Conseils d&apos;utilisation
                  <textarea
                    rows={3}
                    maxLength={10000}
                    value={editFormData.usage_tips}
                    onChange={(event) => setEditFormData({ ...editFormData, usage_tips: event.target.value })}
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Ingrédients
                  <textarea
                    rows={3}
                    maxLength={20000}
                    value={editFormData.ingredients}
                    onChange={(event) => setEditFormData({ ...editFormData, ingredients: event.target.value })}
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Précautions d&apos;usage
                  <textarea
                    rows={2}
                    maxLength={10000}
                    value={editFormData.precautions_usage}
                    onChange={(event) => setEditFormData({ ...editFormData, precautions_usage: event.target.value })}
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
              </section>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={isUpdatingProduct}
                  className="rounded-lg bg-pink-600 px-5 py-2 font-semibold text-white hover:bg-pink-700 disabled:opacity-50"
                >
                  {isUpdatingProduct ? "Enregistrement…" : "Enregistrer les modifications"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setEditFormData(null);
                  }}
                  className="rounded-lg border px-5 py-2 font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Annuler
                </button>
              </div>
            </form>
            </div>
          )}

          <section className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {productTabs.map((tab) => {
                const isActive = statusTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setStatusTab(tab.key);
                      setCurrentPage(1);
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-[#111827] text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        isActive
                          ? "bg-white/15 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex w-full max-w-sm items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <span aria-hidden="true" className="text-xs text-slate-400">
                  🔍
                </span>
                <input
                  type="search"
                  value={productSearch}
                  onChange={(event) => {
                    setProductSearch(event.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search name or SKU"
                  aria-label="Search products by name or SKU"
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter products by category"
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                >
                  <option value="all">All categories</option>
                  {categoriesList.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <select
                  value={sortOrder}
                  onChange={(event) => {
                    setSortOrder(event.target.value as SortOrder);
                    setCurrentPage(1);
                  }}
                  aria-label="Sort products"
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                >
                  <option value="newest">Newest first</option>
                  <option value="price_high">Price: High to low</option>
                  <option value="price_low">Price: Low to high</option>
                  <option value="sales">Best selling</option>
                </select>
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(event) => {
                    setGlobalSearch(event.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search all products"
                  aria-label="Search all product fields"
                  className="h-9 w-44 rounded-lg border border-slate-200 px-3 text-xs"
                />
              </div>
            </div>
          </section>

          <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h2 className="text-sm font-bold text-slate-900">
                Products ({filteredProducts.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/70 bg-slate-50/90 text-[11px] font-semibold text-slate-500">
                    <th className="w-10 py-3 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all visible products"
                        className="cursor-pointer rounded border-slate-300"
                      />
                    </th>
                    <th className="px-3 py-3">Product</th>
                    <th className="px-3 py-3">Category</th>
                    <th className="px-3 py-3">Price</th>
                    <th className="px-3 py-3">Stock</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Sales</th>
                    <th className="py-3 pl-2 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-500">
                        Loading products...
                      </td>
                    </tr>
                  ) : paginatedProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-500">
                        No products found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedProducts.map((product) => {
                      const image = getFirstImage(product);
                      return (
                        <tr
                          key={product.id}
                          className="transition-colors hover:bg-slate-50/70"
                        >
                          <td className="py-3.5 pl-4 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(product.id)}
                              onChange={() => toggleSelectOne(product.id)}
                              aria-label={`Select product ${product.name}`}
                              className="cursor-pointer rounded border-slate-300"
                            />
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                                {image ? (
                                  <Image
                                    src={image}
                                    alt={product.name}
                                    fill
                                    sizes="40px"
                                    className="object-cover"
                                    unoptimized
                                  />
                                ) : (
                                  <span className="text-[10px] font-bold text-slate-600">
                                    {product.name.slice(0, 2).toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => openProductEditor(product)}
                                  className="block max-w-[240px] cursor-pointer truncate text-left font-semibold text-indigo-600 hover:underline"
                                >
                                  {getProductTitle(product)}
                                </button>
                                <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                                  {getSkuLabel(product)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 text-slate-700">
                            {product.category || "—"}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 font-bold text-slate-900">
                            {product.price.toFixed(2)} DH
                          </td>
                          <td className="px-3 py-3.5 whitespace-nowrap">
                            {renderStockCell(product)}
                          </td>
                          <td className="px-3 py-3.5 whitespace-nowrap">
                            {renderStatusPill(product)}
                          </td>
                          <td className="px-3 py-3.5 whitespace-nowrap font-medium text-slate-700">
                            {product.sales_count}
                          </td>
                          <td className="py-3.5 pl-2 pr-4 text-right">
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => openProductEditor(product)}
                                className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={deletingProductId === product.id}
                                onClick={() => void handleDeleteProduct(product)}
                                className="rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                              >
                                {deletingProductId === product.id
                                  ? "Deleting..."
                                  : "Delete"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-slate-500">
              <p>
                Showing {startIndex} to {endIndex} of {filteredProducts.length}{" "}
                products
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  aria-label="Previous page"
                  className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                  (page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      aria-current={safePage === page ? "page" : undefined}
                      className={`h-8 w-8 rounded-lg text-xs font-bold ${
                        safePage === page
                          ? "bg-[#111827] text-white"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {page}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  aria-label="Next page"
                  className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40"
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTab === "add" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSubmitting) {
              setActiveTab("products");
              clearSelectedImages();
            }
          }}
        >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-product-title"
          className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 id="add-product-title" className="text-xl font-bold text-gray-800">
              Ajouter un produit
            </h2>
            <button
              type="button"
              onClick={() => {
                setActiveTab("products");
                clearSelectedImages();
              }}
              disabled={isSubmitting}
              aria-label="Fermer le formulaire d’ajout de produit"
              className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
            >
              ✕
            </button>
          </div>
          {message && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {message}
            </p>
          )}
          <form onSubmit={handleAddProduct} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Marque
                <input
                  type="text"
                  required
                  value={formData.brand}
                  onChange={(event) =>
                    setFormData({ ...formData, brand: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                  placeholder="Beautys Maroc"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Nom du produit
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(event) =>
                    setFormData({ ...formData, name: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                  placeholder="Huile d’argan"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Référence SKU (facultative)
                <input
                  type="text"
                  maxLength={100}
                  value={formData.sku}
                  onChange={(event) =>
                    setFormData({ ...formData, sku: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2 font-mono"
                  placeholder="SV-1024"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Quantité en stock
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={formData.stock}
                  onChange={(event) =>
                    setFormData({ ...formData, stock: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                  placeholder="25"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="text-sm font-medium text-gray-700">
                Prix (DH)
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.price}
                  onChange={(event) =>
                    setFormData({ ...formData, price: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                  placeholder="99"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Ancien prix (DH)
                <input
                  type="number"
                  step="0.01"
                  value={formData.old_price}
                  onChange={(event) =>
                    setFormData({ ...formData, old_price: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                  placeholder="129"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Note (1 à 5)
                <input
                  type="number"
                  min="1"
                  max="5"
                  required
                  value={formData.rating}
                  onChange={(event) =>
                    setFormData({ ...formData, rating: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                />
              </label>
            </div>

            <label className="block text-sm font-medium text-gray-700">
              URL de la vidéo du produit (facultative)
              <input
                type="url"
                maxLength={2048}
                value={formData.video_url}
                onChange={(event) => setFormData({ ...formData, video_url: event.target.value })}
                className="mt-1 w-full rounded-lg border px-4 py-2"
                placeholder="https://... (MP4, WebM ou YouTube)"
              />
            </label>

            <label className="block text-sm font-medium text-gray-700">
              Catégorie
              <select
                value={formData.category}
                onChange={(event) =>
                  setFormData({
                    ...formData,
                    category: event.target.value,
                    is_bestseller: formData.is_bestseller,
                  })
                }
                className="mt-1 w-full rounded-lg border bg-white px-4 py-2"
              >
                {PRODUCT_CATEGORY_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={formData.is_bestseller}
                onChange={(event) =>
                  setFormData({ ...formData, is_bestseller: event.target.checked })
                }
                className="h-4 w-4 accent-pink-600 disabled:opacity-40"
              />
              Éligible à la remise BEAUTY5 : le client peut en profiter une seule fois sur un produit de la boutique.
            </label>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Photos du produit
                <input
                  ref={productImagesInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  onChange={handleImageSelection}
                  className="sr-only"
                />
              </label>
              <div className="mt-1 flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2">
                <button
                  type="button"
                  onClick={() => productImagesInputRef.current?.click()}
                  className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Choisir des photos
                </button>
                <span className="truncate text-xs text-slate-500">
                  {selectedImages.length === 0
                    ? "Aucune photo sélectionnée"
                    : `${selectedImages.length} photo(s) sélectionnée(s)`}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Jusqu’à 8 photos, 3 Mo maximum par photo et 4 Mo au total.
              </p>
              {imagePreviews.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {imagePreviews.map((preview, index) => (
                    <div
                      key={`${selectedImages[index]?.name ?? "image"}-${index}`}
                      className="relative h-20 w-20 overflow-hidden rounded-lg border bg-gray-50"
                    >
                      <Image
                        src={preview}
                        alt={selectedImages[index]?.name ?? "Aperçu du produit"}
                        fill
                        sizes="80px"
                        className="object-contain"
                        unoptimized
                      />
                    </div>
                  ))}
                </div>
              )}
              <label className="mt-4 block text-sm font-medium text-gray-700">
                URL d’image de remplacement (facultative)
                <input
                  type="url"
                  required={selectedImages.length === 0}
                  value={formData.image_url}
                  onChange={(event) =>
                    setFormData({ ...formData, image_url: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                  placeholder="https://..."
                />
              </label>
            </div>

            <label className="block text-sm font-medium text-gray-700">
              Short Description (en haut de la page produit)
              <textarea
                rows={2}
                maxLength={2000}
                value={formData.short_description}
                onChange={(event) =>
                  setFormData({ ...formData, short_description: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
                placeholder="Résumé court affiché en haut dans l'interface du produit…"
              />
            </label>

            <label className="block text-sm font-medium text-gray-700">
              Description détaillée (en bas de la page produit)
              <textarea
                rows={4}
                maxLength={10000}
                value={formData.description}
                onChange={(event) =>
                  setFormData({ ...formData, description: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
                placeholder="Description complète affichée en bas de la page produit…"
              />
            </label>

            <ProductFormatsEditor
              formats={formats}
              onChange={(nextFormats) => {
                setFormats(nextFormats);
                const validIds = new Set(nextFormats.map((format) => format.id));
                setFormatImageFiles((current) => Object.fromEntries(
                  Object.entries(current).filter(([id]) => validIds.has(id)),
                ));
              }}
              imageFiles={formatImageFiles}
              onImageFileChange={(formatId, file) => setFormatImageFiles((current) => {
                const next = { ...current };
                if (file) next[formatId] = file;
                else delete next[formatId];
                return next;
              })}
            />
            <ProductRoutineEditor
              products={products}
              routines={formData.routines}
              currentBrand={formData.brand}
              currentName={formData.name}
              onChange={(routines) => setFormData({ ...formData, routines })}
            />

            <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">
                Informations détaillées
              </h3>
              <label className="block text-sm font-medium text-gray-700">
                Conseils d&apos;utilisation
                <textarea
                  rows={3}
                  value={usageTips}
                  onChange={(event) => setUsageTips(event.target.value)}
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Ingrédients
                <textarea
                  rows={3}
                  value={ingredients}
                  onChange={(event) => setIngredients(event.target.value)}
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Précautions d&apos;usage
                <textarea
                  rows={2}
                  value={precautionsUsage}
                  onChange={(event) => setPrecautionsUsage(event.target.value)}
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                />
              </label>
            </section>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("products");
                  clearSelectedImages();
                }}
                disabled={isSubmitting}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {isSubmitting ? "Enregistrement…" : "Enregistrer le produit"}
              </button>
            </div>
          </form>
        </section>
        </div>
      )}
    </AdminPageShell>
  );
}
