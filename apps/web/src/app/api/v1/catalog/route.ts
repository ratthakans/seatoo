import { NextRequest, NextResponse } from "next/server";
import { listCatalog, type CatalogKind } from "@seatoo/domain/marketplace";
import { ROUTES } from "@seatoo/domain/routes";
import { withVerifiedRatings } from "@seatoo/server/reviews";

const KINDS = new Set<CatalogKind>(["transfer", "stay", "activity"]);
const BEACHES = new Set(["all", "sunrise", "pattaya"]);

/**
 * GET /api/v1/catalog?route=lipe&zone=pattaya&kind=transfer|stay|activity&beach=sunrise|pattaya&q=...&whiteLabelResort=...
 * Public Sea & Island Marketplace catalog (v10.1 / v10.2 Island → Zone flow).
 * Never exposes internal costs or raw partner contact details before payment.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const routeParam = sp.get("route") ?? "lipe";
  const route = ROUTES.find((r) => r.id === routeParam);
  if (!route) return NextResponse.json({ error: "unknown_route" }, { status: 404 });

  const kindRaw = sp.get("kind");
  const kind = kindRaw && KINDS.has(kindRaw as CatalogKind) ? (kindRaw as CatalogKind) : "all";
  const zoneRaw = sp.get("zone") ?? "all";
  const zone = zoneRaw === "all" || route.zones.some((z) => z.id === zoneRaw) ? zoneRaw : "all";
  const beachRaw = sp.get("beach") ?? "all";
  const beach = BEACHES.has(beachRaw) ? (beachRaw as "all" | "sunrise" | "pattaya") : "all";
  const q = sp.get("q") ?? undefined;
  const whiteLabelResort = sp.get("whiteLabelResort") ?? undefined;

  const items = await withVerifiedRatings(listCatalog({ route: route.id, kind, zone, beach, q, whiteLabelResort }));
  return NextResponse.json({
    route: route.id,
    status: route.status,
    zones: route.zones,
    counts: {
      all: listCatalog({ route: route.id, zone, whiteLabelResort }).length,
      transfer: listCatalog({ route: route.id, kind: "transfer", zone, whiteLabelResort }).length,
      stay: listCatalog({ route: route.id, kind: "stay", zone, whiteLabelResort }).length,
      activity: listCatalog({ route: route.id, kind: "activity", zone, whiteLabelResort }).length,
    },
    items,
  });
}
