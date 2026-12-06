"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Package } from "lucide-react";

type AdminApiResponse = {
  email?: string;
  products?: AdminProduct[];
  product?: AdminProduct;
  error?: string;
  message?: string;
};

type AdminProduct = {
  id: number;
  brand: string;
  name: string;
  category: string | null;
  is_bestseller: boolean;
};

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
  const [updatingProductId, setUpdatingProductId] = useState<number | null>(null);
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

  if (loading) return <div className="text-center py-20">جاري التحقق...</div>;
  if (!isAuthorized) {
    return <div className="text-center py-20 text-red-600">{message || "ليس لديك صلاحية الوصول."}</div>;
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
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

      <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm mb-8">
        <h2 className="text-xl font-bold mb-2 text-gray-800">اختيار عطور عرض BEAUTY5</h2>
        <p className="text-sm text-gray-500 mb-5">
          حدّد المنتجات المؤهلة لخصم 5%. يمكن اختيار منتجات قسم Parfums فقط.
        </p>
        {products.length === 0 ? (
          <p className="text-sm text-gray-500">لا توجد منتجات حالياً.</p>
        ) : (
          <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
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
      </div>

      <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
        <h2 className="text-xl font-bold mb-6 text-gray-800">إضافة منتج جديد</h2>

        {message && (
          <div className={`p-3 rounded-lg text-sm mb-6 ${message.includes("بنجاح") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleAddProduct} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">الماركة (Brand)</label>
              <input type="text" required value={formData.brand} onChange={(e) => setFormData({...formData, brand: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Beautys Morocco" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">اسم المنتج (Name)</label>
              <input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Huile d'Argan" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">السعر (DH)</label>
              <input type="number" step="0.01" required value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="99" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">السعر القديم (DH)</label>
              <input type="number" step="0.01" value={formData.old_price} onChange={(e) => setFormData({...formData, old_price: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="129" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">التقييم (1-5)</label>
              <input type="number" min="1" max="5" required value={formData.rating} onChange={(e) => setFormData({...formData, rating: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">القسم (Category)</label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  category: e.target.value,
                  is_bestseller:
                    e.target.value === "Parfums" && formData.is_bestseller,
                })
              }
              className="w-full px-4 py-2 border rounded-lg bg-white"
            >
              <option value="Parfums">Parfums (عطور)</option>
              <option value="Maquillage">Maquillage (مكياج)</option>
              <option value="Soin">Soin (عناية بالبشرة)</option>
              <option value="Cheveux">Cheveux (عناية بالشعر)</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={formData.is_bestseller}
              disabled={formData.category !== "Parfums"}
              onChange={(e) =>
                setFormData({ ...formData, is_bestseller: e.target.checked })
              }
              className="h-4 w-4 accent-pink-600 disabled:opacity-40"
            />
            مؤهل لخصم BEAUTY5 ضمن العطور المختارة
          </label>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">صور المنتج</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              onChange={handleImageSelection}
              className="w-full rounded-lg border px-4 py-2"
            />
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
            <label className="mt-4 block text-sm font-medium text-gray-700 mb-1">
              رابط صورة بديل (اختياري)
            </label>
            <input
              type="url"
              required={selectedImages.length === 0}
              value={formData.image_url}
              onChange={(e) =>
                setFormData({ ...formData, image_url: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="https://..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">الوصف (Description)</label>
            <textarea rows={3} value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="وصف المنتج..."></textarea>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-pink-600 text-white font-bold py-3 rounded-lg hover:bg-pink-700 transition disabled:opacity-50"
          >
            {isSubmitting ? "جارٍ الإضافة..." : "إضافة المنتج"}
          </button>
        </form>
      </div>
    </div>
  );
}