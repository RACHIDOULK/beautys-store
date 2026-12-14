"use client";

import React from "react";
import CategoryPageTemplate, {
  type CategoryPageConfig,
} from "@/components/CategoryPageTemplate";

export default function SoinsVisageCategoryPage() {
  const config: CategoryPageConfig = {
    slug: "soins-visage",
    breadcrumbTrail: [
      { label: "Soins Visage", href: "/categories/soins-visage" },
    ],
    title: "Soins Visage",
    bannerDescription:
      "Nettoyants doux, sérums ciblés, crèmes hydratantes et soins barrière pour révéler une peau saine, souple et éclatante jour après jour.",
    quickChips: [
      { label: "Nettoyants & Gels", href: "/categories/soins-visage" },
      { label: "Sérums & Actifs", href: "/categories/soins-visage" },
      { label: "Crèmes Hydratantes", href: "/categories/soins-visage" },
      { label: "Maquillage", href: "/categories/maquillage" },
    ],
    availableBrands: [
      "THE ORDINARY",
      "CERAVE",
      "LA ROCHE-POSAY",
      "BIODERMA",
      "COSRX",
    ],
    products: [
      {
        id: "sk-1",
        brand: "THE ORDINARY",
        title: "Niacinamide 10% + Zinc 1% Oil Control Serum",
        subtitle: "Sérum régulateur de sébum et grain de peau",
        priceDh: 145,
        badge: "TOP",
        imageUrl:
          "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80",
        inStock: true,
        finish: "Mat",
        skinType: "Mixte à grasse",
      },
      {
        id: "sk-2",
        brand: "CERAVE",
        title: "Crème Hydratante aux 3 Céramides Essentiels",
        subtitle: "Hydratation intense visage et corps",
        priceDh: 210,
        badge: "NEW",
        imageUrl:
          "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=600&q=80",
        inStock: true,
        finish: "Velours",
        skinType: "Sèche",
      },
      {
        id: "sk-3",
        brand: "LA ROCHE-POSAY",
        title: "Cicaplast Baume B5+ Apaisant Réparateur",
        subtitle: "Baume multi-usages pour peaux sensibles",
        priceDh: 175,
        badge: "EXCLUSIVITÉ",
        imageUrl:
          "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=600&q=80",
        inStock: true,
        finish: "Lumineux",
        skinType: "Sensible",
      },
    ],
    guideIntroParagraphs: [
      "Une routine de soins du visage efficace repose sur la régularité et l'équilibre entre le nettoyage, l'hydratation et la protection.",
    ],
    guideSections: [
      {
        heading: "Les étapes essentielles d'une routine skincare",
        paragraphs: [
          "Adaptez l'ordre des soins de la texture la plus légère (sérum) vers la plus riche (crème) afin d'optimiser l'absorption.",
        ],
        bullets: [
          "Nettoyer : éliminer les impuretés sans décaper le film hydrolipidique.",
          "Traiter : cibler l'hydratation, l'éclat ou l'équilibre selon les besoins.",
          "Hydrater : sceller l'hydratation avec une crème adaptée à votre peau.",
        ],
      },
    ],
  };

  return <CategoryPageTemplate config={config} />;
}

