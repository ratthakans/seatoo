import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RESORTS, findResort } from "@seatoo/domain/resorts";
import type { User } from "@seatoo/domain/types";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/backoffice/partner-shell";
import { AdminConsole } from "@/components/backoffice/admin-console";
import { ResortDashboard } from "@/components/backoffice/resort-dashboard";
import { DriverPortal } from "@/components/backoffice/portals/driver-portal";
import { HostView } from "@/components/backoffice/views/host-view";
import { AdminResortPicker, AdminViewingAs, NoBackofficeAccess } from "@/components/backoffice/views/dashboard-chrome";
import { dashboardDestination, type BackofficeView } from "./destination";
import { driverData } from "./legacy-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

/**
 * D-1 / B-1 · /dashboard — the Backoffice home for partners and staff. Each role gets one
 * self-contained view (user in, /api/v1 calls inside) that maps 1:1 to a Partner app screen.
 * Guests are sent to /account (website); signed-out visitors to /login; accounts with a role that
 * has no view any more (captain / shop / brand, cut in X-1) see a "no access" screen.
 */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ view?: string; resort?: string }> }) {
  const [user, sp] = await Promise.all([getUser(), searchParams]);
  const dest = dashboardDestination(user, sp.view);
  if ("redirect" in dest || !user) redirect("redirect" in dest ? dest.redirect : "/login?next=/dashboard");
  if ("noAccess" in dest) {
    return (
      <PartnerShell user={user} portalTitle="SEATOO" portalSubtitle="Backoffice">
        <NoBackofficeAccess />
      </PartnerShell>
    );
  }
  return renderView(user, dest.view, dest.support, sp.resort);
}

function renderView(user: User, view: BackofficeView, support: boolean, resortParam: string | undefined) {
  switch (view) {
    case "resort": {
      // Resort users always see their own resort; admin picks one with ?resort=<slug>.
      const slug = user.role === "admin" ? resortParam || RESORTS[0]?.slug || null : user.resortSlug || null;
      const resort = slug ? findResort(slug) : undefined;
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle={resort?.name ?? "SEATOO Resort Partner"}
          portalSubtitle="Arrival Sync & commission"
        >
          {support && slug && <AdminResortPicker slug={slug} />}
          <ResortDashboard user={user} resortSlug={slug} resortName={resort?.name ?? slug ?? "—"} />
        </PartnerShell>
      );
    }

    case "pier":
      return (
        <PartnerShell user={user} activeView={view} portalTitle="SEATOO Host" portalSubtitle="Hat Yai airport · Pak Bara pier">
          {support && <AdminViewingAs label="SEATOO Host" />}
          <HostView user={user} />
        </PartnerShell>
      );

    case "driver": {
      const d = driverData(user);
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle={`Hong Move EV Fleet · ${d.partner?.name.replace(" (Hong Move EV)", "") ?? "Driver"}`}
          portalSubtitle={d.partner?.vehicle ?? "Official 100% EV Airport Transfer (HDY ↔ Pak Bara)"}
        >
          {support && <AdminViewingAs label="Driver" />}
          <DriverPortal user={user} partner={d.partner} initialJobs={d.jobs} initialPayouts={d.payouts} />
        </PartnerShell>
      );
    }

    case "admin":
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle="SEATOO Operations"
          portalSubtitle="Guarantee cases, refunds, bookings, leads & delay log"
        >
          <AdminConsole user={user} />
        </PartnerShell>
      );
  }
}
