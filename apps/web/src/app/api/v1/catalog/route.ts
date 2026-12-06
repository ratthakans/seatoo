import { NextRequest, NextResponse } from "next/server";
import { listCatalog, type CatalogKind } from "@seatoo/domain/marketplace";
import { ROUTES } from "@seatoo/domain/routes";

const KINDS = new Set<CatalogKind>(["transfer", "stay", "activity"]);
const BEACHES = new Set(["all", "sunrise", "pattaya"]);

/**
 * GET /api/v1/catalog?route=lipe&kind=transfer|stay|activity&beach=sunrise|pattaya&q=...&whiteLabelResort=...
 * Public Sea & Island Marketplace catalog (v10.1).
 * Never exposes internal costs or raw partner contact details before payment.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const routeParam = sp.get("route") ?? "lipe";
  const route = ROUTES.find((r) => r.id === routeParam);
  if (!route) return NextResponse.json({ error: "unknown_route" }, { status: 404 });

  const kindRaw = sp.get("kind");
  const kind = kindRaw && KINDS.has(kindRaw as CatalogKind) ? (kindRaw as CatalogKind) : "all";
  const beachRaw = sp.get("beach") ?? "all";
  const beach = BEACHES.has(beachRaw) ? (beachRaw as "all" | "sunrise" | "pattaya") : "all";
  const q = sp.get("q") ?? undefined;
  const whiteLabelResort = sp.get("whiteLabelResort") ?? undefined;

  const items = listCatalog({ route: route.id, kind, beach, q, whiteLabelResort });
  return NextResponse.json({
    route: route.id,
    status: route.status,
    counts: {
      all: listCatalog({ route: route.id, whiteLabelResort }).length,
      transfer: listCatalog({ route: route.id, kind: "transfer", whiteLabelResort }).length,
      stay: listCatalog({ route: route.id, kind: "stay", whiteLabelResort }).length,
      activity: listCatalog({ route: route.id, kind: "activity", whiteLabelResort }).length,
    },
    items,
  });
}
