/** Roles that have a Backoffice view (guests are not one: they live on /account). */
export const BACKOFFICE_VIEWS = ["admin", "pier", "resort", "driver"] as const;
export type BackofficeView = (typeof BACKOFFICE_VIEWS)[number];

/** Role views an admin may open with `?view=` for support. Guests are not one: they live on /account. */
export const ADMIN_VIEWS: readonly BackofficeView[] = BACKOFFICE_VIEWS;

export type Destination = { redirect: string } | { noAccess: true } | { view: BackofficeView; support: boolean };

const isBackofficeView = (v: string | undefined): v is BackofficeView => BACKOFFICE_VIEWS.includes(v as BackofficeView);

/**
 * B-1 · Who sees what on /dashboard. Backoffice is for partners and staff only:
 * signed-out → /login, guests → /account (website), admin may open another role view with `?view=`.
 * A signed-in account whose role has no Backoffice view (e.g. an old role left in a database) gets the
 * "no access" screen — not /login, which would send a signed-in user straight back here.
 */
export function dashboardDestination(user: { role: string } | null, viewParam?: string): Destination {
  if (!user) return { redirect: "/login?next=/dashboard" };
  if (user.role === "traveler") return { redirect: "/account" };
  if (user.role === "admin" && isBackofficeView(viewParam)) {
    return { view: viewParam, support: viewParam !== "admin" };
  }
  if (!isBackofficeView(user.role)) return { noAccess: true };
  return { view: user.role, support: false };
}
