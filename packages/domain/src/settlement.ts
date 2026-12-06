/**
 * SEATOO v10.1 Phase 3 — Partner Unit Economics, Payouts Settlement Ledger,
 * Request SLA 30-Min Auto-Escalation, and TAT / Marine Dept Manifest CSV Export (Domain Layer).
 */
import type { CatalogKind } from "./marketplace";
import type { MarketplaceOrder, OrderVoucher } from "./orders";

/** Target gross margin rates per pillar (PLAN-v10 §4 Net-Rate Pricing). */
export const PILLAR_MARGIN_RATE: Record<CatalogKind, number> = {
  transfer: 0.25,
  activity: 0.22,
  stay: 0.14,
};

/** Thai Withholding Tax (ภ.ง.ด. 3/53) on local boat/van/tour service payouts. */
export const WHT_RATE = 0.03;

/** Resort White-Label affiliate commission on non-stay items booked via `/r/[resort]`. */
export const AFFILIATE_COMMISSION_RATE = 0.05;

export type EscrowStatus = "escrow_locked" | "ready_for_payout" | "cancelled";
export type SlaLevel = "ok" | "reminder_15m" | "ops_escalated_30m";

export interface PayoutLineItem {
  orderCode: string;
  voucherCode: string;
  kind: CatalogKind;
  titleTh: string;
  titleEn: string;
  date: string;
  pax: number;
  guestName: string;
  paymentMethod: "card" | "promptpay";
  voucherStatus: OrderVoucher["status"];
  operatorStatus: NonNullable<OrderVoucher["operatorStatus"]>;
  magicToken?: string;
  grossThb: number;
  stripeFeeThb: number;
  operatorGrossThb: number;
  wht3Thb: number;
  operatorNetPayoutThb: number;
  affiliateCommissionThb: number;
  seatooNetMarginThb: number;
  escrowStatus: EscrowStatus;
  redeemedAt?: string;
  redeemedBy?: string;
}

export interface PayoutLedgerSummary {
  rows: PayoutLineItem[];
  totals: {
    grossThb: number;
    stripeFeeThb: number;
    operatorGrossThb: number;
    wht3Thb: number;
    operatorNetPayoutThb: number;
    affiliateCommissionThb: number;
    seatooNetMarginThb: number;
    escrowLockedThb: number;
    readyForPayoutThb: number;
    redeemedCount: number;
    pendingRedeemCount: number;
  };
}

export interface RequestSlaAlert {
  orderCode: string;
  voucherCode?: string;
  guestName: string;
  titleTh: string;
  titleEn: string;
  date: string;
  elapsedMinutes: number;
  level: SlaLevel;
  magicToken?: string;
}

export function estimateStripeFee(grossThb: number, method: "card" | "promptpay"): number {
  if (grossThb <= 0) return 0;
  if (method === "promptpay") return Math.round(grossThb * 0.0165);
  return Math.round(grossThb * 0.0295 + 10);
}

/**
 * Computes unit-economics settlement breakdown for every voucher across confirmed Marketplace Orders.
 * Escrow T+1 unlocks immediately once the voucher is redeemed (`REDEEMED ✓`) via Partner App or LINE Magic Link.
 */
