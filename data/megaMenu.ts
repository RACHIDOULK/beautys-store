export interface MegaMenuLink {
  label: string;
  href: string;
  variant?: "default" | "bold" | "promo" | "brand";
}

export interface MegaMenuGroup {
  heading?: string;
  headingHref?: string;
  links: MegaMenuLink[];
}

export interface MegaMenuColumn {
  groups: MegaMenuGroup[];
}

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  highlightColor?: string;
  columns?: MegaMenuColumn[];
}

export const MEGA_MENU_ITEMS: NavItemConfig[] = [
  {
    id: "maquillage",
    label: "Maquillage",
    href: "/categorie/maquillage",
    columns: [
      {
        groups: [
          {
            links: [
              { label: "Voir tout", href: "/categorie/maquillage", variant: "bold" },
              { label: "-25% sur une sélection maquillage", href: "/promotions", variant: "promo" },
              { label: "Idées cadeaux", href: "/bons-plans-cadeaux", variant: "bold" },
              { label: "Nouveautés", href: "/nouveautes-tendances", variant: "bold" },
              { label: "Meilleures ventes", href: "/nouveautes-tendances", variant: "bold" },
              { label: "Coffrets maquillage", href: "/bons-plans-cadeaux", variant: "bold" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Teint",
            headingHref: "/categorie/maquillage",
            links: [
              { label: "Fonds de teint", href: "/categorie/maquillage" },
              { label: "Blush", href: "/categorie/maquillage" },
              { label: "Anti cerne et Correcteur", href: "/categorie/maquillage" },
              { label: "Highlighter", href: "/categorie/maquillage" },
              { label: "Base de teint & Fixateur", href: "/categorie/maquillage" },
              { label: "Poudre de soleil", href: "/categorie/maquillage" },
              { label: "Poudre libre", href: "/categorie/maquillage" },
              { label: "Poudre matifiante", href: "/categorie/maquillage" },
              { label: "Contouring", href: "/categorie/maquillage" },
              { label: "BB crème & CC crème", href: "/categorie/maquillage" },
              { label: "Crème teintée", href: "/categorie/maquillage" },
              { label: "Palettes teint", href: "/categorie/maquillage" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Lèvres",
            headingHref: "/categorie/maquillage",
            links: [
              { label: "Rouge à lèvres", href: "/categorie/maquillage" },
              { label: "Gloss", href: "/categorie/maquillage" },
              { label: "Lip oil", href: "/categorie/maquillage" },
              { label: "Crayon à lèvres", href: "/categorie/maquillage" },
              { label: "Baume à lèvres", href: "/categorie/maquillage" },
              { label: "Base lèvres & repulpeur", href: "/categorie/maquillage" },
              { label: "Lip combo", href: "/categorie/maquillage" },
            ],
          },
          {
            heading: "Yeux",
            headingHref: "/categorie/maquillage",
            links: [
              { label: "Mascara", href: "/categorie/maquillage" },
              { label: "Palette Yeux", href: "/categorie/maquillage" },
              { label: "Fards à paupières", href: "/categorie/maquillage" },
              { label: "Eyeliner", href: "/categorie/maquillage" },
              { label: "Crayon yeux & khôl", href: "/categorie/maquillage" },
              { label: "Base paupière", href: "/categorie/maquillage" },
              { label: "Faux-cils", href: "/categorie/maquillage" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Sourcils",
            headingHref: "/categorie/maquillage",
            links: [
              { label: "Crayons et poudre sourcils", href: "/categorie/maquillage" },
              { label: "Gel & Mascara Sourcils", href: "/categorie/maquillage" },
              { label: "Kit Sourcils", href: "/categorie/maquillage" },
              { label: "Bar à sourcils Benefit", href: "/categorie/maquillage" },
            ],
          },
          {
            links: [
              { label: "Palette Maquillage", href: "/categorie/maquillage", variant: "bold" },
              { label: "Pinceaux & éponges", href: "/categorie/maquillage", variant: "bold" },
              { label: "Ongles", href: "/categorie/maquillage", variant: "bold" },
              { label: "Démaquillant", href: "/categorie/soin", variant: "bold" },
              { label: "Clean at Beautys", href: "/categorie/maquillage", variant: "bold" },
              { label: "Beautys Collection", href: "/beautys-collection", variant: "brand" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "parfum",
    label: "Parfum",
    href: "/categorie/parfum",
    columns: [
      {
        groups: [
          {
            links: [
              { label: "Voir tout", href: "/categorie/parfum", variant: "bold" },
              { label: "Nouveautés Parfum", href: "/nouveautes-tendances", variant: "bold" },
              { label: "Meilleures ventes", href: "/categorie/parfum", variant: "bold" },
              { label: "Coffrets Parfum", href: "/bons-plans-cadeaux", variant: "bold" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Parfum Femme",
            headingHref: "/categorie/parfum",
            links: [
              { label: "Eau de parfum", href: "/categorie/parfum" },
              { label: "Eau de toilette", href: "/categorie/parfum" },
              { label: "Brume parfumée", href: "/categorie/parfum" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Parfum Homme",
            headingHref: "/categorie/parfum",
            links: [
              { label: "Eau de parfum", href: "/categorie/parfum" },
              { label: "Eau de toilette", href: "/categorie/parfum" },
              { label: "Eau de Cologne", href: "/categorie/parfum" },
              { label: "Déodorant parfumé", href: "/categorie/parfum" },
            ],
          },
          {
            heading: "Coffrets parfum",
            headingHref: "/bons-plans-cadeaux",
            links: [
              { label: "Coffrets parfum femme", href: "/bons-plans-cadeaux" },
              { label: "Coffrets parfum homme", href: "/bons-plans-cadeaux" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Notes olfactives",
            headingHref: "/categorie/parfum",
            links: [
              { label: "Parfum floral", href: "/categorie/parfum" },
              { label: "Parfum vanillé", href: "/categorie/parfum" },
              { label: "Parfum boisé", href: "/categorie/parfum" },
              { label: "Parfum sucré", href: "/categorie/parfum" },
            ],
          },
          {
            heading: "Brumes & parfums de niche",
            headingHref: "/categorie/parfum",
            links: [
              { label: "Brume cheveux & corps", href: "/categorie/parfum" },
              { label: "Parfum de niche", href: "/categorie/parfum" },
              { label: "Parfum rechargeable", href: "/categorie/parfum" },
            ],
          },
          {
            heading: "Bien-être & maison",
            headingHref: "/categorie/parfum",
            links: [
              { label: "Parfum d’intérieur", href: "/categorie/parfum" },
              { label: "Huiles essentielles", href: "/categorie/parfum" },
              { label: "Bougies parfumées", href: "/categorie/parfum" },
              { label: "Parfums à petits prix", href: "/promotions" },
              { label: "Beautys Collection", href: "/beautys-collection", variant: "brand" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "soin-visage",
    label: "Soin Visage",
    href: "/categorie/soin",
    columns: [
      {
        groups: [
          {
            links: [
              { label: "Voir tout", href: "/categorie/soin", variant: "bold" },
              { label: "Nouveautés Soin", href: "/nouveautes-tendances", variant: "bold" },
              { label: "Meilleures ventes", href: "/categorie/soin", variant: "bold" },
              { label: "Routines & Coffrets", href: "/bons-plans-cadeaux", variant: "bold" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Par Type de Soin",
            headingHref: "/categorie/soin",
            links: [
              { label: "Nettoyants & Démaquillants", href: "/categorie/soin" },
              { label: "Sérums", href: "/categorie/soin" },
              { label: "Crèmes hydratantes", href: "/categorie/soin" },
              { label: "Protection solaire SPF 50", href: "/categorie/soin" },
              { label: "Contour des yeux", href: "/categorie/soin" },
              { label: "Masques & Gommages", href: "/categorie/soin" },
              { label: "Masques tissu & crème", href: "/categorie/soin" },
              { label: "Eau micellaire & lotion tonique", href: "/categorie/soin" },
              { label: "Accessoires visage", href: "/categorie/soin" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Par Besoin",
            links: [
              { label: "Acné & Imperfections", href: "/besoin/acne" },
              { label: "Peau Sèche & Déshydratée", href: "/besoin/peau-seche" },
              { label: "Taches & Éclat du teint", href: "/besoin/taches" },
              { label: "Anti-Âge & Fermeté", href: "/besoin/anti-age" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Marques Dermocosmétiques",
            headingHref: "/marques",
            links: [
              { label: "ISDIN", href: "/marques/isdin" },
              { label: "CeraVe", href: "/marques/cerave" },
              { label: "The Ordinary", href: "/marques/the-ordinary" },
              { label: "La Roche-Posay", href: "/marques/la-roche-posay" },
              { label: "Beautys Collection", href: "/beautys-collection", variant: "brand" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "corps-bain",
    label: "Corps & Bain",
    href: "/categorie/corps-bain",
    columns: [
      {
        groups: [
          {
            links: [
              { label: "Voir tout", href: "/categorie/corps-bain", variant: "bold" },
              { label: "Nouveautés", href: "/nouveautes-tendances", variant: "bold" },
              { label: "Coffrets Corps", href: "/bons-plans-cadeaux", variant: "bold" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Hydratation Corps",
            links: [
              { label: "Crème & Lait corps", href: "/categorie/corps-bain" },
              { label: "Lait hydratant", href: "/categorie/corps-bain" },
              { label: "Brume corps", href: "/categorie/corps-bain" },
              { label: "Baume réparateur", href: "/categorie/corps-bain" },
              { label: "Huile sèche & nourrissante", href: "/categorie/corps-bain" },
              { label: "Crème mains & pieds", href: "/categorie/corps-bain" },
              { label: "Soins des mains", href: "/categorie/corps-bain" },
              { label: "Soins des pieds", href: "/categorie/corps-bain" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Bain & Douche",
            links: [
              { label: "Gel douche", href: "/categorie/corps-bain" },
              { label: "Bombes de bain", href: "/categorie/corps-bain" },
              { label: "Savon solide", href: "/categorie/corps-bain" },
              { label: "Gommage corps", href: "/categorie/corps-bain" },
              { label: "Huile de douche", href: "/categorie/corps-bain" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Soin Solaire Corps",
            links: [
              { label: "Crème solaire corps", href: "/categorie/corps-bain" },
              { label: "Après-soleil", href: "/categorie/corps-bain" },
              { label: "Beautys Collection", href: "/beautys-collection", variant: "brand" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "cheveux",
    label: "Cheveux",
    href: "/categorie/cheveux",
    columns: [
      {
        groups: [
          {
            links: [
              { label: "Voir tout", href: "/categorie/cheveux", variant: "bold" },
              { label: "Nouveautés Cheveux", href: "/nouveautes-tendances", variant: "bold" },
              { label: "Meilleures ventes", href: "/categorie/cheveux", variant: "bold" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Soins Lavants",
            links: [
              { label: "Shampoing", href: "/categorie/cheveux" },
              { label: "Après-shampoing", href: "/categorie/cheveux" },
              { label: "Shampoing sans sulfate", href: "/categorie/cheveux" },
              { label: "Shampoing sec", href: "/categorie/cheveux" },
              { label: "Gommage cuir chevelu", href: "/categorie/cheveux" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Soins Profonds",
            links: [
              { label: "Masque capillaire", href: "/categorie/cheveux" },
              { label: "Huile & Sérum cheveux", href: "/categorie/cheveux" },
              { label: "Soin sans rinçage", href: "/categorie/cheveux" },
              { label: "Sérum et huile", href: "/categorie/cheveux" },
              { label: "Soin cheveux colorés", href: "/categorie/cheveux" },
              { label: "Parfum cheveux", href: "/categorie/cheveux" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Par Besoin Capillaire",
            links: [
              { label: "Cheveux secs & abîmés", href: "/categorie/cheveux" },
              { label: "Anti-chute & Volume", href: "/categorie/cheveux" },
              { label: "Cuir chevelu sensible", href: "/categorie/cheveux" },
              { label: "Cheveux bouclés & ondulés", href: "/categorie/cheveux" },
              { label: "Cheveux fins & sans volume", href: "/categorie/cheveux" },
              { label: "Cheveux colorés & méchés", href: "/categorie/cheveux" },
            ],
          },
          {
            heading: "Outils & coiffage",
            links: [
              { label: "Brosse & peigne", href: "/categorie/cheveux" },
              { label: "Lisseur & boucleur", href: "/categorie/cheveux" },
              { label: "Sèche-cheveux", href: "/categorie/cheveux" },
              { label: "Laques et sprays coiffants", href: "/categorie/cheveux" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "korean-beauty",
    label: "Korean Beauty",
    href: "/korean-beauty",
    columns: [
      {
        groups: [
          {
            links: [
              { label: "Voir tout K-Beauty", href: "/korean-beauty", variant: "bold" },
              { label: "Nouveautés K-Beauty", href: "/korean-beauty", variant: "bold" },
              { label: "Coffrets Routine Coréenne", href: "/bons-plans-cadeaux", variant: "bold" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Étapes Routine Coréenne",
            links: [
              { label: "Huile démaquillante", href: "/korean-beauty" },
              { label: "Nettoyant doux", href: "/korean-beauty" },
              { label: "Toner & Essence", href: "/korean-beauty" },
              { label: "Sérum & Ampoule", href: "/korean-beauty" },
              { label: "Crème solaire coréenne", href: "/korean-beauty" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Ingrédients Phares",
            links: [
              { label: "Centella Asiatica", href: "/korean-beauty" },
              { label: "Mucine d'escargot", href: "/korean-beauty" },
              { label: "Acide Hyaluronique", href: "/korean-beauty" },
              { label: "Niacinamide & Riz", href: "/korean-beauty" },
            ],
          },
        ],
      },
      {
        groups: [
          {
            heading: "Objectifs Peau",
            links: [
              { label: "Glass Skin & Éclat", href: "/korean-beauty" },
              { label: "Apaisement & Rougeurs", href: "/korean-beauty" },
              { label: "Hydratation intense", href: "/korean-beauty" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "nouveautes",
    label: "Nouveautés & Tendances",
    href: "/nouveautes-tendances",
  },
  {
    id: "marques",
    label: "Marques",
    href: "/marques",
  },
  {
    id: "beautys-collection",
    label: "Beautys Collection",
    href: "/beautys-collection",
    highlightColor: "#B81D24",
  },
  {
    id: "bons-plans",
    label: "Bons plans & Cadeaux",
    href: "/bons-plans-cadeaux",
  },
];
