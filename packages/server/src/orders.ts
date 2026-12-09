/**
 * SEATOO v10.1 — Unified Marketplace Orders store & payment confirmation (Server-only).
 * Supports multi-item Trip Cart checkout (Transfers + Stays + Sea Activities) in a single Stripe/PromptPay
 * payment, issuing Color-Coded Offline QR Vouchers + Tomorrow's Briefing upon confirmation.
 */
import { samePhone } from "@seatoo/domain/phone";
import { maskId } from "./redact";
import { calculatePointsEarned, calculatePointsRedemption, POINTS_REDEMPTION_ENABLED } from "@seatoo/domain/loyalty";
import { ROUTES } from "@seatoo/domain/routes";
import {
  buildVouchersForOrder,
  evaluateCart,
  type CartLineInput,
  type MarketplaceOrder,
  type OperatorRunStatus,
  type OrderVoucher,
} from "@seatoo/domain/orders";
import { buildMarketplaceManifestCsv, buildPayoutLedger, evaluateRequestSlaAlerts } from "@seatoo/domain/settlement";
import type { LText, PassengerManifestEntry } from "@seatoo/domain/types";
import { code, mutateDb, nowIso, readDb, today } from "./db";
import { addDays } from "@seatoo/domain/clock";

export interface CreateOrderInput {
  items: CartLineInput[];
  contact: {
    name: string;
    phone: string;
    email?: string;
  };
  passengers?: PassengerManifestEntry[];
  whiteLabelResort?: string;
  /** Optional SEATOO Points to redeem (validated server-side against user balance & 10% cap). */
  redeemPoints?: number;
  userId?: string;
  /** Optional client idempotency key (P-27) so retries never create duplicate orders. */
  idempotencyKey?: string;
}

export interface CreateOrderOptions {
  /** Default: only `BOOKABLE_SLUGS`. Tests use this to simulate signed partners. */
  isBookable?: (slug: string) => boolean;
  /** Default: `POINTS_REDEMPTION_ENABLED` (off until Gate 2). */
  pointsRedemption?: boolean;
}

