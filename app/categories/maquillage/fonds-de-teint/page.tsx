"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import CategoryPageTemplate, {
  type CategoryPageConfig,
  type CategoryProductItem,
} from "@/components/CategoryPageTemplate";

const FALLBACK_FOUNDATIONS: CategoryProductItem[] = [
  {
    id: "fdt-1",
    brand: "FENTY BEAUTY",
    title: "Pro Filt'r Soft Matte Longwear Foundation",
    subtitle: "Fond de teint fluide mat longue tenue",
    priceDh: 389,
    shadesCount: 24,
    badge: "NEW",
    imageUrl:
      "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Mat",
    coverage: "Moyenne à haute",
    skinType: "Mixte à grasse",
  },
  {
    id: "fdt-2",
    brand: "CHARLOTTE TILBURY",
    title: "Airbrush Flawless Longwear Foundation",
    subtitle: "Effet lissant seconde peau longue durée",
    priceDh: 445,
    shadesCount: 18,
    badge: "EXCLUSIVITÉ",
    imageUrl:
      "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Velours",
    coverage: "Haute",
    skinType: "Toutes peaux",
  },
  {
    id: "fdt-3",
    brand: "NARS",
    title: "Light Reflecting Advanced Skincare Foundation",
    subtitle: "Éclat naturel et soin hydratant quotidien",
    priceDh: 420,
    shadesCount: 20,
    badge: "TOP",
    imageUrl:
      "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Lumineux",
    coverage: "Moyenne modulable",
    skinType: "Sensible",
  },
  {
    id: "fdt-4",
    brand: "L'ORÉAL PARIS",
    title: "Accord Parfait Sérum Teinté à l'Acide Hyaluronique",
    subtitle: "Texture sérum légère effet repulpant",
    priceDh: 179,
    shadesCount: 12,
    badge: "NEW",
    imageUrl:
      "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Lumineux",
    coverage: "Légère à moyenne",
    skinType: "Sèche",
  },
  {
    id: "fdt-5",
    brand: "MAYBELLINE",
    title: "Super Stay 24H Skin Tint Vitamine C",
    subtitle: "Teint frais et uniforme toute la journée",
    priceDh: 159,
    shadesCount: 10,
    imageUrl:
      "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Lumineux",
    coverage: "Légère",
    skinType: "Toutes peaux",
  },
  {
    id: "fdt-6",
    brand: "DIOR BACKSTAGE",
    title: "Face & Body Foundation",
    subtitle: "Fini naturel résistant à l'eau et à la chaleur",
    priceDh: 460,
    shadesCount: 16,
    badge: "EXCLUSIVITÉ",
    imageUrl:
      "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Lumineux",
    coverage: "Modulable",
    skinType: "Mixte à grasse",
  },
];

export default function FondsDeTeintCategoryPage() {
  const [products, setProducts] =
    useState<CategoryProductItem[]>(FALLBACK_FOUNDATIONS);

  useEffect(() => {
    async function fetchDbProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("category", "Maquillage")
        .limit(18);
      const foundationRows = (data ?? []).filter((row) =>
        /fond|teint|foundation|skin tint/i.test(
          `${row.name || row.title || ""} ${row.description || ""}`
        )
      );
      if (!error && foundationRows.length > 0) {
        const mapped: CategoryProductItem[] = foundationRows.map((row, idx) => ({
          id: row.id || `db-fdt-${idx}`,
          brand: (row.brand || "BEAUTYS SELECTION").toUpperCase(),
          title: row.name || row.title || "Fond de teint fluide éclat",
          subtitle:
            row.description || "Formule longue tenue adaptée au quotidien",
          priceDh: Number(row.price ?? 220),
          shadesCount: 12,
          badge: idx % 2 === 0 ? "NEW" : "EXCLUSIVITÉ",
          imageUrl:
            row.image_url ||
            FALLBACK_FOUNDATIONS[idx % FALLBACK_FOUNDATIONS.length].imageUrl,
          inStock: Number(row.stock ?? 10) > 0,
          finish: idx % 2 === 0 ? "Lumineux" : "Mat",
          skinType: idx % 2 === 0 ? "Toutes peaux" : "Mixte à grasse",
        }));
        setProducts(mapped);
      }
    }
    fetchDbProducts();
  }, []);

  const config: CategoryPageConfig = {
    slug: "fonds-de-teint",
    breadcrumbTrail: [
      { label: "Maquillage", href: "/categories/maquillage" },
      { label: "Fonds de teint", href: "/categories/maquillage/fonds-de-teint" },
    ],
    title: "Fonds de teint",
    bannerDescription:
      "Unifiez, floutez et illuminez votre teint grâce à notre sélection de fonds de teint fluides, sérums teintés et formules longue tenue disponibles avec livraison à Salé, Rabat et partout au Maroc.",
    quickChips: [
      { label: "Fond de teint fluide", href: "/categories/maquillage/fonds-de-teint" },
      { label: "Sérum teinté", href: "/categories/maquillage/fonds-de-teint" },
      { label: "Fini mat", href: "/categories/maquillage/fonds-de-teint" },
      { label: "Fini lumineux", href: "/categories/maquillage/fonds-de-teint" },
      { label: "Tout le maquillage", href: "/categories/maquillage" },
    ],
    availableBrands: [
      "FENTY BEAUTY",
      "CHARLOTTE TILBURY",
      "NARS",
      "L'ORÉAL PARIS",
      "MAYBELLINE",
      "DIOR BACKSTAGE",
    ],
    products,
    guideIntroParagraphs: [
      "Le fond de teint est l'étape clé pour unifier la carnation, estomper les petites irrégularités et préparer la peau avant l'application du blush, du bronzer ou du highlighter.",
      "Sur Beautys.ma, vous retrouvez des textures légères pour un rendu naturel au quotidien ainsi que des formules plus couvrantes pour les soirées ou les journées prolongées.",
    ],
    guideSections: [
      {
        heading: "Comment choisir le bon fond de teint selon votre type de peau ?",
        paragraphs: [
          "Identifier votre type de peau et le fini souhaité permet d'éviter l'effet matière ou le dessèchement en cours de journée.",
        ],
        bullets: [
          "Peaux sèches : privilégiez les fonds de teint hydratants ou sérums teintés au fini lumineux.",
          "Peaux mixtes à grasses : optez pour des formules équilibrantes au fini mat ou velours naturel.",
          "Peaux sensibles : choisissez des textures douces testées sous contrôle dermatologique.",
        ],
      },
      {
        heading: "Conseils d'application pour un résultat homogène",
        paragraphs: [
          "Appliquez toujours sur une peau propre et hydratée, en travaillant de l'intérieur du visage vers l'extérieur, puis estompez vers le cou pour un fondu invisible.",
        ],
      },
    ],
  };

  return <CategoryPageTemplate config={config} />;
}

