import type { MetadataRoute } from "next";
import { sitemap as build } from "@/components/website/seo";

/** W-7: /sitemap.xml — pages live in components/website/seo.ts (tested by ci:website). */
export default function sitemap(): MetadataRoute.Sitemap {
  return build();
}
