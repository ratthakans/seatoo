/**
 * SEATOO v10.1 — Unified Marketplace Orders store & payment confirmation (Server-only).
 * Supports multi-item Trip Cart checkout (Transfers + Stays + Sea Activities) in a single Stripe/PromptPay
 * payment, issuing Color-Coded Offline QR Vouchers + Tomorrow's Briefing upon confirmation.
 */
import { samePhone } from "@seatoo/domain/phone";
import { buildVouchersForOrder, evaluateCart, type CartLineInput, type MarketplaceOrder } from "@seatoo/domain/orders";
import type { PassengerManifestEntry } from "@seatoo/domain/types";
import { code, mutateDb, nowIso, readDb } from "./db";

export interface CreateOrderInput {
  items: CartLineInput[];
  contact: {
    name: string;
    phone: string;
    email?: string;
  };
  passengers?: PassengerManifestEntry[];
  whiteLabelResort?: string;
}

export async function createOrder(input: CreateOrderInput): Promise<{ ok: true; order: MarketplaceOrder } | { ok: false; error: string }> {
  const name = input.contact?.name?.trim();
  const phone = input.contact?.phone?.trim();
  if (!name || name.length < 2) return { ok: false, error: "invalid_name" };
  if (!phone || phone.replace(/\D/g, "").length < 8) return { ok: false, error: "invalid_phone" };
  if (!Array.isArray(input.items) || input.items.length === 0) return { ok: false, error: "empty_cart" };

  const evaluated = evaluateCart(input.items);
  if (evaluated.lines.length === 0) return { ok: false, error: "invalid_items" };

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

  const order = await mutateDb<MarketplaceOrder>((db) => {
    let orderCode = code("SO-", 6);
    while (db.orders.some((o) => o.code === orderCode)) orderCode = code("SO-", 6);
    const created: MarketplaceOrder = {
      code: orderCode,
      status: "pending_payment",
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
        totalThb: evaluated.totalThb,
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
    order.vouchers = buildVouchersForOrder(order.code, order.items);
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
