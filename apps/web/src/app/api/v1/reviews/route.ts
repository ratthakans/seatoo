import { NextRequest, NextResponse } from "next/server";
import { listReviewsForItem, listReviewsForOrder, submitVerifiedReview } from "@seatoo/server/reviews";
import { readJson } from "@/lib/api";

/**
 * GET /api/v1/reviews?itemSlug=<slug> or ?orderCode=<code >
 */
export async function GET(req: NextRequest) {
  const itemSlug = req.nextUrl.searchParams.get("itemSlug");
  const orderCode = req.nextUrl.searchParams.get("orderCode");
  if (itemSlug) {
    return NextResponse.json({ reviews: await listReviewsForItem(itemSlug) });
  }
  if (orderCode) {
    return NextResponse.json({ reviews: await listReviewsForOrder(orderCode) });
  }
  return NextResponse.json({ reviews: [] });
}

/**
 * POST /api/v1/reviews — submits a verified post-trip review tied to a confirmed order voucher
 * and awards +100 SEATOO Points.
 */
export async function POST(req: NextRequest) {
  const body = await readJson<{ orderCode?: string; voucherCode?: string; rating?: number; comment?: string }>(req);
  if (!body?.orderCode || !body?.voucherCode || !body?.rating || !body?.comment) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const res = await submitVerifiedReview({
    orderCode: body.orderCode,
    voucherCode: body.voucherCode,
    rating: body.rating,
    comment: body.comment,
  });
  if (!res.ok) {
    const status = res.error === "already_reviewed" ? 409 : res.error.endsWith("not_found") ? 404 : 400;
    return NextResponse.json({ error: res.error }, { status });
  }
  return NextResponse.json({ review: res.review, bonusPointsAwarded: res.bonusPointsAwarded }, { status: 201 });
}
