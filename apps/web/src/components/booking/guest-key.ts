/**
 * R-18: the guest key unlocks a booking's full details and the guest actions (return boat, "can't find driver").
 * The booking code is printed on the QR, so it is not a secret — the key is. The browser keeps only
 * `code → key` in localStorage (nothing else about the booking), and the key arrives:
 * - in the `POST /api/v1/bookings` response (we booked it in this browser),
 * - in the guest's own WhatsApp / email link `/booking/CODE?k=KEY` (we save it and drop it from the address bar),
 * - in `GET /api/v1/bookings/{code}` when the API already sees an owner (signed in, or a key we sent).
 */

export const GUEST_KEYS_STORAGE = "seatoo_guest_keys_v1";
/** Keep the newest few bookings only. */
const MAX_KEYS = 20;

type KeyStore = Pick<Storage, "getItem" | "setItem">;

function browserStore(): KeyStore | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // storage blocked (private mode / cookies off)
  }
}

const norm = (code: string) => code.trim().toUpperCase();

function readAll(store: KeyStore): Record<string, string> {
  try {
    const raw = JSON.parse(store.getItem(GUEST_KEYS_STORAGE) || "{}") as unknown;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter((e): e is [string, string] => typeof e[1] === "string"));
  } catch {
    return {};
  }
}

/** A key looks usable: short, URL-safe. The API is the only judge of whether it is right. */
export function plausibleKey(key: unknown): key is string {
  return typeof key === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(key);
}

export function readGuestKey(code: string, store: KeyStore | null = browserStore()): string | undefined {
  if (!store || !code) return undefined;
  const k = readAll(store)[norm(code)];
  return plausibleKey(k) ? k : undefined;
}

export function saveGuestKey(code: string, key: unknown, store: KeyStore | null = browserStore()) {
  if (!store || !code || !plausibleKey(key)) return;
  const all = readAll(store);
  delete all[norm(code)];
  const next = Object.fromEntries([[norm(code), key] as const, ...Object.entries(all)].slice(0, MAX_KEYS));
  try {
    store.setItem(GUEST_KEYS_STORAGE, JSON.stringify(next));
  } catch {
    /* storage full / blocked: the guest can still type the phone */
  }
}

export function forgetGuestKey(code: string, store: KeyStore | null = browserStore()) {
  if (!store || !code) return;
  const all = readAll(store);
  if (!(norm(code) in all)) return;
  delete all[norm(code)];
  try {
    store.setItem(GUEST_KEYS_STORAGE, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

/**
 * `?k=` on the ticket URL → `{ key, cleanUrl }`. `cleanUrl` is the same address without `k`
 * (for `history.replaceState`), or null when there was no `k`.
 */
export function splitKeyFromUrl(href: string): { key: string | undefined; cleanUrl: string | null } {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return { key: undefined, cleanUrl: null };
  }
  if (!url.searchParams.has("k")) return { key: undefined, cleanUrl: null };
  const k = url.searchParams.get("k")?.trim();
  url.searchParams.delete("k");
  return { key: plausibleKey(k) ? k : undefined, cleanUrl: `${url.pathname}${url.search}${url.hash}` };
}

/** On the ticket page: save `?k=` for this code and remove it from the address bar. */
export function takeKeyFromAddressBar(code: string) {
  if (typeof window === "undefined") return;
  const { key, cleanUrl } = splitKeyFromUrl(window.location.href);
  if (key) saveGuestKey(code, key);
  if (cleanUrl !== null) window.history.replaceState(window.history.state, "", cleanUrl);
}
