import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RESORTS, findResort } from "@seatoo/domain/resorts";
import type { User } from "@seatoo/domain/types";
import { getT, getUser } from "@/lib/session";
import { PartnerShell } from "@/components/backoffice/partner-shell";
import { AdminConsole } from "@/components/backoffice/admin-console";
import { ResortDashboard } from "@/components/backoffice/resort-dashboard";
import { DriverView } from "@/components/backoffice/views/driver-view";
import { HostView } from "@/components/backoffice/views/host-view";
import { AdminResortPicker, AdminViewingAs, NoBackofficeAccess } from "@/components/backoffice/views/dashboard-chrome";
import { dashboardDestination, type BackofficeView } from "./destination";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

/**
 * D-1 / B-1 · /dashboard — the Backoffice home for partners and staff. Each role gets one
 * self-contained view (user in, /api/v1 calls inside) that maps 1:1 to a Partner app screen.
 * Guests are sent to /account (website); signed-out visitors to /login; accounts with a role that
 * with no Backoffice view see a "no access" screen.
 */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ view?: string; resort?: string }> }) {
  const [user, sp, { t }] = await Promise.all([getUser(), searchParams, getT()]);
  const dest = dashboardDestination(user, sp.view);
  if ("redirect" in dest || !user) redirect("redirect" in dest ? dest.redirect : "/login?next=/dashboard");
  if ("noAccess" in dest) {
    return (
      <PartnerShell user={user} portalTitle="SEATOO" portalSubtitle={t("ระบบหลังบ้าน", "Backoffice")}>
        <NoBackofficeAccess />
      </PartnerShell>
    );
  }
  return renderView(user, dest.view, dest.support, sp.resort, t);
}

function renderView(
  user: User,
  view: BackofficeView,
  support: boolean,
  resortParam: string | undefined,
  t: (th: string, en: string) => string,
) {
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
          portalSubtitle={t("แจ้งแขกมาถึง & ค่าคอมมิชชัน", "Arrival Sync & commission")}
        >
          {support && slug && <AdminResortPicker slug={slug} />}
          <ResortDashboard user={user} resortSlug={slug} resortName={resort?.name ?? slug ?? "—"} />
        </PartnerShell>
      );
    }

    case "pier":
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle="SEATOO Host"
          portalSubtitle={t("ท่าเรือปากบารา · เช็กอินและส่งต่อหน้าหาด", "Pak Bara pier · check-in & beach handover")}
        >
          {support && <AdminViewingAs label="SEATOO Host" />}
          <HostView user={user} />
        </PartnerShell>
      );

    case "driver":
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle={support ? "SEATOO Driver" : user.name || "SEATOO Driver"}
          portalSubtitle={t("สนามบินหาดใหญ่ (Gate 4) ↔ ท่าเรือปากบารา", "HDY airport (Gate 4) ↔ Pak Bara pier")}
        >
          {support && <AdminViewingAs label="Driver" />}
          <DriverView user={user} />
        </PartnerShell>
      );

    case "admin":
      return (
        <PartnerShell
          user={user}
          activeView={view}
          portalTitle="SEATOO Operations"
          portalSubtitle={t("เคสการันตี · Auto-Ops · จัดรถ Gate 4 · การจอง", "Guarantee cases, Auto-Ops, Gate 4 vans & bookings")}
        >
          <AdminConsole user={user} />
        </PartnerShell>
      );
  }
}
