"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import CategoryPageTemplate, {
  type CategoryPageConfig,
  type CategoryProductItem,
} from "@/components/CategoryPageTemplate";

const FALLBACK_MAKEUP: CategoryProductItem[] = [
  {
    id: "mk-1",
    brand: "CHARLOTTE TILBURY",
    title: "Pillow Talk Lip & Cheek Glow Set",
    subtitle: "Coffret lèvres et joues teinte universelle",
    priceDh: 360,
    shadesCount: 6,
    badge: "EXCLUSIVITÉ",
    imageUrl:
      "https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Lumineux",
    skinType: "Toutes peaux",
  },
  {
    id: "mk-2",
    brand: "RARE BEAUTY",
    title: "Soft Pinch Liquid Blush & Lip Trio",
    subtitle: "Blush liquide haute pigmentation et soin lèvres",
    priceDh: 295,
    shadesCount: 8,
    badge: "NEW",
    imageUrl:
      "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Velours",
    skinType: "Sensible",
  },
  {
    id: "mk-3",
    brand: "FENTY BEAUTY",
    title: "Gloss Bomb Universal Lip Luminizer",
    subtitle: "Brillant à lèvres effet miroir non collant",
    priceDh: 215,
    shadesCount: 10,
    badge: "TOP",
    imageUrl:
      "https://images.unsplash.com/photo-1631214524020-7e18db9a8f92?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Lumineux",
    skinType: "Sèche",
  },
  {
    id: "mk-4",
    brand: "NARS",
    title: "Afterglow Liquid Blush & Bronzer Duo",
    subtitle: "Soin bonne mine et chaleur dorée modulable",
    priceDh: 340,
    shadesCount: 7,
    badge: "EXCLUSIVITÉ",
    imageUrl:
      "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Lumineux",
    skinType: "Toutes peaux",
  },
  {
    id: "mk-5",
    brand: "MAYBELLINE",
    title: "Sky High Lash Sensational Mascara",
    subtitle: "Allongement et volume cils sans paquets",
    priceDh: 139,
    shadesCount: 4,
    badge: "NEW",
    imageUrl:
      "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Mat",
    skinType: "Sensible",
  },
  {
    id: "mk-6",
    brand: "ANASTASIA BEVERLY HILLS",
    title: "Brow Wiz Ultra-Slim Precision Pencil",
    subtitle: "Crayon sourcils précision poil à poil",
    priceDh: 245,
    shadesCount: 9,
    imageUrl:
      "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    finish: "Mat",
    skinType: "Mixte à grasse",
  },
];

export default function MaquillageCategoryPage() {
  const [products, setProducts] =
    useState<CategoryProductItem[]>(FALLBACK_MAKEUP);

  useEffect(() => {
    async function fetchDbMakeup() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("category", "Maquillage")
        .limit(18);
      if (!error && data && data.length > 0) {
        const mapped: CategoryProductItem[] = data.map((row, idx) => ({
          id: row.id || `db-mk-${idx}`,
          brand: (row.brand || "BEAUTYS EDIT").toUpperCase(),
          title: row.name || row.title || "Essentiel Maquillage Beautys.ma",
          subtitle:
            row.description || "Texture confortable et tenue longue durée",
          priceDh: Number(row.price ?? 190),
          shadesCount: 8,
          badge: idx % 3 === 0 ? "NEW" : "EXCLUSIVITÉ",
          imageUrl:
            row.image_url ||
            FALLBACK_MAKEUP[idx % FALLBACK_MAKEUP.length].imageUrl,
          inStock: Number(row.stock ?? 10) > 0,
          finish: idx % 2 === 0 ? "Lumineux" : "Velours",
          skinType: "Toutes peaux",
        }));
        setProducts(mapped);
      }
    }
    fetchDbMakeup();
  }, []);

  const config: CategoryPageConfig = {
    slug: "maquillage",
    breadcrumbTrail: [{ label: "Maquillage", href: "/categories/maquillage" }],
    title: "Maquillage",
    bannerDescription:
      "Explorez l'univers Maquillage de Beautys.ma : teint lumineux, mascaras et crayons sourcils, rouges à lèvres, gloss et coffrets beauté sélectionnés avec soin.",
    quickChips: [
      {
        label: "Fonds de teint",
        href: "/categories/maquillage/fonds-de-teint",
      },
      { label: "Rouges à lèvres & Gloss", href: "/categories/maquillage" },
      { label: "Blush & Highlighter", href: "/categories/maquillage" },
      { label: "Yeux & Sourcils", href: "/categories/maquillage" },
      { label: "Coffrets Maquillage", href: "/categories/coffrets-cadeaux" },
    ],
    availableBrands: [
      "CHARLOTTE TILBURY",
      "RARE BEAUTY",
      "FENTY BEAUTY",
      "NARS",
      "MAYBELLINE",
      "ANASTASIA BEVERLY HILLS",
    ],
    products,
    guideIntroParagraphs: [
      "La catégorie Maquillage rassemble des produits essentiels pour composer un look naturel de jour ou une mise en beauté plus intense pour vos occasions spéciales.",
      "Chaque fiche produit met en avant la texture, le fini et la compatibilité avec votre routine afin de faciliter votre choix en quelques clics.",
    ],
    guideSections: [
      {
        heading: "Teint, Yeux + Sourcils et Lèvres",
        paragraphs: [
          "Pour structurer votre maquillage harmonieusement, associez une base ou un fond de teint adapté à votre peau avec des touches de couleur ciblées.",
        ],
        bullets: [
          "Teint : fonds de teint fluides, sérums teintés, anti-cernes et poudres fixatrices.",
          "Yeux + Sourcils : mascaras volume ou allongeants, palettes d'ombres et crayons sourcils.",
          "Lèvres : gloss brillants, encres et rouges à lèvres crémeux ou mats.",
          "Coffrets Maquillage : idées cadeaux prêtes à offrir réunissant plusieurs essentiels.",
        ],
      },
      {
        heading: "Construire une routine maquillage simple et durable",
        paragraphs: [
          "Commencez par une préparation légère de la peau, appliquez les textures fluides ou crémeuses, puis fixez légèrement les zones sujettes à la brillance.",
        ],
      },
    ],
  };

  return <CategoryPageTemplate config={config} />;
}

