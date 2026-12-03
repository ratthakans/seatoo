import type { UserRole } from "@seatoo/domain/types";

/** Role views an admin may open with `?view=` for support. Guests are not one: they live on /account. */
export const ADMIN_VIEWS: UserRole[] = ["admin", "pier", "resort", "driver"];

export type Destination = { redirect: string } | { view: UserRole; support: boolean };

/**
 * B-1 · Who sees what on /dashboard. Backoffice is for partners and staff only:
 * signed-out → /login, guests → /account (website), admin may open another role view with `?view=`.
 */
export function dashboardDestination(user: { role: UserRole } | null, viewParam?: string): Destination {
  if (!user) return { redirect: "/login?next=/dashboard" };
  if (user.role === "traveler") return { redirect: "/account" };
  if (user.role === "admin" && viewParam && ADMIN_VIEWS.includes(viewParam as UserRole)) {
    return { view: viewParam as UserRole, support: viewParam !== "admin" };
  }
  return { view: user.role, support: false };
}
