"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Phone,
  ShoppingBag,
  Ticket,
  User as UserIcon,
  X,
} from "lucide-react";
import { CURRENCIES, type CurrencyCode } from "@seatoo/domain/currency";
import { SUPPORT_PHONE, SUPPORT_WHATSAPP, TAT_LICENSE } from "@seatoo/domain/contact";
import { JOURNAL_CATEGORIES } from "@seatoo/domain/journal";
import { SeatooLogo } from "@/components/shared/brand-logo";
import { FloatingCartPill, useCart } from "@/components/shared/cart-provider";
import { useAuthModal, useCurrency, useSessionUser, useT, useToast } from "@/components/shared/providers";
import { Avatar, Button, cn } from "@/components/shared/ui";

export function SiteShell({ children, minimal }: { children: React.ReactNode; minimal?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">{children}</main>
      <FloatingCartPill />
      {!minimal && <Footer />}
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t } = useT();
  const { currency, setCurrency } = useCurrency();
  const { user, setUser } = useSessionUser();
  const { openAuth } = useAuthModal();
  const { evaluation, hydrated } = useCart();
  const toast = useToast();
  const cartCount = hydrated ? evaluation.lines.length : 0;

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen && !menuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (mobileOpen) {
        setMobileOpen(false);
        mobileBtnRef.current?.focus();
      }
      if (menuOpen) setMenuOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, menuOpen]);

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    toast("info", t("ออกจากระบบแล้ว", "Signed out"));
    router.refresh();
  }

  const navLinks = [
    { href: "/explore", label: t("แพ็กเกจทั้งหมด", "Explore") },
    { href: "/how-it-works", label: t("ใช้งานยังไง", "How it works") },
    { href: "/guarantee", label: t("การรับประกัน", "Guarantee") },
    { href: "/planner", label: t("เช็กไฟลท์ของฉัน", "Check my flight") },
    { href: "/for-resorts", label: t("สำหรับรีสอร์ต", "For resorts") },
    { href: "/account", label: t("ทริปของฉัน", "My trips") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-stone-hairline/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="shrink-0 transition hover:opacity-90">
          <SeatooLogo variant="dark" />
        </Link>

        {/* Primary nav — switches cleanly to drawer below xl (1280px) so tablet never clips */}
        <nav className="hidden xl:flex items-center gap-0.5">
          {navLinks.map((n) => {
            const active = pathname === n.href || (n.href !== "/" && pathname.startsWith(n.href));
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                  active ? "bg-brand-50 text-brand-800 font-semibold" : "text-slate-600 hover:bg-linen hover:text-brand-900",
                )}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        {/* Right actions — zero wrapping, zero right-edge clipping */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* Quick booking CTA */}
          {pathname !== "/book" && !pathname.startsWith("/r/") && (
            <Link
              href="/book"
              className="hidden xl:inline-flex h-9 shrink-0 whitespace-nowrap items-center rounded-full bg-coral-500 px-3.5 text-xs font-semibold text-white shadow-sm transition-all duration-150 hover:bg-coral-600 active:scale-[0.98]"
            >
              {t("จองรับ–ส่ง", "Book transfer")}
            </Link>
          )}

          {/* Trip Cart shortcut */}
          <Link
            href="/cart"
            className={cn(
              "relative inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold transition",
              pathname === "/cart" ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-linen hover:text-brand-900",
            )}
            aria-label={t("ตะกร้าทริป", "Trip Cart")}
          >
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-coral-500 px-1 text-[11px] font-extrabold text-white tabular">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Multi-Currency Switcher (THB / USD / EUR / SGD / AUD) */}
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            aria-label={t("สกุลเงินที่แสดง", "Display currency")}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-lg border border-transparent bg-transparent px-1.5 text-xs font-bold text-slate-600 outline-none transition hover:bg-linen hover:text-brand-900"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>

          {/* Language switcher */}
          <button
            type="button"
            onClick={() => setLang(lang === "th" ? "en" : "th")}
            className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 transition hover:bg-linen hover:text-brand-900"
            aria-label="Switch language"
          >
            <Globe className="h-3.5 w-3.5" />
            <span className="uppercase">{lang}</span>
          </button>

          {/* Account */}
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-2.5 transition hover:border-slate-300"
              >
                <Avatar name={user.name} className="h-7 w-7 text-xs" />
                <span className="hidden max-w-[110px] truncate text-sm font-medium text-slate-800 sm:inline">
                  {user.name.split(" ")[0]}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-pop">
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                      <p className="text-xs text-slate-500">
                        {user.role === "traveler"
                          ? `${user.points.toLocaleString()} ${t("คะแนนสะสม", "Seatoo points")}`
                          : user.role === "admin"
                            ? "Operations HQ"
                            : `${t("พอร์ทัล", "Portal")}: ${user.role}`}
                      </p>
                    </div>
                    <div className="py-1">
                      <Link
                        href={user.role === "traveler" ? "/account" : "/dashboard"}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      >
                        {user.role === "traveler" ? (
                          <Ticket className="h-4 w-4 text-slate-400" />
                        ) : (
                          <LayoutDashboard className="h-4 w-4 text-slate-400" />
                        )}
                        {user.role === "traveler" ? t("ทริปของฉัน", "My trip") : t("แดชบอร์ด", "Dashboard")}
                      </Link>
                    </div>
                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          openAuth();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      >
                        <UserIcon className="h-4 w-4 text-slate-400" />
                        {t("สลับบัญชี", "Switch account")}
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        {t("ออกจากระบบ", "Sign out")}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => openAuth()} className="shrink-0 whitespace-nowrap">
              {t("เข้าสู่ระบบ", "Sign in")}
            </Button>
          )}

          <button
            ref={mobileBtnRef}
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-linen xl:hidden"
            aria-label="menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet menu */}
      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label={t("เมนูหลัก", "Main navigation")}
          className="animate-slide-up border-t border-stone-hairline bg-white px-4 py-3 shadow-card xl:hidden"
        >
          <div className="flex flex-col gap-1">
            {navLinks.map((n) => {
              const active = pathname === n.href || (n.href !== "/" && pathname.startsWith(n.href));
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active ? "bg-brand-50 text-brand-800 font-semibold" : "text-slate-800 hover:bg-linen",
                  )}
                >
                  {n.label}
                </Link>
              );
            })}
            <Link
              href="/book"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex h-11 items-center justify-center rounded-xl bg-coral-500 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-600"
            >
              {t("จองรับ–ส่ง HDY ↔ หลีเป๊ะ", "Book HDY ↔ Koh Lipe transfer")}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  const { t } = useT();
  return (
    <footer className="border-t border-stone-hairline bg-linen">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-3">
            <SeatooLogo variant="dark" size="sm" />
            <p className="text-sm leading-relaxed text-slate-600">
              {t(
                "ระบบต้อนรับส่วนหน้าจากสนามบินหาดใหญ่ถึงหน้าหาดเกาะหลีเป๊ะ — Auto-Dispatch ที่ Gate 4, Pier Host ปากบารา และเรือหางยาว 100% Cashless พร้อม Seamless Arrival Guarantee",
                "Airport-to-beach hospitality from Hat Yai (HDY) to Koh Lipe — Gate 4 Auto-Dispatch, Pak Bara Pier Host, 100% cashless pontoon longtail, and the Seamless Arrival Guarantee.",
              )}
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{t("บริการ", "Service")}</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/how-it-works" className="hover:text-brand-800">
                  {t("ใช้งานยังไง", "How it works")}
                </Link>
              </li>
              <li>
                <Link href="/guarantee" className="hover:text-brand-800">
                  {t("การรับประกัน", "Seamless Arrival Guarantee")}
                </Link>
              </li>
              <li>
                <Link href="/planner" className="hover:text-brand-800">
                  {t("เช็กไฟลท์ของฉัน", "Check my flight")}
                </Link>
              </li>
              <li>
                <Link href="/journal" className="hover:text-brand-800">
                  {t("คู่มือ & บล็อก", "Seatoo Journal")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{t("คู่มือทะเล", "Sea guides")}</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              {JOURNAL_CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                <li key={c.id}>
                  <Link href={`/journal?cat=${c.id}`} className="hover:text-brand-800">
                    {t(c.label.th, c.label.en)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{t("สำหรับพาร์ทเนอร์", "Partners")}</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/for-resorts" className="hover:text-brand-800">
                  {t("ร่วมเป็นรีสอร์ตพาร์ทเนอร์", "Become a resort partner")}
                </Link>
              </li>
              <li>
                <Link href="/login?next=%2Fdashboard" className="hover:text-brand-800">
                  {t("เข้าสู่ระบบพาร์ทเนอร์", "Partner sign-in")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{t("ศูนย์ช่วยเหลือ", "Support")}</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-slate-400" />
                <a href={`tel:${SUPPORT_PHONE}`} className="font-medium text-slate-800 hover:text-brand-800">
                  {SUPPORT_PHONE}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                <a href={SUPPORT_WHATSAPP} target="_blank" rel="noreferrer" className="font-medium text-slate-800 hover:text-brand-800">
                  WhatsApp Concierge
                </a>
              </li>
              <li className="text-xs text-slate-500">{t("เปิดบริการทุกวัน 06:30 – 21:00 น.", "Daily 06:30 – 21:00 ICT")}</li>
              <li>
                <Link href="/account" className="hover:text-brand-800">
                  {t("ตรวจสอบสถานะทริป", "Manage booking")}
                </Link>
              </li>
              <li className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs">
                <Link href="/terms" className="whitespace-nowrap text-slate-500 hover:text-brand-800">
                  {t("เงื่อนไขการใช้บริการ", "Terms")}
                </Link>
                <span aria-hidden="true">·</span>
                <Link href="/privacy" className="whitespace-nowrap text-slate-500 hover:text-brand-800">
                  {t("นโยบาย PDPA", "Privacy (PDPA)")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Seatoo Co., Ltd. All rights reserved.</p>
          <p>
            {TAT_LICENSE ? `TAT License ${TAT_LICENSE} · ` : ""}
            {t("ชำระเงินปลอดภัยด้วยมาตรฐานสากล", "Secure payments")}
          </p>
        </div>
      </div>
    </footer>
  );
}
