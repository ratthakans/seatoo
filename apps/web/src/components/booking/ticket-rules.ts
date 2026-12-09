/**
 * A2: what the ticket page (`/booking/[code]`) sends and shows. No business rules: the API decides who may do
 * what (`needs_help` with the code alone on the trip day, `met_driver` / return boat with proof) and what is refunded.
 * These helpers only pick the request body and the words. Tested in ticket-rules.test.ts.
 */
import { toneOf } from "@seatoo/design-tokens";
import { thb } from "@seatoo/domain/format";
import type { Lang } from "@seatoo/domain/types";
import { errorText, type GuestBooking } from "./concierge-api";

export type GateFeedback = "met_driver" | "needs_help";

/**
 * Body for `POST /bookings/{code}/gate-feedback`.
 * - `needs_help` ("can't find my driver"): the key when we have it, otherwise nothing extra — never ask for a phone first.
 * - `met_driver`: the key, or the phone the guest typed. `null` = we have neither, ask for the phone.
 */
export function gateFeedbackBody(
  feedback: GateFeedback,
  proof: { key?: string; phone?: string },
): { feedback: GateFeedback; key?: string; phone?: string } | null {
  if (proof.key) return { feedback, key: proof.key };
  if (feedback === "needs_help") return { feedback };
  const phone = proof.phone?.trim();
  return phone ? { feedback, phone } : null;
}

/**
 * The masked (public) view hides the contact phone as `•••• 78`. An action answer is masked unless the API
 * saw the owner — never let a masked answer replace a full booking on screen.
 */
export function looksMasked(b: Pick<GuestBooking, "contact">): boolean {
  return (b.contact?.phone ?? "").includes("•");
}

export type NoticeTone = "warn" | "danger";

export interface TicketNotice {
  kind: "duplicate" | "late_paid" | "too_late_today" | "refund_due" | "cancelled_too_late";
  title: string;
  body: string;
  /** Colour from `@seatoo/design-tokens` (`toneOf`) — no hard-coded amber. */
  color: string;
}

/**
 * Refund / cancellation banner at the top of the ticket (A2), from `payment.refundReason` + `refundDueThb`
 * and `cancelReason: too_late_today`. Null when there is nothing to tell the guest.
 */
export function ticketNotice(b: Pick<GuestBooking, "status" | "cancelReason" | "payment">, lang: Lang): TicketNotice | null {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const p = b.payment;
  const cancelled = toneOf("booking", "cancelled");
  if (p?.refundDue) {
    const amount = typeof p.refundDueThb === "number" && p.refundDueThb > 0 ? thb(p.refundDueThb) : "";
    if (p.refundReason === "duplicate") {
      return {
        kind: "duplicate",
        // the trip is still on: a warning, not an error
        color: toneOf("booking", "pending_payment"),
        title: t("คุณชำระเงินซ้ำ 2 ครั้ง", "You paid twice"),
        body: amount
          ? t(
              `คุณชำระเงินซ้ำ 2 ครั้ง ทริปของคุณยังอยู่ตามเดิม เราจะคืนเงิน ${amount} ให้คุณ`,
              `You paid twice — your trip is still on. We'll refund ${amount}.`,
            )
          : t(
              "คุณชำระเงินซ้ำ 2 ครั้ง ทริปของคุณยังอยู่ตามเดิม เราจะคืนเงินส่วนที่ซ้ำให้คุณ",
              "You paid twice — your trip is still on. We'll refund the extra payment.",
            ),
      };
    }
    if (p.refundReason === "late_paid" || p.refundReason === "too_late_today") {
      const why =
        p.refundReason === "late_paid"
          ? t("ชำระเงินหลังหมดเวลากันที่นั่ง", "paid after the hold ended")
          : t("ชำระเงินช้าเกินกว่าจะจัดรถตู้ของวันนี้ได้ทัน", "too late to arrange today's van");
      return {
        kind: p.refundReason,
        color: cancelled,
        title: t("การจองนี้ถูกยกเลิก", "This booking was cancelled"),
        body: amount
          ? t(
              `การจองนี้ถูกยกเลิก (${why}) เราจะคืนเงิน ${amount} ให้คุณเต็มจำนวน`,
              `This booking was cancelled (${why}). We'll refund ${amount} in full.`,
            )
          : t(`การจองนี้ถูกยกเลิก (${why}) เราจะคืนเงินให้คุณเต็มจำนวน`, `This booking was cancelled (${why}). We'll refund you in full.`),
      };
    }
    return {
      kind: "refund_due",
      color: toneOf("booking", "pending_payment"),
      title: t("เรากำลังคืนเงินให้คุณ", "A refund is on its way"),
      body: t(
        "การจองนี้มียอดเงินที่เราต้องคืนให้คุณ ทีม SEATOO จะติดต่อคุณเรื่องการคืนเงิน ไม่ต้องทำอะไรเพิ่ม",
        "We owe you money back for this booking. The SEATOO team will contact you about the refund — you don't need to do anything.",
      ),
    };
  }
  if (b.status === "cancelled" && b.cancelReason === "too_late_today") {
    return {
      kind: "cancelled_too_late",
      color: cancelled,
      title: t("การจองนี้ถูกยกเลิก", "This booking was cancelled"),
      body: t(
        "ชำระเงินช้าเกินกว่าจะจัดรถตู้ของวันนี้ได้ทัน ดูสถานะการคืนเงินได้ด้านล่าง",
        "It was paid too late to arrange today's van. See the refund status below.",
      ),
    };
  }
  return null;
}

/** How long the pay buttons stay disabled after `pay_in_progress` before the guest may try again. */
export const PAY_RETRY_MS = 3000;

/** Pay error → the words, an optional "how to prove it's you" hint, and how long to keep the buttons disabled. */
export function payErrorView(code: string, lang: Lang): { text: string; signInHint: boolean; retryAfterMs: number } {
  return {
    text: errorText(code, lang),
    signInHint: code === "owner_only",
    retryAfterMs: code === "pay_in_progress" ? PAY_RETRY_MS : 0,
  };
}