export async function createOrder(
  input: CreateOrderInput,
  opts: CreateOrderOptions = {},
): Promise<{ ok: true; order: MarketplaceOrder } | { ok: false; error: string; notBookable?: string[] }> {
  const name = input.contact?.name?.trim();
  const phone = input.contact?.phone?.trim();
  if (!name || name.length < 2) return { ok: false, error: "invalid_name" };
  if (!phone || phone.replace(/\D/g, "").length < 8) return { ok: false, error: "invalid_phone" };
  if (!Array.isArray(input.items) || input.items.length === 0) return { ok: false, error: "empty_cart" };

  const evaluated = evaluateCart(input.items, { isBookable: opts.isBookable });
  if (evaluated.notBookable.length > 0) return { ok: false, error: "item_not_bookable", notBookable: evaluated.notBookable };
  if (evaluated.lines.length === 0) return { ok: false, error: "invalid_items" };
  // The core transfer (airport → pier → island) is sold only through the concierge booking
  // (/api/v1/bookings): flight check, 4-seat quota, dispatch, manifest and guarantee live there.
  const transfers = evaluated.lines.filter((l) => l.kind === "transfer").map((l) => l.itemSlug);
  if (transfers.length > 0) return { ok: false, error: "use_booking_flow", notBookable: [...new Set(transfers)] };

  const now = nowIso();
  const passengers: PassengerManifestEntry[] = Array.isArray(input.passengers)
    ? input.passengers
        .filter((p) => p && typeof p.fullName === "string" && p.fullName.trim().length > 0)
        .map((p) => ({
          fullName: p.fullName.trim(),
          idNumber: (p.idNumber ?? "").trim(),
          nationality: p.nationality === "TH" ? "TH" : "INTL",
        }))
    : [];

  const whiteLabelResort = input.whiteLabelResort?.trim() || evaluated.lines.find((l) => l.whiteLabelResort)?.whiteLabelResort;

  const idemKey = typeof input.idempotencyKey === "string" ? input.idempotencyKey.trim().slice(0, 128) || undefined : undefined;
  const order = await mutateDb<MarketplaceOrder>((db) => {
    if (idemKey) {
      const existing = db.orders.find((o) => o.idempotencyKey === idemKey && o.status !== "cancelled");
      if (existing) return existing;
    }
    let orderCode = code("SO-", 6);
    while (db.orders.some((o) => o.code === orderCode)) orderCode = code("SO-", 6);

    // Only authenticated sessions (`input.userId`) may redeem SEATOO Points,
    // and points already reserved by recent (< 30 min) pending orders cannot be double-spent.
    const user = input.userId ? db.users.find((u) => u.id === input.userId) : undefined;
    const thirtyMinAgo = Date.now() - 30 * 60 * 1000;
    const reservedPoints = user
      ? db.orders
          .filter(
            (o) => o.status === "pending_payment" && samePhone(o.contact.phone, user.phone) && Date.parse(o.createdAt) >= thirtyMinAgo,
          )
          .reduce((sum, o) => sum + (o.pricing.pointsRedeemed ?? 0), 0)
      : 0;
    const availablePoints = user ? Math.max(0, (user.points || 0) - reservedPoints) : 0;
    const redemption =
      (opts.pointsRedemption ?? POINTS_REDEMPTION_ENABLED) && user && (input.redeemPoints ?? 0) > 0 && availablePoints > 0
        ? calculatePointsRedemption(input.redeemPoints!, availablePoints, evaluated.totalThb)
        : { pointsUsed: 0, discountThb: 0 };
    const finalTotal = Math.max(0, evaluated.totalThb - redemption.discountThb);

    const created: MarketplaceOrder = {
      code: orderCode,
      status: "pending_payment",
      ...(idemKey ? { idempotencyKey: idemKey } : {}),
      createdAt: now,
      updatedAt: now,
      contact: {
        name,
        phone,
        email: input.contact.email?.trim() || undefined,
      },
      passengers,
      items: evaluated.lines,
      vouchers: [],
      pricing: {
        subtotalThb: evaluated.subtotalThb,
        bundleDiscountRate: evaluated.bundleDiscountRate,
        bundleDiscountThb: evaluated.bundleDiscountThb,
        ...(redemption.pointsUsed > 0 ? { pointsRedeemed: redemption.pointsUsed, pointsDiscountThb: redemption.discountThb } : {}),
        totalThb: finalTotal,
      },
      parkPassDedup: evaluated.parkPassDedup,
      conflicts: evaluated.conflicts,
      confirmationMode: evaluated.confirmationMode,
      whiteLabelResort,
    };
    db.orders.unshift(created);
    return created;
  });

  return { ok: true, order };
}

export async function getOrder(orderCode: string): Promise<MarketplaceOrder | null> {
  const c = orderCode.trim().toUpperCase();
  const db = await readDb();
  return db.orders.find((o) => o.code === c) ?? null;
}

/**
 * Strips operator-only `magicToken` from public guest order responses so guests cannot self-redeem
 * vouchers or unlock Operator Escrow T+1 payouts prematurely.
 */
export function redactOrderForGuest(order: MarketplaceOrder): MarketplaceOrder {
  const { idempotencyKey: _idem, ...rest } = order;
  void _idem;
  return {
    ...rest,
    // R-6: anyone with the order code can open this, so ID numbers are masked like bookings.
    passengers: order.passengers.map((p) => ({ ...p, idNumber: maskId(p.idNumber) })),
    vouchers: order.vouchers.map((v) => {
      const { magicToken: _omitted, ...safe } = v;
      void _omitted;
      return safe;
    }),
  };
}

export async function listOrdersForPhone(phone: string): Promise<MarketplaceOrder[]> {
  const db = await readDb();
  return db.orders.filter((o) => samePhone(o.contact.phone, phone));
}

export async function attachOrderCharge(
  orderCode: string,
  method: "card" | "promptpay",
  chargeId: string,
): Promise<MarketplaceOrder | null> {
  const c = orderCode.trim().toUpperCase();
  return mutateDb((db) => {
    const order = db.orders.find((o) => o.code === c);
    if (!order) return null;
    order.payment = { method, provider: "stripe", chargeId };
    order.updatedAt = nowIso();
    return order;
  });
}

