/**
 * Owner decision 2026-12-09 (REVIEW-2026-12-09 · "one tool per role"): the v10 marketplace tools stay
 * hidden until a boat/dive/activity partner is signed (after Validation Gate 2).
 *
 * `false` hides: the Marketplace Ledger tab (payouts, QR redeem, "Export Manifest" CSV), SLA
 * escalations, captain magic links, the duplicate wave-2 panel, and the iCal links in the catalog.
 * Flip to `true` only when the PM says so.
 */
export const SHOW_MARKETPLACE_TABS = false;
