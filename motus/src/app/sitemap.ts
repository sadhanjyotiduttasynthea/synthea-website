import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { products } from "@/content/products";
import { locales } from "@/i18n/config";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "pre-order", "waitlist", ...products.map((p) => `products/${p.slug}`), "privacy", "legal", "pre-order-terms"];
  return routes.flatMap((r) =>
    locales.map((lang) => ({
      url: `${site.url}/${lang}/${r ? `${r}/` : ""}`,
      changeFrequency: "monthly" as const,
      priority: r === "" ? 1 : r.startsWith("products") || r === "pre-order" ? 0.9 : 0.4,
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${site.url}/${l}/${r ? `${r}/` : ""}`])) },
    })),
  );
}
