import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { guides } from "@/content/guides";
import { getLanguages } from "@/lib/data/catalog";
import { buildSitemapEntries } from "@/lib/seo/sitemap-entries";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemapEntries(
    siteConfig.url,
    getLanguages(),
    guides.map((guide) => guide.slug),
  );
}
