import { NextRequest, NextResponse } from "next/server";
import { getOpsMarketplaceDashboard } from "@seatoo/server/orders";
import { requireRole } from "@/lib/api";

/**
 * GET /api/v1/ops/payouts — Backoffice Admin financial settlement ledger,
 * Request SLA 30-min escalation alerts, and Marine Dept / TAT Insurance CSV export (`?format=csv`).
 */
export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["admin"]);
  if (auth instanceof NextResponse) return auth;

  const data = await getOpsMarketplaceDashboard();
  if (req.nextUrl.searchParams.get("format") === "csv") {
    return new NextResponse(data.manifestCsv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="seatoo-marketplace-manifest.csv"`,
      },
    });
  }

  return NextResponse.json({
    orders: data.orders,
    ledger: data.ledger,
    slaAlerts: data.slaAlerts,
    wave2Insights: data.wave2Insights,
  });
}
