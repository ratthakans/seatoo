import type { MetadataRoute } from "next";
import { robots as build } from "@/components/website/seo";

/** W-7: /robots.txt — rules live in components/website/seo.ts (tested by ci:website). */
export default function robots(): MetadataRoute.Robots {
  return build();
}
