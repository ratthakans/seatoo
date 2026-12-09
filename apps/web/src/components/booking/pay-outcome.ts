import type { Lang } from "@seatoo/domain/types";
import { errorText, type PayResult } from "./concierge-api";

/** What the pay screen does with a `POST /api/v1/bookings/{code}/pay` response (W-8, Stripe Checkout). */
export type PayOutcome =
  | { kind: "paid" } // sandbox: the API already confirmed the booking → reload it
  | { kind: "redirect"; url: string } // live: send the browser to Stripe's hosted Checkout page
  | { kind: "failed"; message: string | null }; // Stripe refused, or no usable checkoutUrl

/** Only ever leave the site for an absolute http(s) URL handed back by our own API. */
function safeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function payOutcome(r: PayResult): PayOutcome {
  if (r.status === "successful") return { kind: "paid" };
  const url = r.status === "pending" ? safeUrl(r.checkoutUrl) : null;
  if (url) return { kind: "redirect", url };
  return { kind: "failed", message: r.failureMessage?.trim() || null };
}

/** `failureMessage` values the API sends as a code (R-22) — shown with the design-token words. */
const FAILURE_CODES = new Set(["previous_checkout_open"]);

/**
 * Words for a failed pay attempt. Known codes (e.g. `previous_checkout_open`: another Stripe page for this
 * booking is still open) → `errorText()`. Anything else is Stripe's own sentence; nothing → generic token text.
 */
export function payFailureText(message: string | null, lang: Lang): string {
  if (!message) return errorText("payments_unavailable", lang);
  if (FAILURE_CODES.has(message)) return errorText(message, lang);
  return message;
}
