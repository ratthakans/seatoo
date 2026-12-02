import type { Metadata } from "next";
import { STAYS, findStay } from "@seatoo/domain/catalog";
import type { User, UserRole } from "@seatoo/domain/types";
import { getT, getUser } from "@/lib/session";
import { PartnerShell, type DashboardView } from "@/components/backoffice/partner-shell";
import { AdminConsole } from "@/components/backoffice/admin-console";
import { ResortDashboard } from "@/components/backoffice/resort-dashboard";
import { BrandPortal } from "@/components/backoffice/portals/brand-portal";
import { CaptainPortal } from "@/components/backoffice/portals/captain-portal";
import { DriverPortal } from "@/components/backoffice/portals/driver-portal";
import { ShopPortal } from "@/components/backoffice/portals/shop-portal";
import { HostView } from "@/components/backoffice/views/host-view";
import { TravelerView } from "@/components/backoffice/views/traveler-view";
import { AdminGuestLookup, AdminResortPicker, AdminViewingAs, SignInPrompt } from "@/components/backoffice/views/dashboard-chrome";
import { adminLegacyData, brandData, captainData, driverData, shopData } from "./legacy-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

/** Role views an admin may open with `?view=` for support. */
const ADMIN_VIEWS: UserRole[] = ["admin", "pier", "resort", "traveler", "driver"];

/**
 * D-1 · /dashboard — the one place every signed-in user lands. Each role gets one self-contained
 * view (user in, /api/v1 calls inside) that maps 1:1 to a screen in the Flutter apps.
 */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ view?: string; resort?: string }> }) {
  const [user, { t }, sp] = await Promise.all([getUser(), getT(), searchParams]);

  if (!user) {
    return (
      <PartnerShell user={null} portalTitle="SEATOO" portalSubtitle={t("แดชบอร์ด", "Dashboard")}>
        <SignInPrompt />
      </PartnerShell>
    );
  }

  const view: DashboardView =
    user.role === "admin" && sp.view && ADMIN_VIEWS.includes(sp.view as UserRole) ? (sp.view as DashboardView) : user.role;
  const support = user.role === "admin" && view !== "admin";

  return renderView(user, view, support, sp.resort, t);
}

function renderView(
  user: User,
  view: DashboardView,
  support: boolean,
  resortParam: string | undefined,
  t: (th: string, en: string) => string,
) {
  switch (view) {
    case "traveler":
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle={t("การจองของฉัน", "My bookings")}
          portalSubtitle="HDY → Pak Bara → Koh Lipe"
        >
          {support ? <AdminGuestLookup /> : <TravelerView user={user} />}
        </PartnerShell>
      );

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
