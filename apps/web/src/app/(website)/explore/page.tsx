import { permanentRedirect } from "next/navigation";
import { isRouteId } from "@seatoo/domain/routes";

/**
 * W-2 (owner 2026-12-09): /explore moved into the island pages. `?route=<island>` keeps its island;
 * everything else lands on /islands. Permanent (308) so search engines move the page too.
 */
export default async function ExploreRedirect(props: { searchParams: Promise<{ route?: string | string[] }> }) {
  const sp = await props.searchParams;
  const route = Array.isArray(sp.route) ? sp.route[0] : sp.route;
  permanentRedirect(route && isRouteId(route) ? `/islands/${route}` : "/islands");
}