export async function markOrderPaid(
  orderCode: string,
  method: "card" | "promptpay",
  chargeId?: string,
  email?: string,
): Promise<MarketplaceOrder | null> {
  const c = orderCode.trim().toUpperCase();
  return mutateDb((db) => {
    const order = db.orders.find((o) => o.code === c);
    if (!order) return null;
    const now = nowIso();
    if (order.status === "confirmed" && order.vouchers.length > 0) return order;
    order.status = "confirmed";
    order.paidAt = now;
    order.updatedAt = now;
    if (email && !order.contact.email) order.contact.email = email;
    order.payment = {
      method,
      provider: chargeId ? "stripe" : "sandbox",
      chargeId: chargeId ?? `sbx_${c}`,
      paidAt: now,
    };
    order.vouchers = buildVouchersForOrder(order.code, order.items).map((v) => ({
      ...v,
      magicToken: code("op_", 24),
      operatorStatus: "pending_ack" as OperatorRunStatus,
    }));

    // Credit SEATOO Points earned (+ deduct redeemed points) on matching guest account
    const earned = calculatePointsEarned(order.pricing.totalThb);
    order.pointsEarned = earned;
    const guestUser = db.users.find((u) => samePhone(u.phone, order.contact.phone));
    if (guestUser) {
      const redeemed = order.pricing.pointsRedeemed ?? 0;
      guestUser.points = Math.max(0, (guestUser.points || 0) - redeemed) + earned;
    }

    return order;
  });
}

/** 1-tap Weather Promise date reschedule on an issued voucher. */
export async function rescheduleOrderVoucher(
  orderCode: string,
  voucherCode: string,
  newDate: string,
): Promise<{ ok: true; order: MarketplaceOrder } | { ok: false; error: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) return { ok: false, error: "invalid_date" };
  const c = orderCode.trim().toUpperCase();
  const vc = voucherCode.trim().toUpperCase();
  const updated = await mutateDb((db) => {
    const order = db.orders.find((o) => o.code === c);
    if (!order || order.status !== "confirmed") return null;
    const voucher = order.vouchers.find((v) => v.voucherCode === vc && v.status === "issued");
    if (!voucher) return null;
    voucher.date = newDate;
    const line = order.items.find((l) => l.id === voucher.lineId);
    if (line) line.date = newDate;
    order.updatedAt = nowIso();
    return order;
  });
  if (!updated) return { ok: false, error: "not_found" };
  return { ok: true, order: updated };
}

export interface OpsVoucherRow {
  orderCode: string;
  voucherCode: string;
  kind: OrderVoucher["kind"];
  color: OrderVoucher["color"];
  status: OrderVoucher["status"];
  operatorStatus: OperatorRunStatus;
  title: LText;
  optionName: LText;
  date: string;
  pax: number;
  guestName: string;
  meetingPoint: LText;
  meetingTime: string;
  lineTotalThb: number;
  magicToken?: string;
  redeemedAt?: string;
  redeemedBy?: string;
}

/**
 * Lists confirmed Marketplace Vouchers for Partner App / Backoffice (optional YYYY-MM-DD filter).
 * R-19: the operator `magicToken` releases money, so only admin lists get it.
 */
