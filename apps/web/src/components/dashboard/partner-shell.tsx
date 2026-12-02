"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  Bus,
  Globe,
  Grid,
  Ticket,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  Ship,
  Shirt,
  X,
} from "lucide-react";
import { User, UserRole } from "@seatoo/domain/types";
import { SeatooLogo } from "@/components/shared/brand-logo";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { AuthModal } from "@/components/shared/shell";
import { Avatar, Button, cn } from "@/components/shared/ui";

/** Every role lands on the one dashboard (D-1). Kept for callers that still map role → home. */
export const ROLE_HOME: Record<UserRole, string> = {
  traveler: "/dashboard",
  driver: "/dashboard",
  pier: "/dashboard",
  captain: "/dashboard",
  shop: "/dashboard",
  resort: "/dashboard",
  brand: "/dashboard",
  admin: "/dashboard",
};

/** A role view of /dashboard. Admin can open any of them with `?view=` for support. */
export type DashboardView = UserRole;

const VIEW_NAV: { view: DashboardView; dot: string; icon: typeof Grid; label: { th: string; en: string }; adminSwitch: boolean }[] = [
  { view: "admin", dot: "bg-neutral-900", icon: LayoutDashboard, label: { th: "Operations HQ", en: "Operations HQ" }, adminSwitch: true },
  { view: "pier", dot: "bg-brand-700", icon: QrCode, label: { th: "SEATOO Host (ท่าเรือ)", en: "SEATOO Host (pier)" }, adminSwitch: true },
  { view: "resort", dot: "bg-amber-600", icon: Building2, label: { th: "รีสอร์ต", en: "Resort" }, adminSwitch: true },
  { view: "traveler", dot: "bg-brand-600", icon: Ticket, label: { th: "การจองของฉัน (แขก)", en: "My bookings (guest)" }, adminSwitch: true },
  { view: "driver", dot: "bg-sky-600", icon: Bus, label: { th: "คนขับรถ (เดิม)", en: "Driver (legacy)" }, adminSwitch: true },
  { view: "captain", dot: "bg-emerald-600", icon: Ship, label: { th: "กัปตันเรือ (เดิม)", en: "Captain (legacy)" }, adminSwitch: false },
  { view: "shop", dot: "bg-teal-600", icon: Package, label: { th: "ร้านดำน้ำ (เดิม)", en: "Dive shop (legacy)" }, adminSwitch: false },
  { view: "brand", dot: "bg-indigo-600", icon: Shirt, label: { th: "แบรนด์ (เดิม)", en: "Brand (legacy)" }, adminSwitch: false },
];

export function PartnerShell({
  user,
  portalTitle,
  portalSubtitle,
  activeView,
  children,
}: {
  user: User | null;
  portalTitle: string;
  portalSubtitle: string;
  accentClass?: string;
  /** Which role view of /dashboard is showing (drives the sidebar highlight). */
  activeView?: DashboardView;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t, l } = useT();
  const { openAuth } = useAuthModal();
  const toast = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);

  async function logout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    toast("info", t("ออกจากระบบแล้ว", "Signed out"));
    router.refresh();
  }

  // Admin can open every current role view for support; everyone else sees only their own dashboard.
  const visibleNav = !user
    ? []
    : user.role === "admin"
      ? VIEW_NAV.filter((v) => v.adminSwitch).map((v) => ({ ...v, href: v.view === "admin" ? "/dashboard" : `/dashboard?view=${v.view}` }))
      : VIEW_NAV.filter((v) => v.view === user.role).map((v) => ({ ...v, href: "/dashboard" }));

  const activeNav = VIEW_NAV.find((v) => v.view === activeView);

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-neutral-200/80 px-5">
        <Link href="/dashboard" className="transition hover:opacity-90">
          <SeatooLogo variant="dark" size="sm" showOpsBadge />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 lg:hidden"
          aria-label="close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
          {t("พอร์ทัลปฏิบัติการ", "Workspaces")}
        </p>
        <nav className="space-y-0.5">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = item.view === activeView;
            return (
              <Link
                key={item.view}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition",
                  active
                    ? "bg-neutral-900 text-white shadow-xs"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", active ? "text-white" : "text-neutral-400")} />
                <span className="truncate">{l(item.label)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-neutral-200/80 pt-4">
          <Link
            href="/"
            className="flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <span>{t("กลับหน้าเว็บลูกค้า", "Customer storefront")}</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400" />
          </Link>
        </div>
      </div>

      {/* Account footer */}
      <div className="border-t border-neutral-200/80 p-3">
        {user ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-neutral-50 px-2.5 py-2">
            <button
              type="button"
              onClick={() => openAuth(pathname)}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              title={t("สลับบัญชี", "Switch account")}
            >
              <Avatar name={user.name} className="h-8 w-8 text-xs" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-neutral-900">{user.name}</p>
                <p className="truncate text-[11px] capitalize text-neutral-500">{user.role}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-200/70 hover:text-neutral-800"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Button size="sm" block onClick={() => openAuth(pathname)}>
            {t("เข้าสู่ระบบพาร์ทเนอร์", "Partner sign in")}
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fafafa] lg:flex">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-neutral-200/80 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-neutral-950/40 backdrop-blur-[1px]" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw] shadow-pop">{SidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-60">
        {/* Crisp White Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-neutral-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-2 text-neutral-600 hover:bg-neutral-100 lg:hidden"
              aria-label="menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={cn("h-2 w-2 shrink-0 rounded-full", activeNav?.dot ?? "bg-brand-700")} />
                <h1 className="truncate text-sm font-bold tracking-tight text-neutral-900 sm:text-base">
                  {portalTitle}
                </h1>
              </div>
              <p className="truncate text-xs text-neutral-500">{portalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === "th" ? "en" : "th")}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
            >
              <Globe className="h-3.5 w-3.5 text-neutral-400" />
              <span className="uppercase">{lang}</span>
            </button>
            {!user && (
              <Button size="sm" variant="primary" onClick={() => openAuth(pathname)}>
                {t("เข้าสู่ระบบ", "Sign in")}
              </Button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8">{children}</main>
      </div>

      <AuthModal />
    </div>
  );
}
