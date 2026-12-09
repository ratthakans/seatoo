/**
 * SEATOO v10.1 Phase 4 — Verified Post-Trip Reviews (+100 SEATOO Points) &
 * RFC 5545 iCal Room Sync Feed for Partner Resort Channel Managers (Cloudbeds / SiteMinder / Booking.com).
 */
import { addDays } from "@seatoo/domain/clock";
import { REVIEW_BONUS_POINTS, type VerifiedReview } from "@seatoo/domain/loyalty";
import { MIN_REVIEWS_FOR_RATING, type CatalogItem } from "@seatoo/domain/marketplace";
import { samePhone } from "@seatoo/domain/phone";
import { code, mutateDb, nowIso, readDb } from "./db";

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "SEATOO Guest";
}

export async function listReviewsForItem(itemSlug: string): Promise<VerifiedReview[]> {
  const db = await readDb();
  return db.reviews.filter((r) => r.itemSlug === itemSlug);
}

/**
 * GL-1: adds `rating` / `reviews` to catalog items ONLY from SEATOO verified post-trip reviews, and only once an
 * item has at least `MIN_REVIEWS_FOR_RATING`. Items with fewer reviews get no rating at all (never a default).
 */
export async function withVerifiedRatings<T extends CatalogItem>(items: T[]): Promise<T[]> {
  const db = await readDb();
  const stats = new Map<string, { sum: number; count: number }>();
  for (const r of db.reviews) {
    const s = stats.get(r.itemSlug) ?? { sum: 0, count: 0 };
    s.sum += r.rating;
    s.count += 1;
    stats.set(r.itemSlug, s);
  }
  return items.map((item) => {
    const s = stats.get(item.slug);
    if (!s || s.count < MIN_REVIEWS_FOR_RATING) return item;
    return { ...item, rating: Math.round((s.sum / s.count) * 10) / 10, reviews: s.count };
  });
}

export async function listReviewsForOrder(orderCode: string): Promise<VerifiedReview[]> {
  const c = orderCode.trim().toUpperCase();
  const db = await readDb();
  return db.reviews.filter((r) => r.orderCode === c);
}

/**
 * Submits a verified post-trip review tied to an actual confirmed order + voucher.
 * Enforces 1 review per voucher and automatically awards +100 SEATOO Points.
 */
export async function submitVerifiedReview(input: {
  orderCode: string;
  voucherCode: string;
  rating: number;
  comment: string;
}): Promise<{ ok: true; review: VerifiedReview; bonusPointsAwarded: number } | { ok: false; error: string }> {
  const oc = input.orderCode.trim().toUpperCase();
  const vc = input.voucherCode.trim().toUpperCase();
  const rating = Math.round(Number(input.rating));
  const comment = input.comment.trim();

  if (rating < 1 || rating > 5) return { ok: false, error: "invalid_rating" };
  if (comment.length < 3 || comment.length > 600) return { ok: false, error: "invalid_comment" };

  return mutateDb((db) => {
    const order = db.orders.find((o) => o.code === oc && o.status === "confirmed");
    if (!order) return { ok: false, error: "order_not_found" } as const;
    const voucher = order.vouchers.find((v) => v.voucherCode === vc);
    if (!voucher) return { ok: false, error: "voucher_not_found" } as const;

    const existing = db.reviews.find((r) => r.voucherCode === vc);
    if (existing) return { ok: false, error: "already_reviewed" } as const;

    const review: VerifiedReview = {
      id: code("rev_", 8),
      orderCode: order.code,
      voucherCode: voucher.voucherCode,
      itemSlug: voucher.itemSlug,
      authorFirstName: firstName(order.contact.name),
      rating: rating as 1 | 2 | 3 | 4 | 5,
      comment,
      createdAt: nowIso(),
      verified: true,
      bonusPointsAwarded: REVIEW_BONUS_POINTS,
    };
    db.reviews.unshift(review);

    // Award +100 SEATOO Points to matching guest account
    const user = db.users.find((u) => samePhone(u.phone, order.contact.phone));
    if (user) user.points = (user.points || 0) + REVIEW_BONUS_POINTS;

    return { ok: true, review, bonusPointsAwarded: REVIEW_BONUS_POINTS } as const;
  });
}

function icalDate(iso: string): string {
  return iso.replace(/-/g, "");
}

function icalEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/**
 * Generates an RFC 5545 `.ics` iCalendar feed of confirmed Stay bookings for a partner resort
 * so their PMS / Channel Manager (Cloudbeds, SiteMinder, Little Hotelier) can block dates automatically.
 */
export async function buildResortIcalFeed(resortSlug: string): Promise<string> {
  const db = await readDb();
  const staySlug = `stay-${resortSlug}`;
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SEATOO//Island Super-Marketplace v10.1//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:SEATOO Stays — ${icalEscape(resortSlug)}`,
  ];

  const stamp = nowIso()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");

  for (const order of db.orders) {
    if (order.status !== "confirmed") continue;
    for (const v of order.vouchers) {
      if (v.kind !== "stay" || v.status === "cancelled") continue;
      if (v.itemSlug !== staySlug && v.itemSlug !== resortSlug) continue;
      const nights = Math.max(1, v.unit === "night" ? v.pax : 1);
      const dtStart = icalDate(v.date);
      const dtEnd = icalDate(addDays(v.date, nights));
      lines.push(
        "BEGIN:VEVENT",
        `UID:${v.voucherCode}@seatoo.co`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${dtStart}`,
        `DTEND;VALUE=DATE:${dtEnd}`,
        `SUMMARY:${icalEscape(`SEATOO Reserved (${v.voucherCode})`)}`,
        `DESCRIPTION:${icalEscape(`SEATOO Marketplace Stay · Order ${order.code} · Status: ${v.status}`)}`,
        "STATUS:CONFIRMED",
        "END:VEVENT",
      );
    }
  }

  lines.push("END:VCALENDAR", "");
  return lines.join("\r\n");
}
