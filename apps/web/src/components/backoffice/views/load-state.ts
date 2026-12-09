/**
 * R-12 · One rule for every Backoffice panel that loads data: a failed load is shown as an error,
 * never as ฿0 / "0 bookings" / "All on track". These helpers are pure so they can be unit-tested.
 */

export type LoadState = "loading" | "error" | "ready";

/**
 * - error (with or without older data) → "error": numbers must not be trusted.
 * - no data yet → "loading".
 * - otherwise → "ready".
 */
export function loadState(data: unknown, error: string | null | undefined): LoadState {
  if (error) return "error";
  if (data === null || data === undefined) return "loading";
  return "ready";
}

/** Text for a KPI number: "—" when the load failed, "…" while loading, the formatted value otherwise. */
export function kpiText<T>(data: T | null | undefined, error: string | null | undefined, format: (d: T) => string): string {
  const s = loadState(data, error);
  if (s === "error") return "—";
  if (s === "loading") return "…";
  return format(data as T);
}

/** True when an empty list may be described as "nothing here": loaded fine and really empty. */
export function isTrulyEmpty(list: readonly unknown[] | null | undefined, error: string | null | undefined): boolean {
  return !error && Array.isArray(list) && list.length === 0;
}
