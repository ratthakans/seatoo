import { serializeJsonLd } from "./structured-data";

/** V-11: renders schema.org data built in structured-data.ts. Server-safe (no hooks). */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
