export type BrandOption = {
  id: string;
  name: string;
  slug: string;
};

export function slugifyBrand(brand: string) {
  return brand
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getBrandOptions(names: string[]): BrandOption[] {
  const brandsBySlug = new Map<string, BrandOption>();

  for (const rawName of names) {
    const name = rawName.trim();
    const slug = slugifyBrand(name);

    if (name && slug && !brandsBySlug.has(slug)) {
      brandsBySlug.set(slug, { id: name, name, slug });
    }
  }

  return [...brandsBySlug.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}