export async function listOpsVouchers(date?: string, opts: { withTokens?: boolean } = {}): Promise<OpsVoucherRow[]> {
  const db = await readDb();
  const rows: OpsVoucherRow[] = [];
  for (const order of db.orders) {
    if (order.status !== "confirmed") continue;
    for (const v of order.vouchers) {
      if (date && v.date !== date) continue;
      rows.push({
        orderCode: order.code,
        voucherCode: v.voucherCode,
        kind: v.kind,
        color: v.color,
        status: v.status,
        operatorStatus: v.operatorStatus ?? (v.status === "redeemed" ? "completed" : "pending_ack"),
        title: v.title,
        optionName: v.optionName,
        date: v.date,
        pax: v.pax,
        guestName: order.contact.name,
        meetingPoint: v.meetingPoint,
        meetingTime: v.briefing.meetingTime,
        lineTotalThb: v.lineTotalThb,
        magicToken: opts.withTokens ? v.magicToken : undefined,
        redeemedAt: v.redeemedAt,
        redeemedBy: v.redeemedBy,
      });
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.voucherCode.localeCompare(b.voucherCode));
}

/**
 * Redeems a Color-Coded QR Voucher (`REDEEMED ✓`) — unlocks Operator Escrow T+1 Payout immediately.
 * Idempotent: scanning the same QR twice returns `alreadyRedeemed: true`.
 */
export async function redeemVoucher(
  voucherCode: string,
  actorName: string,
): Promise<
  | { ok: true; alreadyRedeemed: boolean; voucher: OrderVoucher; orderCode: string; guestName: string }
  | { ok: false; error: "not_found" | "cancelled" }
> {
  const vc = voucherCode.trim().toUpperCase();
  return mutateDb((db) => {
    for (const order of db.orders) {
      if (order.status !== "confirmed") continue;
      const v = order.vouchers.find((x) => x.voucherCode === vc);
      if (!v) continue;
      if (v.status === "cancelled") return { ok: false, error: "cancelled" } as const;
      if (v.status === "redeemed") {
        return { ok: true, alreadyRedeemed: true, voucher: v, orderCode: order.code, guestName: order.contact.name } as const;
      }
      const now = nowIso();
      v.status = "redeemed";
      v.operatorStatus = "completed";
      v.redeemedAt = now;
      v.redeemedBy = actorName.trim() || "SEATOO Partner";
      order.updatedAt = now;
      return { ok: true, alreadyRedeemed: false, voucher: v, orderCode: order.code, guestName: order.contact.name } as const;
    }
    return { ok: false, error: "not_found" } as const;
  });
}

export interface OperatorMagicView {
  voucherCode: string;
  orderCode: string;
  kind: OrderVoucher["kind"];
  color: OrderVoucher["color"];
  status: OrderVoucher["status"];
  operatorStatus: OperatorRunStatus;
  title: LText;
  optionName: LText;
  date: string;
  pax: number;
  /** PDPA-minimized: lead guest first name only (zero phone, IDs, or financials). */
  guestFirstName: string;
  meetingPoint: LText;
  meetingTime: string;
  operatorAcceptedAt?: string;
  pickedUpAt?: string;
  redeemedAt?: string;
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "Guest";
}

/** R-19: an operator link works until 2 days after the trip; redeem only on the day (±1) and never for cancelled vouchers. */
export function operatorLinkExpired(voucherDate: string, now = today()) {
  return now > addDays(voucherDate, 2);
}

export async function getOperatorMagicRun(magicToken: string): Promise<OperatorMagicView | "expired" | null> {
  const tok = magicToken.trim();
  if (tok.length < 12) return null;
  const db = await readDb();
  for (const order of db.orders) {
    if (order.status !== "confirmed") continue;
    const v = order.vouchers.find((x) => x.magicToken === tok);
    if (!v) continue;
    if (operatorLinkExpired(v.date)) return "expired";
    return {
      voucherCode: v.voucherCode,
      orderCode: order.code,
      kind: v.kind,
      color: v.color,
      status: v.status,
      operatorStatus: v.operatorStatus ?? (v.status === "redeemed" ? "completed" : "pending_ack"),
      title: v.title,
      optionName: v.optionName,
      date: v.date,
      pax: v.pax,
      guestFirstName: firstName(order.contact.name),
      meetingPoint: v.meetingPoint,
      meetingTime: v.briefing.meetingTime,
      operatorAcceptedAt: v.operatorAcceptedAt,
      pickedUpAt: v.pickedUpAt,
      redeemedAt: v.redeemedAt,
    };
  }
  return null;
}

/** 1-tap LINE Magic Link action for local boat captains / operators (no login friction). */
export async function updateOperatorMagicRun(
  magicToken: string,
  action: "accept" | "picked_up" | "redeem",
): Promise<{ ok: true; run: OperatorMagicView } | { ok: false; error: "not_found" | "link_expired" | "voucher_not_redeemable" }> {
  const tok = magicToken.trim();
  if (tok.length < 12) return { ok: false, error: "not_found" };
  let refused: "link_expired" | "voucher_not_redeemable" | null = null;
  const updated = await mutateDb<OperatorMagicView | null>((db) => {
    for (const order of db.orders) {
      if (order.status !== "confirmed") continue;
      const v = order.vouchers.find((x) => x.magicToken === tok);
      if (!v) continue;
      if (operatorLinkExpired(v.date)) {
        refused = "link_expired";
        return null;
      }
      const t = today();
      if (v.status === "cancelled" || (action === "redeem" && (t < addDays(v.date, -1) || t > addDays(v.date, 1)))) {
        refused = "voucher_not_redeemable";
        return null;
      }
      const now = nowIso();
      if (action === "accept") {
        v.operatorStatus = v.operatorStatus === "completed" ? "completed" : "accepted";
        v.operatorAcceptedAt = v.operatorAcceptedAt ?? now;
      } else if (action === "picked_up") {
        v.operatorStatus = v.operatorStatus === "completed" ? "completed" : "picked_up";
        v.operatorAcceptedAt = v.operatorAcceptedAt ?? now;
        v.pickedUpAt = v.pickedUpAt ?? now;
      } else if (action === "redeem") {
        v.operatorStatus = "completed";
        v.operatorAcceptedAt = v.operatorAcceptedAt ?? now;
        v.pickedUpAt = v.pickedUpAt ?? now;
        v.status = "redeemed";
        v.redeemedAt = v.redeemedAt ?? now;
        v.redeemedBy = v.redeemedBy ?? "Captain Magic Link";
      }
      order.updatedAt = now;
      return {
        voucherCode: v.voucherCode,
        orderCode: order.code,
        kind: v.kind,
        color: v.color,
        status: v.status,
        operatorStatus: v.operatorStatus ?? "pending_ack",
        title: v.title,
        optionName: v.optionName,
        date: v.date,
        pax: v.pax,
        guestFirstName: firstName(order.contact.name),
        meetingPoint: v.meetingPoint,
        meetingTime: v.briefing.meetingTime,
        operatorAcceptedAt: v.operatorAcceptedAt,
        pickedUpAt: v.pickedUpAt,
        redeemedAt: v.redeemedAt,
      };
    }
    return null;
  });
  if (!updated) return { ok: false, error: refused ?? "not_found" };
  return { ok: true, run: updated };
}

export interface Wave2IslandInsight {
  routeId: string;
  islandTh: string;
  islandEn: string;
  provinceEn: string;
  wave?: number;
  status: string;
  signups: number;
  launchTarget: number;
  readinessPct: number;
}

/** Backoffice Ops Marketplace overview: Orders, Financial Payouts Ledger, SLA Alerts, Wave 2 Waitlist Insights & Manifest CSV. */
export async function getOpsMarketplaceDashboard() {
  const db = await readDb();
  const orders = db.orders;
  const ledger = buildPayoutLedger(orders);
  const slaAlerts = evaluateRequestSlaAlerts(orders);
  const manifestCsv = buildMarketplaceManifestCsv(orders);

  const counts = new Map<string, number>();
  for (const w of db.waitlist) counts.set(w.route, (counts.get(w.route) ?? 0) + 1);
  const launchTarget = 50;
  const wave2Insights: Wave2IslandInsight[] = ROUTES.filter((r) => r.status === "soon")
    .map((r) => {
      const signups = counts.get(r.id) ?? 0;
      return {
        routeId: r.id,
        islandTh: r.island.th,
        islandEn: r.island.en,
        provinceEn: r.province.en,
        wave: r.wave,
        status: r.status,
        signups,
        launchTarget,
        readinessPct: Math.min(100, Math.round((signups / launchTarget) * 100)),
      };
    })
    .sort((a, b) => b.signups - a.signups || (a.wave ?? 9) - (b.wave ?? 9));

  return { orders, ledger, slaAlerts, manifestCsv, wave2Insights };
}
