"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Package } from "lucide-react";
import AdminOverview from "@/components/AdminOverview";

type AdminApiResponse = {
  email?: string;
  products?: AdminProduct[];
  product?: AdminProduct;
  error?: string;
  message?: string;
};

type AdminOrder = {
  id: string;
  created_at: string;
  total_amount: number;
  status: string;
  customer_name: string | null;
  phone: string | null;
  city: string | null;
};

type AdminOrdersApiResponse = {
  orders?: AdminOrder[];
  error?: string;
};

type AdminProduct = {
  id: number;
  brand: string;
  name: string;
  price: number;
  old_price: number | null;
  rating: number;
  image_url: string;
  images: string[] | null;
  description: string | null;
  category: string | null;
  is_bestseller: boolean;
};

type ProductEditForm = {
  brand: string;
  name: string;
  price: string;
  old_price: string;
  description: string;
  category: string;
};

type AdminTab = "overview" | "bestsellers" | "products" | "add";

const initialFormData = {
  brand: "",
  name: "",
  price: "",
  old_price: "",
  rating: "5",
  image_url: "",
  description: "",
  category: "Parfums",
  is_bestseller: false,
};

export default function AdminPage() {
  const [adminEmail, setAdminEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [ordersError, setOrdersError] = useState("");
  const [dashboardTime, setDashboardTime] = useState(0);
  const [updatingProductId, setUpdatingProductId] = useState<number | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<number | null>(null);
  const [isUpdatingProduct, setIsUpdatingProduct] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [editFormData, setEditFormData] = useState<ProductEditForm | null>(null);
  const router = useRouter();
  const [formData, setFormData] = useState(initialFormData);
  const [message, setMessage] = useState("");
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const imagePreviewsRef = useRef<string[]>([]);

  useEffect(
    () => () => {
      imagePreviewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  useEffect(() => {
    let active = true;

    const checkAdminAccess = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          router.replace("/login");
          return;
        }

        const response = await fetch("/api/admin/products", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        });
        const result = await response.json() as AdminApiResponse;

        if (response.status === 401) {
          router.replace("/login");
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

        let loadedOrders: AdminOrder[] = [];
        let loadedOrdersError = "";
        try {
          const ordersResponse = await fetch("/api/admin/orders", {
            headers: { Authorization: `Bearer ${session.access_token}` },
            cache: "no-store",
          });
          const ordersResult =
            (await ordersResponse.json()) as AdminOrdersApiResponse;
          if (ordersResponse.status === 401) {
            router.replace("/login");
            return;
          }
          if (ordersResponse.status === 403) {
            router.replace("/");
            return;
          }
          if (!ordersResponse.ok || !Array.isArray(ordersResult.orders)) {
            loadedOrdersError =
              ordersResult.error ?? "تعذر تحميل بيانات الطلبات.";
          } else {
            loadedOrders = ordersResult.orders;
          }
        } catch {
          loadedOrdersError = "تعذر الاتصال بخادم الطلبات.";
        }

        if (active) {
          setAdminEmail(result.email);
          setProducts(result.products);
          setOrders(loadedOrders);
          setOrdersError(loadedOrdersError);
          setDashboardTime(Date.now());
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
  }, [router]);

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

    const totalImageSize = selectedImages.reduce(
      (total, image) => total + image.size,
      0,
    );
    if (
      selectedImages.length > 8 ||
      selectedImages.some((image) => image.size > 3 * 1024 * 1024) ||
      totalImageSize > 4 * 1024 * 1024
    ) {
      setMessage("اختر حتى 8 صور، بحد أقصى 3 ميغابايت للصورة و4 ميغابايت إجمالاً.");
      return;
    }
    if (selectedImages.length === 0 && !formData.image_url.trim()) {
      setMessage("أضف رابط صورة أو اختر صورة واحدة على الأقل.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/login");
        return;
      }

      const requestBody = new FormData();
      requestBody.set("brand", formData.brand);
      requestBody.set("name", formData.name);
      requestBody.set("price", formData.price);
      requestBody.set("old_price", formData.old_price);
      requestBody.set("rating", formData.rating);
      requestBody.set("image_url", formData.image_url);
      requestBody.set("description", formData.description);
      requestBody.set("category", formData.category);
      requestBody.set("is_bestseller", String(formData.is_bestseller));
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
        router.replace("/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/");
        return;
      }
      if (!response.ok) {
        setMessage(result.error ?? "تعذر إضافة المنتج.");
        return;
      }

      setMessage(result.message ?? "تم إضافة المنتج بنجاح.");
      const addedProduct = result.product;
      if (addedProduct) {
        setProducts((currentProducts) => [...currentProducts, addedProduct]);
      }
      setFormData({ ...initialFormData });
      clearSelectedImages();
    } catch {
      setMessage("تعذر الاتصال بخادم الإدارة.");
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
        router.replace("/login");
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
        router.replace("/login");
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
    const oldPrice = editFormData.old_price.trim()
      ? Number(editFormData.old_price)
      : null;
    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice <= 0))
    ) {
      setMessage("تحقق من السعر والسعر القديم.");
      return;
    }

    setIsUpdatingProduct(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/login");
        return;
      }

      const response = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "update",
          productId: editingProduct.id,
          brand: editFormData.brand,
          name: editFormData.name,
          price,
          old_price: oldPrice,
          rating: Number(editingProduct.rating),
          description: editFormData.description,
          category: editFormData.category,
          is_bestseller: editingProduct.is_bestseller,
        }),
      });
      const result = await response.json() as AdminApiResponse;

      if (response.status === 401) {
        router.replace("/login");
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
          product.id === editingProduct.id ? updatedProduct : product,
        ),
      );
      setEditingProduct(null);
      setEditFormData(null);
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
        router.replace("/login");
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
        router.replace("/login");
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

  if (loading) return <div className="text-center py-20">جاري التحقق...</div>;
  if (!isAuthorized) {
    return <div className="text-center py-20 text-red-600">{message || "ليس لديك صلاحية الوصول."}</div>;
  }

  if (activeTab === "overview") {
    return (
      <AdminOverview
        adminEmail={adminEmail}
        orders={orders}
        ordersError={ordersError}
        products={products}
        now={dashboardTime}
        onNavigate={setActiveTab}
      />
    );
  }

  return (
    <div className="container mx-auto max-w-7xl px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">لوحة تحكم المدير</h1>
          <p className="text-gray-600">مرحباً بك، {adminEmail}</p>
        </div>
        <Link href="/admin/orders" className="bg-black text-white px-6 py-2 rounded-lg font-bold hover:bg-gray-800 transition flex items-center gap-2">
          <Package className="w-5 h-5" />
          إدارة الطلبات
        </Link>
      </div>

      <nav className="mb-6 flex flex-wrap gap-2" aria-label="أقسام لوحة الإدارة">
        {([
          ["overview", "نظرة عامة"],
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
            message.includes("بنجاح") || message.includes("تم تحديث")
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      {activeTab === "bestsellers" && (
        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
          <h2 className="mb-2 text-xl font-bold text-gray-800">اختيار عطور عرض BEAUTY5</h2>
          <p className="mb-5 text-sm text-gray-500">
            حدّد المنتجات المؤهلة لخصم 5%. يمكن اختيار منتجات قسم Parfums فقط.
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
                    disabled={
                      product.category !== "Parfums" ||
                      updatingProductId === product.id
                    }
                    onChange={(event) =>
                      void updateBestsellerStatus(product, event.target.checked)
                    }
                    aria-label={`تحديد ${product.name} لعرض BEAUTY5`}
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
            <form
              onSubmit={handleUpdateProduct}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <h2 className="mb-5 text-xl font-bold text-gray-800">
                تعديل المنتج: {editingProduct.name}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-gray-700">
                  الماركة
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
                  اسم المنتج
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
                  السعر (DH)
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
                  السعر القديم (DH)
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
                  القسم
                  <select
                    required
                    value={editFormData.category}
                    onChange={(event) =>
                      setEditFormData({ ...editFormData, category: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border bg-white px-4 py-2"
                  >
                    <option value="" disabled>
                      اختر القسم
                    </option>
                    <option value="Parfums">Parfums (عطور)</option>
                    <option value="Maquillage">Maquillage (مكياج)</option>
                    <option value="Soin">Soin (عناية بالبشرة)</option>
                    <option value="Cheveux">Cheveux (عناية بالشعر)</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-gray-700 sm:col-span-2">
                  الوصف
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
                    className="mt-1 w-full rounded-lg border px-4 py-2"
                  />
                </label>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={isUpdatingProduct}
                  className="rounded-lg bg-pink-600 px-5 py-2 font-semibold text-white hover:bg-pink-700 disabled:opacity-50"
                >
                  {isUpdatingProduct ? "جارٍ الحفظ..." : "حفظ التعديلات"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setEditFormData(null);
                  }}
                  className="rounded-lg border px-5 py-2 font-semibold text-gray-700 hover:bg-gray-50"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-5">
              <h2 className="text-xl font-bold text-gray-800">
                المنتجات ({products.length})
              </h2>
            </div>
            {products.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">لا توجد منتجات حالياً.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {products.map((product) => {
                  const image = product.images?.[0] || product.image_url;
                  return (
                    <li
                      key={product.id}
                      className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      {image ? (
                        <div className="relative h-20 w-20 flex-none overflow-hidden rounded-lg border bg-gray-50">
                          <Image
                            src={image}
                            alt={product.name}
                            fill
                            sizes="80px"
                            className="object-contain"
                            unoptimized
                          />
                        </div>
                      ) : (
                        <div className="flex h-20 w-20 flex-none items-center justify-center rounded-lg border bg-gray-50 text-xs text-gray-400">
                          بلا صورة
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-gray-900">
                          {product.name}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {product.brand} · {product.category || "Sans catégorie"} ·{" "}
                          {product.price} DH
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            setEditFormData({
                              brand: product.brand,
                              name: product.name,
                              price: String(product.price),
                              old_price:
                                product.old_price === null
                                  ? ""
                                  : String(product.old_price),
                              description: product.description ?? "",
                              category: product.category ?? "",
                            });
                            setMessage("");
                          }}
                          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          disabled={deletingProductId === product.id}
                          onClick={() => void handleDeleteProduct(product)}
                          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingProductId === product.id ? "جارٍ الحذف..." : "حذف"}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}

      {activeTab === "add" && (
        <section className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
          <h2 className="mb-6 text-xl font-bold text-gray-800">إضافة منتج جديد</h2>
          <form onSubmit={handleAddProduct} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                الماركة (Brand)
                <input
                  type="text"
                  required
                  value={formData.brand}
                  onChange={(event) =>
                    setFormData({ ...formData, brand: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                  placeholder="Beautys Morocco"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                اسم المنتج (Name)
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(event) =>
                    setFormData({ ...formData, name: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                  placeholder="Huile d'Argan"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="text-sm font-medium text-gray-700">
                السعر (DH)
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
                السعر القديم (DH)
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
                التقييم (1-5)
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
              القسم (Category)
              <select
                value={formData.category}
                onChange={(event) =>
                  setFormData({
                    ...formData,
                    category: event.target.value,
                    is_bestseller:
                      event.target.value === "Parfums" && formData.is_bestseller,
                  })
                }
                className="mt-1 w-full rounded-lg border bg-white px-4 py-2"
              >
                <option value="Parfums">Parfums (عطور)</option>
                <option value="Maquillage">Maquillage (مكياج)</option>
                <option value="Soin">Soin (عناية بالبشرة)</option>
                <option value="Cheveux">Cheveux (عناية بالشعر)</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={formData.is_bestseller}
                disabled={formData.category !== "Parfums"}
                onChange={(event) =>
                  setFormData({ ...formData, is_bestseller: event.target.checked })
                }
                className="h-4 w-4 accent-pink-600 disabled:opacity-40"
              />
              مؤهل لخصم BEAUTY5 ضمن العطور المختارة
            </label>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                صور المنتج
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  onChange={handleImageSelection}
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                />
              </label>
              <p className="mt-1 text-xs text-gray-500">
                حتى 8 صور؛ 3 ميغابايت كحد أقصى للصورة و4 ميغابايت إجمالاً.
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
                        alt={selectedImages[index]?.name ?? "معاينة الصورة"}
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
                رابط صورة بديل (اختياري)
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
              الوصف (Description)
              <textarea
                rows={3}
                value={formData.description}
                onChange={(event) =>
                  setFormData({ ...formData, description: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
                placeholder="وصف المنتج..."
              />
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-pink-600 py-3 font-bold text-white transition hover:bg-pink-700 disabled:opacity-50"
            >
              {isSubmitting ? "جارٍ الإضافة..." : "إضافة المنتج"}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}