export function buildPayoutLedger(orders: MarketplaceOrder[]): PayoutLedgerSummary {
  const rows: PayoutLineItem[] = [];

  for (const order of orders) {
    if (order.status !== "confirmed") continue;
    const method = order.payment?.method ?? "promptpay";
    const orderSubtotal = Math.max(1, order.pricing.subtotalThb);
    const discountRatio = order.pricing.bundleDiscountThb / orderSubtotal;

    for (const v of order.vouchers) {
      const grossThb = Math.max(0, Math.round(v.lineTotalThb * (1 - discountRatio)));
      const stripeFeeThb = estimateStripeFee(grossThb, method);
      const marginRate = PILLAR_MARGIN_RATE[v.kind] ?? 0.2;
      const operatorGrossThb = Math.round(v.lineTotalThb * (1 - marginRate));
      const wht3Thb = Math.round(operatorGrossThb * WHT_RATE);
      const operatorNetPayoutThb = Math.max(0, operatorGrossThb - wht3Thb);
      const affiliateCommissionThb = order.whiteLabelResort && v.kind !== "stay" ? Math.round(grossThb * AFFILIATE_COMMISSION_RATE) : 0;
      const seatooNetMarginThb = grossThb - stripeFeeThb - operatorGrossThb - affiliateCommissionThb;

      const escrowStatus: EscrowStatus =
        v.status === "cancelled" ? "cancelled" : v.status === "redeemed" ? "ready_for_payout" : "escrow_locked";

      rows.push({
        orderCode: order.code,
        voucherCode: v.voucherCode,
        kind: v.kind,
        titleTh: v.title.th,
        titleEn: v.title.en,
        date: v.date,
        pax: v.pax,
        guestName: order.contact.name,
        paymentMethod: method,
        voucherStatus: v.status,
        operatorStatus: v.operatorStatus ?? (v.status === "redeemed" ? "completed" : "pending_ack"),
        magicToken: v.magicToken,
        grossThb,
        stripeFeeThb,
        operatorGrossThb,
        wht3Thb,
        operatorNetPayoutThb,
        affiliateCommissionThb,
        seatooNetMarginThb,
        escrowStatus,
        redeemedAt: v.redeemedAt,
        redeemedBy: v.redeemedBy,
      });
    }
  }

  const totals = rows.reduce(
    (acc, r) => {
      acc.grossThb += r.grossThb;
      acc.stripeFeeThb += r.stripeFeeThb;
      acc.operatorGrossThb += r.operatorGrossThb;
      acc.wht3Thb += r.wht3Thb;
      acc.operatorNetPayoutThb += r.operatorNetPayoutThb;
      acc.affiliateCommissionThb += r.affiliateCommissionThb;
      acc.seatooNetMarginThb += r.seatooNetMarginThb;
      if (r.escrowStatus === "escrow_locked") {
        acc.escrowLockedThb += r.operatorNetPayoutThb;
        acc.pendingRedeemCount += 1;
      } else if (r.escrowStatus === "ready_for_payout") {
        acc.readyForPayoutThb += r.operatorNetPayoutThb;
        acc.redeemedCount += 1;
      }
      return acc;
    },
    {
      grossThb: 0,
      stripeFeeThb: 0,
      operatorGrossThb: 0,
      wht3Thb: 0,
      operatorNetPayoutThb: 0,
      affiliateCommissionThb: 0,
      seatooNetMarginThb: 0,
      escrowLockedThb: 0,
      readyForPayoutThb: 0,
      redeemedCount: 0,
      pendingRedeemCount: 0,
    },
  );

  return { rows, totals };
}

/**
 * Evaluates 15-min LINE reminder & 30-min Ops Auto-Escalation SLA for unacknowledged bookings.
 */
export function evaluateRequestSlaAlerts(orders: MarketplaceOrder[], nowMs = Date.now()): RequestSlaAlert[] {
  const alerts: RequestSlaAlert[] = [];

  for (const order of orders) {
    if (order.status !== "confirmed") continue;
    const baseTime = Date.parse(order.paidAt ?? order.createdAt);
    if (!Number.isFinite(baseTime)) continue;
    const elapsedMinutes = Math.max(0, Math.floor((nowMs - baseTime) / 60_000));

    for (const v of order.vouchers) {
      if (v.status !== "issued") continue;
      const opState = v.operatorStatus ?? "pending_ack";
      if (opState !== "pending_ack") continue;
      // Trigger SLA alert on request-confirmation orders, or any stay/activity awaiting captain ack > 15m
      const needsAck = order.confirmationMode === "request" || v.kind === "activity" || v.kind === "stay";
      if (!needsAck || elapsedMinutes < 15) continue;

      const level: SlaLevel = elapsedMinutes >= 30 ? "ops_escalated_30m" : "reminder_15m";
      alerts.push({
        orderCode: order.code,
        voucherCode: v.voucherCode,
        guestName: order.contact.name,
        titleTh: v.title.th,
        titleEn: v.title.en,
        date: v.date,
        elapsedMinutes,
        level,
        magicToken: v.magicToken,
      });
    }
  }

  return alerts.sort((a, b) => b.elapsedMinutes - a.elapsedMinutes);
}

function csvCell(v: string | number): string {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Builds Marine Department & TAT Tourist Accident Insurance Manifest CSV from confirmed orders. */
export function buildMarketplaceManifestCsv(orders: MarketplaceOrder[]): string {
  const header = [
    "OrderCode",
    "VoucherCode",
    "Category",
    "Date",
    "Service",
    "Pax",
    "PassengerName",
    "PassportOrID",
    "Nationality",
    "ContactPhone",
    "VoucherStatus",
  ];
  const lines = [header.join(",")];

  for (const order of orders) {
    if (order.status !== "confirmed") continue;
    const paxList =
      order.passengers.length > 0 ? order.passengers : [{ fullName: order.contact.name, idNumber: "", nationality: "INTL" as const }];

    for (const v of order.vouchers) {
      for (const p of paxList) {
        lines.push(
          [
            order.code,
            v.voucherCode,
            v.kind,
            v.date,
            v.title.en,
            v.pax,
            p.fullName,
            p.idNumber,
            p.nationality,
            order.contact.phone,
            v.status,
          ]
            .map(csvCell)
            .join(","),
        );
      }
    }
  }

  return `\uFEFF${lines.join("\n")}`;
}
