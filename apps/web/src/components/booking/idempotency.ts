/**
 * R-23: one `Idempotency-Key` per booking form. A retry or a double tap sends the same key, so the API
 * returns the booking it already made instead of holding the seats twice. Change anything the guest
 * sends (flight, date, travellers, passengers, contact…) and the next submit gets a new key.
 * Kept in sessionStorage: one tab = one booking session; a new tab starts fresh.
 */

export const IDEMPOTENCY_STORAGE = "seatoo_book_attempt_v1";

type Store = Pick<Storage, "getItem" | "setItem">;

function sessionStore(): Store | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function randomId(): string {
  const c = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (c?.randomUUID) return c.randomUUID();
  if (c?.getRandomValues) {
    const bytes = c.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

/** Stable fingerprint of what the guest is about to send (key order doesn't matter). */
export function bookingFingerprint(body: unknown): string {
  const sort = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(sort)
      : v && typeof v === "object"
        ? Object.fromEntries(
            Object.entries(v as Record<string, unknown>)
              .filter(([, x]) => x !== undefined)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([k, x]) => [k, sort(x)]),
          )
        : v;
  return JSON.stringify(sort(body));
}

/** The key for this exact booking body: reused while nothing changed, new as soon as something did. */
export function idempotencyKeyFor(body: unknown, store: Store | null = sessionStore(), newId: () => string = randomId): string {
  const fp = bookingFingerprint(body);
  if (store) {
    try {
      const saved = JSON.parse(store.getItem(IDEMPOTENCY_STORAGE) || "null") as { fp?: string; key?: string } | null;
      if (saved?.fp === fp && typeof saved.key === "string" && saved.key) return saved.key;
    } catch {
      /* broken value → new key */
    }
  }
  const key = newId();
  try {
    store?.setItem(IDEMPOTENCY_STORAGE, JSON.stringify({ fp, key }));
  } catch {
    /* ignore */
  }
  return key;
}
