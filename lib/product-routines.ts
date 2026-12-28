export type ProductRoutine = {
  title: string;
  description: string;
  productIds: number[];
};

export function parseProductRoutines(value: unknown): ProductRoutine[] | null {
  if (!Array.isArray(value) || value.length > 2) return null;

  const routines: ProductRoutine[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const routine = item as Record<string, unknown>;
    const productIds = routine.productIds;
    if (
      typeof routine.title !== "string" || routine.title.length > 120 ||
      typeof routine.description !== "string" || routine.description.length > 1000 ||
      !Array.isArray(productIds) || productIds.length > 2 ||
      productIds.some((id) => typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) ||
      new Set(productIds).size !== productIds.length
    ) return null;

    routines.push({
      title: routine.title.trim(),
      description: routine.description.trim(),
      productIds: productIds as number[],
    });
  }

  return routines;
}
