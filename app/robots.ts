import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/panier", "/cart", "/compte", "/account"],
      },
    ],
    sitemap: "https://beautys.ma/sitemap.xml",
  };
}
