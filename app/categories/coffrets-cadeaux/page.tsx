import CategoryPageTemplate, {
  type CategoryPageConfig,
} from "@/components/CategoryPageTemplate";

const config: CategoryPageConfig = {
  slug: "coffrets-cadeaux",
  breadcrumbTrail: [
    { label: "Coffrets & Cadeaux", href: "/categories/coffrets-cadeaux" },
  ],
  title: "Coffrets & Cadeaux",
  bannerDescription:
    "Offrez une attention beauté qui fait plaisir : routines skincare prêtes à découvrir, essentiels maquillage et parfums réunis dans des coffrets sélectionnés pour chaque occasion.",
  quickChips: [
    { label: "Coffrets Maquillage", href: "/categories/maquillage" },
    { label: "Parfums", href: "/categories/parfums" },
    { label: "Soins Visage", href: "/categories/soins-visage" },
  ],
  availableBrands: ["BEAUTYS SELECTION", "THE ORDINARY", "NARS", "DIOR"],
  products: [
    {
      id: "gift-1",
      brand: "BEAUTYS SELECTION",
      title: "Coffret Rituel Éclat",
      subtitle: "Trois essentiels pour une routine lumineuse",
      priceDh: 420,
      badge: "TOP",
      imageUrl:
        "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      finish: "Lumineux",
      skinType: "Toutes peaux",
      subcategory: "Soin",
    },
    {
      id: "gift-2",
      brand: "THE ORDINARY",
      title: "Coffret Découverte Skincare",
      subtitle: "Une sélection d'actifs pour débuter sa routine",
      priceDh: 350,
      badge: "NEW",
      imageUrl:
        "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      finish: "Velours",
      skinType: "Sensible",
      subcategory: "Soin",
    },
    {
      id: "gift-3",
      brand: "NARS",
      title: "Coffret Essentiels Teint",
      subtitle: "Des indispensables pour un teint frais",
      priceDh: 590,
      imageUrl:
        "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      finish: "Lumineux",
      skinType: "Toutes peaux",
      subcategory: "Maquillage",
    },
    {
      id: "gift-4",
      brand: "DIOR",
      title: "Coffret Parfum & Miniature",
      subtitle: "Un parfum iconique accompagné de son format voyage",
      priceDh: 780,
      badge: "EXCLUSIVITÉ",
      imageUrl:
        "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      finish: "Mat",
      skinType: "Toutes peaux",
      subcategory: "Parfum",
    },
  ],
  guideIntroParagraphs: [
    "Un coffret beauté réunit plusieurs produits autour d'une routine, d'une marque ou d'un univers. C'est une idée cadeau pratique pour faire découvrir de nouvelles textures et offrir un moment de soin.",
    "Pour choisir, pensez aux habitudes de la personne, à l'occasion et au format du coffret. Une sélection de soins convient à celles et ceux qui aiment les routines, tandis qu'un coffret parfum ou maquillage permet d'offrir une signature plus personnelle.",
  ],
  guideSections: [
    {
      heading: "Quel coffret choisir selon l'occasion ?",
      paragraphs: [
        "Pour un anniversaire ou une fête, privilégiez un assortiment prêt à offrir qui rassemble plusieurs essentiels. Pour une attention plus personnelle, choisissez un thème lié aux préférences de la personne : soin du visage, maquillage ou parfum.",
      ],
      bullets: [
        "Pour découvrir une routine : un coffret skincare avec nettoyant, sérum et crème hydratante.",
        "Pour les passionnés de maquillage : des essentiels teint, lèvres ou regard faciles à associer.",
        "Pour une signature parfumée : un coffret avec parfum et format miniature à emporter.",
      ],
    },
    {
      heading: "Les avantages des coffrets beauté",
      paragraphs: [
        "Les formats réunis permettent d'essayer plusieurs produits complémentaires et de composer une routine cohérente. Vérifiez le contenu, les formats et les besoins de peau avant de choisir, surtout lorsque le coffret contient des actifs ciblés.",
      ],
    },
  ],
};

export default function CoffretsCadeauxCategoryPage() {
  return <CategoryPageTemplate config={config} />;
}
