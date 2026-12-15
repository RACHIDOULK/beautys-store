export interface ProductCategoryOption {
  label: string;
  value: string;
}

export interface ProductCategoryGroup {
  label: string;
  options: ProductCategoryOption[];
}

export const PRODUCT_CATEGORY_GROUPS: ProductCategoryGroup[] = [
  {
    label: "Maquillage",
    options: [
      { label: "Tout le maquillage", value: "Maquillage" },
      { label: "Fonds de teint", value: "Maquillage > Teint > Fonds de teint" },
      { label: "Blushs", value: "Maquillage > Teint > Blushs" },
      { label: "Bronzers", value: "Maquillage > Teint > Bronzers" },
      { label: "Anti-cernes et correcteurs", value: "Maquillage > Teint > Anti-cernes et correcteurs" },
      { label: "Poudres fixatrices", value: "Maquillage > Teint > Poudres fixatrices" },
      { label: "BB et CC crèmes", value: "Maquillage > Teint > BB et CC crèmes" },
      { label: "Bases de teint", value: "Maquillage > Teint > Bases de teint" },
      { label: "Sprays fixateurs", value: "Maquillage > Teint > Sprays fixateurs" },
      { label: "Enlumineurs", value: "Maquillage > Teint > Enlumineurs" },
      { label: "Palettes de fards à paupières", value: "Maquillage > Yeux > Palettes" },
      { label: "Mascaras", value: "Maquillage > Yeux > Mascaras" },
      { label: "Eye-liners", value: "Maquillage > Yeux > Eye-liners" },
      { label: "Faux cils", value: "Maquillage > Yeux > Faux cils" },
      { label: "Crayons à sourcils", value: "Maquillage > Sourcils > Crayons" },
      { label: "Gels et mascaras à sourcils", value: "Maquillage > Sourcils > Gels et mascaras" },
      { label: "Rouges à lèvres", value: "Maquillage > Lèvres > Rouges à lèvres" },
      { label: "Gloss et encres à lèvres", value: "Maquillage > Lèvres > Gloss et encres" },
      { label: "Crayons à lèvres", value: "Maquillage > Lèvres > Crayons" },
      { label: "Baumes et soins des lèvres", value: "Maquillage > Lèvres > Baumes et soins" },
      { label: "Vernis à ongles", value: "Maquillage > Ongles > Vernis" },
      { label: "Pinceaux et accessoires", value: "Maquillage > Accessoires > Pinceaux et accessoires" },
      { label: "Démaquillants", value: "Maquillage > Accessoires > Démaquillants" },
    ],
  },
  {
    label: "Soins du visage",
    options: [
      { label: "Tout le soin visage", value: "Soin" },
      { label: "Nettoyants visage", value: "Soin > Nettoyants visage" },
      { label: "Baumes nettoyants", value: "Soin > Nettoyants > Baumes nettoyants" },
      { label: "Eaux micellaires", value: "Soin > Nettoyants > Eaux micellaires" },
      { label: "Toners et lotions", value: "Soin > Toners et lotions" },
      { label: "Sérums", value: "Soin > Sérums" },
      { label: "Crèmes de jour", value: "Soin > Hydratants > Crèmes de jour" },
      { label: "Crèmes de nuit", value: "Soin > Hydratants > Crèmes de nuit" },
      { label: "Baumes, gels et lotions", value: "Soin > Hydratants > Baumes, gels et lotions" },
      { label: "Huiles visage", value: "Soin > Hydratants > Huiles visage" },
      { label: "Soins contour des yeux", value: "Soin > Contour des yeux" },
      { label: "Exfoliants visage", value: "Soin > Exfoliants visage" },
      { label: "Masques visage", value: "Soin > Masques visage" },
      { label: "Soins des lèvres", value: "Soin > Soins des lèvres" },
      { label: "Protection solaire et SPF", value: "Soin > Protection solaire et SPF" },
      { label: "Soins après-soleil", value: "Soin > Après-soleil" },
      { label: "Soins anti-âge", value: "Soin > Préoccupations > Anti-âge" },
      { label: "Soins anti-taches", value: "Soin > Préoccupations > Anti-taches" },
      { label: "Soins peaux sensibles", value: "Soin > Préoccupations > Peaux sensibles" },
    ],
  },
  {
    label: "Parfums",
    options: [
      { label: "Tous les parfums", value: "Parfums" },
      { label: "Eaux de parfum", value: "Parfums > Eaux de parfum" },
      { label: "Eaux de toilette", value: "Parfums > Eaux de toilette" },
      { label: "Parfums pour femme", value: "Parfums > Pour femme" },
      { label: "Parfums pour homme", value: "Parfums > Pour homme" },
      { label: "Brumes corps et cheveux", value: "Parfums > Brumes corps et cheveux" },
      { label: "Parfums de niche", value: "Parfums > Parfums de niche" },
      { label: "Miniatures et formats voyage", value: "Parfums > Miniatures et formats voyage" },
      { label: "Coffrets parfum", value: "Parfums > Coffrets parfum" },
      { label: "Recharges de parfum", value: "Parfums > Recharges" },
      { label: "Parfums d'intérieur", value: "Parfums > Maison" },
    ],
  },
  {
    label: "Cheveux",
    options: [
      { label: "Tous les soins capillaires", value: "Cheveux" },
      { label: "Shampooings", value: "Cheveux > Shampooings" },
      { label: "Après-shampooings", value: "Cheveux > Après-shampooings" },
      { label: "Soins antipelliculaires", value: "Cheveux > Antipelliculaires" },
      { label: "Soins cheveux secs et abîmés", value: "Cheveux > Cheveux secs et abîmés" },
      { label: "Soins cheveux colorés", value: "Cheveux > Cheveux colorés" },
      { label: "Soins cheveux bouclés et ondulés", value: "Cheveux > Bouclés et ondulés" },
      { label: "Soins du cuir chevelu", value: "Cheveux > Cuir chevelu" },
      { label: "Huiles et sérums capillaires", value: "Cheveux > Huiles et sérums" },
      { label: "Masques capillaires", value: "Cheveux > Masques" },
      { label: "Protection thermique", value: "Cheveux > Protection thermique" },
      { label: "Laques et sprays coiffants", value: "Cheveux > Coiffage > Laques et sprays" },
      { label: "Crèmes et gels coiffants", value: "Cheveux > Coiffage > Crèmes et gels" },
      { label: "Sèche-cheveux", value: "Cheveux > Appareils > Sèche-cheveux" },
      { label: "Lisseurs et boucleurs", value: "Cheveux > Appareils > Lisseurs et boucleurs" },
      { label: "Brosses et peignes", value: "Cheveux > Accessoires > Brosses et peignes" },
    ],
  },
  {
    label: "Corps et bain",
    options: [
      { label: "Tout le corps et bain", value: "Corps & Bain" },
      { label: "Lotions et hydratants corps", value: "Corps & Bain > Hydratants" },
      { label: "Huiles pour le corps", value: "Corps & Bain > Huiles" },
      { label: "Gels douche et bains moussants", value: "Corps & Bain > Bain et douche" },
      { label: "Gommages corps", value: "Corps & Bain > Gommages" },
      { label: "Soins des mains", value: "Corps & Bain > Mains" },
      { label: "Soins des pieds", value: "Corps & Bain > Pieds" },
      { label: "Déodorants", value: "Corps & Bain > Déodorants" },
      { label: "Soins du corps et bien-être", value: "Corps & Bain > Bien-être" },
    ],
  },
  {
    label: "Coffrets et cadeaux",
    options: [
      { label: "Tous les coffrets et cadeaux", value: "Coffrets & Cadeaux" },
      { label: "Coffrets maquillage", value: "Coffrets & Cadeaux > Maquillage" },
      { label: "Coffrets soins visage", value: "Coffrets & Cadeaux > Soins visage" },
      { label: "Coffrets parfum", value: "Coffrets & Cadeaux > Parfum" },
      { label: "Coffrets cheveux et corps", value: "Coffrets & Cadeaux > Cheveux et corps" },
      { label: "Formats mini et voyage", value: "Coffrets & Cadeaux > Formats mini et voyage" },
    ],
  },
];

const productCategoryValues = new Set(
  PRODUCT_CATEGORY_GROUPS.flatMap((group) => group.options.map((option) => option.value)),
);

export function isProductCategory(value: unknown): value is string {
  return typeof value === "string" && productCategoryValues.has(value);
}

export function getProductCategoryValues(rootValue: string): string[] {
  const group = PRODUCT_CATEGORY_GROUPS.find((candidate) =>
    candidate.options.some((option) => option.value === rootValue),
  );
  return group
    ? group.options.map((option) => option.value)
    : [rootValue];
}

export function isPerfumeCategory(value: unknown): boolean {
  return typeof value === "string" && (value === "Parfums" || value.startsWith("Parfums >"));
}
