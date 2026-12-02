import type { UserRole } from "@seatoo/domain/types";

/**
 * A `next` value we are willing to redirect to after sign-in: a same-site path only.
 * Rejects absolute URLs, protocol-relative `//host`, backslash tricks and control characters.
 */
export function safeNext(next: string | null | undefined): string | undefined {
  if (!next || typeof next !== "string") return undefined;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return undefined;
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return undefined;
  // Never bounce back into the sign-in pages themselves.
  if (/^\/(login|register)(\/|\?|#|$)/.test(next)) return undefined;
  return next;
}

/** Where a signed-in user lands by default: guests → /account, partners and staff → /dashboard. */
export function homeFor(role: UserRole | string | undefined): string {
  return !role || role === "traveler" ? "/account" : "/dashboard";
}

/** Where to go after sign-in: a safe `next`, else the role's home. */
export function afterSignIn(next: string | null | undefined, role: UserRole | string | undefined): string {
  return safeNext(next) ?? homeFor(role);
}

/** `/login?next=…` link that keeps a safe `next`. */
export function loginHref(next?: string, base: "/login" | "/register" = "/login"): string {
  const n = safeNext(next);
  return n ? `${base}?next=${encodeURIComponent(n)}` : base;
}
