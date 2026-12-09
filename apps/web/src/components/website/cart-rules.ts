/**
 * GL-2 / GL-3 rules for the Trip Cart page (tested in cart-rules.test.ts). The domain decides what is bookable
 * and what the bundle discount is; these helpers only decide what the cart shows.
 */
import { findCatalogItem, MARKETPLACE_CATALOG, type CatalogItem } from "@seatoo/domain/marketplace";
import type { CartLineInput } from "@seatoo/domain/orders";

/**
 * Lines that can't be paid for (unknown items count as not bookable). `rejected` = the `notBookable` slugs from a
 * 409 `item_not_bookable` — the server has the final say, so those lines are flagged even if the local catalog disagrees.
 */
export function staleCartItems(
  items: CartLineInput[],
  rejected: readonly string[] = [],
): { input: CartLineInput; item: CatalogItem | undefined }[] {
  return items
    .map((input) => ({ input, item: findCatalogItem(input.itemSlug) }))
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

/** Upsell buttons may only add items guests can pay for. */
export function upsellIfBookable(slug: string): CatalogItem | undefined {
  const item = findCatalogItem(slug);
  return item && item.bookable === true ? item : undefined;
}
