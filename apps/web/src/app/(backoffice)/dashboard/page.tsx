import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { STAYS, findStay } from "@seatoo/domain/catalog";
import type { User } from "@seatoo/domain/types";
import { getUser } from "@/lib/session";
import { PartnerShell, type DashboardView } from "@/components/backoffice/partner-shell";
import { AdminConsole } from "@/components/backoffice/admin-console";
import { ResortDashboard } from "@/components/backoffice/resort-dashboard";
import { BrandPortal } from "@/components/backoffice/portals/brand-portal";
import { CaptainPortal } from "@/components/backoffice/portals/captain-portal";
import { DriverPortal } from "@/components/backoffice/portals/driver-portal";
import { ShopPortal } from "@/components/backoffice/portals/shop-portal";
import { HostView } from "@/components/backoffice/views/host-view";
import { AdminResortPicker, AdminViewingAs } from "@/components/backoffice/views/dashboard-chrome";
import { dashboardDestination } from "./destination";
import { adminLegacyData, brandData, captainData, driverData, shopData } from "./legacy-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

/**
 * D-1 / B-1 · /dashboard — the Backoffice home for partners and staff. Each role gets one
 * self-contained view (user in, /api/v1 calls inside) that maps 1:1 to a Partner app screen.
 * Guests are sent to /account (website); signed-out visitors to /login.
 */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ view?: string; resort?: string }> }) {
  const [user, sp] = await Promise.all([getUser(), searchParams]);
  const dest = dashboardDestination(user, sp.view);
  if ("redirect" in dest || !user) redirect("redirect" in dest ? dest.redirect : "/login?next=/dashboard");
  return renderView(user, dest.view, dest.support, sp.resort);
}

function renderView(user: User, view: DashboardView, support: boolean, resortParam: string | undefined) {
  switch (view) {
    case "traveler":
      // Unreachable: dashboardDestination() redirects guests to /account.
      redirect("/account");

    case "resort": {
      // Resort users always see their own resort; admin picks one with ?resort=<slug>.
      const slug = user.role === "admin" ? resortParam || STAYS[0]?.slug || null : user.resortSlug || null;
      const stay = slug ? findStay(slug) : undefined;
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle={stay?.name ?? "SEATOO Resort Partner"}
          portalSubtitle="Arrival Sync & commission"
        >
          {support && slug && <AdminResortPicker slug={slug} />}
          <ResortDashboard user={user} resortSlug={slug} resortName={stay?.name ?? slug ?? "—"} />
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

    case "captain": {
      const d = captainData(user);
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle={d.partner?.name ?? "Boat Captain Portal"}
          portalSubtitle={d.partner?.vehicle ?? "Longtail & Yacht Operations"}
        >
          <CaptainPortal user={user} partner={d.partner} initialJobs={d.jobs} initialPayouts={d.payouts} initialAdvisory={d.advisory} />
        </PartnerShell>
      );
    }

    case "shop": {
      const d = shopData();
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle="Lipe Blue Dive Shop"
          portalSubtitle="Sanitised Gear Rental & Packing Portal"
        >
          <ShopPortal user={user} rentalTrips={d.rentalTrips} initialRentalOff={d.rentalOff} />
        </PartnerShell>
      );
    }

    case "brand": {
      const d = brandData();
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle={user.brandName ?? "Salty Linen Co."}
          portalSubtitle="Zero-Stock Resort Try-On & Fulfillment Portal"
        >
          <BrandPortal user={user} tryOnTrips={d.tryOnTrips} />
        </PartnerShell>
      );
    }

    case "admin": {
      const d = adminLegacyData();
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle="SEATOO Operations"
          portalSubtitle="Guarantee cases, refunds, leads, delay log & dispatch"
        >
          <AdminConsole user={user} initialTrips={d.trips} initialPayouts={d.payouts} initialAdvisory={d.advisory} />
        </PartnerShell>
      );
    }
  }
}
