import CategoryPageTemplate, {
  type CategoryPageConfig,
} from "@/components/CategoryPageTemplate";

const config: CategoryPageConfig = {
  slug: "parfums",
  breadcrumbTrail: [{ label: "Parfums", href: "/categories/parfums" }],
  title: "Parfums",
  bannerDescription:
    "Découvrez une sélection de parfums pour chaque personnalité : accords floraux délicats, notes boisées élégantes et sillages ambrés chaleureux, avec livraison à Salé, Rabat et partout au Maroc.",
  quickChips: [
    { label: "Floraux", href: "/categories/parfums" },
    { label: "Boisés", href: "/categories/parfums" },
    { label: "Ambrés", href: "/categories/parfums" },
    { label: "Coffrets cadeaux", href: "/categories/coffrets-cadeaux" },
  ],
  availableBrands: ["YVES SAINT LAURENT", "DIOR", "CHANEL", "ARMANI"],
  products: [
    {
      id: "perfume-1",
      brand: "YVES SAINT LAURENT",
      title: "Libre Eau de Parfum",
      subtitle: "Lavande, fleur d'oranger et vanille chaleureuse",
      priceDh: 890,
      badge: "TOP",
      imageUrl:
        "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      finish: "Lumineux",
      skinType: "Toutes peaux",
      subcategory: "Ambrés",
    },
    {
      id: "perfume-2",
      brand: "DIOR",
      title: "Miss Dior Eau de Parfum",
      subtitle: "Bouquet floral élégant aux notes de rose",
      priceDh: 960,
      badge: "NEW",
      imageUrl:
        "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      finish: "Velours",
      skinType: "Toutes peaux",
      subcategory: "Floraux",
    },
    {
      id: "perfume-3",
      brand: "ARMANI",
      title: "My Way Eau de Parfum",
      subtitle: "Fleurs blanches lumineuses et vanille douce",
      priceDh: 820,
      imageUrl:
        "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      finish: "Lumineux",
      skinType: "Sensible",
      subcategory: "Floraux",
    },
    {
      id: "perfume-4",
      brand: "CHANEL",
      title: "Coco Mademoiselle Eau de Parfum",
      subtitle: "Notes boisées et accord ambré sophistiqué",
      priceDh: 1_050,
      badge: "EXCLUSIVITÉ",
      imageUrl:
        "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      finish: "Mat",
      skinType: "Toutes peaux",
      subcategory: "Boisés",
    },
  ],
  guideIntroParagraphs: [
    "Un parfum accompagne votre style et laisse une impression unique. Pour trouver le vôtre, prenez le temps de découvrir les familles olfactives et de voir comment les notes évoluent sur votre peau.",
    "La tenue varie selon la concentration, la formule et le type de peau. Une eau de parfum est généralement plus concentrée qu'une eau de toilette, tandis que les notes boisées et ambrées restent souvent perceptibles plus longtemps.",
  ],
  guideSections: [
    {
      heading: "Comprendre les familles florale, boisée et ambrée",
      paragraphs: [
        "Les familles olfactives donnent une première indication sur le caractère d'un parfum. Elles peuvent se mêler dans une même composition et évoluer au fil des heures.",
      ],
      bullets: [
        "Florale : rose, jasmin ou fleur d'oranger pour un sillage délicat ou lumineux.",
        "Boisée : cèdre, santal ou vétiver pour une signature élégante et enveloppante.",
        "Ambrée : vanille, résines et épices douces pour une chaleur sensuelle et réconfortante.",
      ],
    },
    {
      heading: "Comment choisir un parfum qui dure ?",
      paragraphs: [
        "Testez le parfum sur la peau et laissez-lui le temps de révéler ses notes de cœur et de fond. Appliquez-le sur une peau hydratée, sur les points de pulsation, et évitez de frotter les poignets après vaporisation.",
      ],
    },
  ],
};

export default function ParfumsCategoryPage() {
  return <CategoryPageTemplate config={config} />;
}
