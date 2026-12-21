export type ProductFormat = {
  id: string;
  label: string;
  sizeNote: string;
  priceDh: number;
  unitPriceDh?: number;
  imageUrl?: string;
  inStock: boolean;
};

export function parseProductFormats(value: unknown): ProductFormat[] | null {
  if (!Array.isArray(value) || value.length > 20) return null;

  const formats: ProductFormat[] = [];
  const ids = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const format = item as Record<string, unknown>;
    if (
      typeof format.id !== "string" ||
      !format.id.trim() ||
      format.id.length > 80 ||
      ids.has(format.id) ||
      typeof format.label !== "string" ||
      !format.label.trim() ||
      format.label.length > 80 ||
      typeof format.sizeNote !== "string" ||
      format.sizeNote.length > 120 ||
      typeof format.priceDh !== "number" ||
      !Number.isFinite(format.priceDh) ||
      format.priceDh <= 0 ||
      (format.unitPriceDh !== undefined &&
        (typeof format.unitPriceDh !== "number" ||
          !Number.isFinite(format.unitPriceDh) ||
          format.unitPriceDh < 0)) ||
      (format.imageUrl !== undefined &&
        (typeof format.imageUrl !== "string" ||
          format.imageUrl.length > 2048 ||
          !/^https?:\/\//i.test(format.imageUrl.trim()))) ||
      typeof format.inStock !== "boolean"
    ) {
      return null;
    }
    ids.add(format.id);
    formats.push({
      id: format.id,
      label: format.label.trim(),
      sizeNote: format.sizeNote.trim(),
      priceDh: format.priceDh,
      ...(typeof format.unitPriceDh === "number"
        ? { unitPriceDh: format.unitPriceDh }
        : {}),
      ...(typeof format.imageUrl === "string" && format.imageUrl.trim()
        ? { imageUrl: format.imageUrl.trim() }
        : {}),
      inStock: format.inStock,
    });
  }

  return formats;
}
