export type ProductRoutine = {
  title: string;
  description: string;
  productIds: number[];
  discountPercent: number;
};

export function parseProductRoutines(value: unknown): ProductRoutine[] | null {
  if (!Array.isArray(value)) return null;

  const routines: ProductRoutine[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const routine = item as Record<string, unknown>;
    const productIds = routine.productIds;
    const discountPercent = routine.discountPercent ?? 10;
    if (
      typeof routine.title !== "string" || routine.title.length > 120 ||
      typeof routine.description !== "string" || routine.description.length > 1000 ||
      typeof discountPercent !== "number" || !Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 90 ||
      !Array.isArray(productIds) || productIds.length > 2 ||
      productIds.some((id) => typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) ||
      new Set(productIds).size !== productIds.length ||
      (productIds.length > 0 && !routine.title.trim())
    ) return null;

    routines.push({
      title: routine.title.trim(),
      description: routine.description.trim(),
      productIds: productIds as number[],
      discountPercent,
    });
  }

  return routines;
}
