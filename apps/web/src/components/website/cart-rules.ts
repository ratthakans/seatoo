/**
 * GL-2 / GL-3 rules for the Trip Cart page (tested in cart-rules.test.ts). The domain decides what is bookable
 * and what the bundle discount is; these helpers only decide what the cart shows.
 */
import { findGuestCatalogItem, MARKETPLACE_CATALOG, type CatalogItem } from "@seatoo/domain/marketplace";
import type { CartLineInput } from "@seatoo/domain/orders";

/**
 * Lines that can't be paid for (unknown items count as not bookable). `rejected` = the `notBookable` slugs from a
 * 409 `item_not_bookable` — the server has the final say, so those lines are flagged even if the local catalog disagrees.
 * A2 / R-24: items come from the guest view (`findGuestCatalogItem`), so an unsigned stay is `undefined` here — and the
 * cart shows stale lines as "no longer available" with no name or price at all.
 */
export function staleCartItems(
  items: CartLineInput[],
  rejected: readonly string[] = [],
): { input: CartLineInput; item: CatalogItem | undefined }[] {
  return items
    .map((input) => ({ input, item: findGuestCatalogItem(input.itemSlug) }))
    .filter(({ input, item }) => !item || item.bookable !== true || rejected.includes(input.itemSlug));
}

/** Reads `notBookable` from a 409 body; anything malformed → []. */
export function rejectedSlugs(body: unknown): string[] {
  const list = (body as { notBookable?: unknown } | null)?.notBookable;
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
}

/** True when a guest can pay for at least one stay or sea trip — the only items the bundle discount applies to. */
export function hasBookablePartnerItems(catalog: CatalogItem[] = MARKETPLACE_CATALOG): boolean {
  return catalog.some((x) => x.kind !== "transfer" && x.bookable === true);
}

/** Only nudge "add X to unlock a bundle discount" when X can actually be bought (GL-3). */
export function showBundleUpsell(hint: unknown, catalog: CatalogItem[] = MARKETPLACE_CATALOG): boolean {
  return Boolean(hint) && hasBookablePartnerItems(catalog);
}

/** Upsell buttons may only add items guests can pay for in the cart (never the transfer — that's `/book`, R-1). */
export function upsellIfBookable(slug: string): CatalogItem | undefined {
  const item = findGuestCatalogItem(slug);
  return item && item.bookable === true && item.kind !== "transfer" ? item : undefined;
}

/**
 * R-1: the core transfer (airport → pier → island) is sold only through the booking page (`/book` →
 * `/booking/[code]`), never through the cart — the server answers 409 `use_booking_flow`. `useBookingFlow` = the
 * `notBookable` slugs of that 409, so the server keeps the final say even if the local catalog disagrees.
 */
export function bookingFlowCartItems(
  items: CartLineInput[],
  useBookingFlow: readonly string[] = [],
): { input: CartLineInput; item: CatalogItem | undefined }[] {
  return items
    .map((input) => ({ input, item: findGuestCatalogItem(input.itemSlug) }))
    .filter(({ input, item }) => item?.kind === "transfer" || useBookingFlow.includes(input.itemSlug));
}

/**
 * Splits a saved cart into what goes to `POST /api/v1/orders` (`payable`), what must be booked on `/book`
 * (`bookingFlow`) and what can't be booked online (`stale`). Every line lands in exactly one group.
 */
export function splitCart(
  items: CartLineInput[],
  server: { notBookable?: readonly string[]; useBookingFlow?: readonly string[] } = {},
): {
  payable: CartLineInput[];
  bookingFlow: { input: CartLineInput; item: CatalogItem | undefined }[];
  stale: { input: CartLineInput; item: CatalogItem | undefined }[];
} {
  const bookingFlow = bookingFlowCartItems(items, server.useBookingFlow);
  const flowSet = new Set(bookingFlow.map((x) => x.input));
  const stale = staleCartItems(items, server.notBookable).filter((x) => !flowSet.has(x.input));
  const staleSet = new Set(stale.map((x) => x.input));
  return { payable: items.filter((x) => !flowSet.has(x) && !staleSet.has(x)), bookingFlow, stale };
}
