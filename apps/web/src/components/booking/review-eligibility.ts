/**
 * R-8: a guest can review a pass only after it was used (scanned → `redeemed`).
 * The server enforces this too; this only decides whether the form is shown.
 */
export function canReviewVoucher(v: { status: string }): boolean {
  return v.status === "redeemed";
}
