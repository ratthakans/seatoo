"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Globe, LayoutDashboard, LogOut, Menu, MessageCircle, ShoppingBag, Ticket, User as UserIcon, X } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { CURRENCIES, type CurrencyCode } from "@seatoo/domain/currency";
import { COMPANY, SUPPORT_PHONE, SUPPORT_WHATSAPP, TAT_LICENSE } from "@seatoo/domain/contact";
import { ROUTES } from "@seatoo/domain/routes";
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

/** W-1: the four header links (plan "website-pro" §3). /guarantee, /planner and /for-resorts live in the footer. */
export function headerLinks(t: (th: string, en: string) => string) {
  return [
    { href: "/islands", label: t("เกาะ", "Islands") },
    { href: "/how-it-works", label: t("ใช้งานยังไง", "How it works") },
    { href: "/journal", label: t("คู่มือ", "Guides") },
    { href: "/account", label: t("ทริปของฉัน", "My trips") },
  ];
}

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

/**
 * W-1 header. Desktop (lg+): logo · 4 links · currency · language · cart (only with items) · account · [Book].
 * Phone/tablet: logo · [Book] · ☰ — currency, language, sign-in and cart move into the menu so nothing
 * overflows at 320 px (R-31).
 */
export function Header() {
  const pathname = usePathname() ?? "/";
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
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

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
    setMobileOpen(false);
    toast("info", t("ออกจากระบบแล้ว", "Signed out"));
    router.refresh();
  }

  const navLinks = headerLinks(t);
  const showBook = pathname !== "/book";
  const homeHref = user && user.role !== "traveler" ? "/dashboard" : "/account";
  const otherLang = lang === "th" ? "en" : "th";

  const currencySelect = (id: string) => (
    <select
      id={id}
      value={currency}
      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
      aria-label={t("สกุลเงินที่แสดง", "Display currency")}
      className="h-9 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-700 outline-none transition hover:bg-linen focus-visible:ring-2 focus-visible:ring-brand-400"
    >
      {CURRENCIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.code}
        </option>
      ))}
    </select>
  );

  const langButton = (
    <button
      type="button"
      onClick={() => setLang(otherLang)}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-sm font-semibold text-slate-700 transition hover:bg-linen hover:text-brand-800"
      lang={otherLang}
    >
      <Globe className="h-4 w-4" aria-hidden />
      {otherLang === "en" ? "English" : "ไทย"}
    </button>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-stone-hairline bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="shrink-0 transition hover:opacity-90" aria-label="SEATOO">
          <SeatooLogo variant="dark" />
        </Link>

        <nav aria-label={t("เมนูหลัก", "Main navigation")} className="ml-6 hidden items-center gap-1 lg:flex">
          {navLinks.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(pathname, n.href) ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive(pathname, n.href)
                  ? "bg-brand-50 font-semibold text-brand-800"
                  : "text-slate-600 hover:bg-linen hover:text-brand-800",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex min-w-0 items-center gap-2">
          {/* Desktop-only controls */}
          <div className="hidden items-center gap-2 lg:flex">
            {currencySelect("currency-desktop")}
            {langButton}
            {cartCount > 0 && (
              <Link
                href="/cart"
                className="relative inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-slate-700 transition hover:bg-linen"
                aria-label={`${t("ตะกร้าทริป", "Trip cart")} (${cartCount})`}
              >
                <ShoppingBag className="h-4 w-4" aria-hidden />
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-800 px-1 text-xs font-bold text-white tabular">
                  {cartCount}
                </span>
              </Link>
            )}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-2.5 transition hover:border-slate-300"
                >
                  <Avatar name={user.name} className="h-7 w-7 text-xs" />
                  <span className="max-w-[110px] truncate text-sm font-medium text-slate-800">{user.name.split(" ")[0]}</span>
                  <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-pop">
                      <p className="truncate px-3 py-2 text-sm font-semibold text-slate-900">{user.name}</p>
                      <Link
                        href={homeHref}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      >
                        {user.role === "traveler" ? (
                          <Ticket className="h-4 w-4 text-slate-400" aria-hidden />
                        ) : (
                          <LayoutDashboard className="h-4 w-4 text-slate-400" aria-hidden />
                        )}
                        {user.role === "traveler" ? t("ทริปของฉัน", "My trips") : t("แดชบอร์ด", "Dashboard")}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          openAuth();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      >
                        <UserIcon className="h-4 w-4 text-slate-400" aria-hidden />
                        {t("สลับบัญชี", "Switch account")}
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" aria-hidden />
                        {label("action.sign_out", lang)}
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Button size="sm" variant="outline" onClick={() => openAuth()} className="whitespace-nowrap">
                {label("action.sign_in", lang)}
              </Button>
            )}
          </div>

          {showBook && (
            <Link
              href="/book"
              data-testid="header-book"
              className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-coral-500 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-600"
            >
              {label("action.book_now", lang)}
            </Link>
          )}

          <button
            ref={mobileBtnRef}
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-linen lg:hidden"
            aria-label={t("เมนู", "Menu")}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            {!mobileOpen && cartCount > 0 && <span aria-hidden className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-coral-500" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label={t("เมนูหลัก", "Main navigation")}
          className="max-h-[calc(100vh-4rem)] animate-slide-up overflow-y-auto border-t border-stone-hairline bg-white px-4 pb-6 pt-2 shadow-card lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {navLinks.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive(pathname, n.href) ? "page" : undefined}
                  className={cn(
                    "block rounded-xl px-4 py-3 text-base font-medium transition-colors",
                    isActive(pathname, n.href) ? "bg-brand-50 font-semibold text-brand-800" : "text-slate-800 hover:bg-linen",
                  )}
                >
                  {n.label}
                </Link>
              </li>
            ))}
            {cartCount > 0 && (
              <li>
                <Link
                  href="/cart"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-slate-800 hover:bg-linen"
                >
                  <span className="inline-flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4" aria-hidden />
                    {t("ตะกร้าทริป", "Trip cart")}
                  </span>
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-800 px-1.5 text-xs font-bold text-white tabular">
                    {cartCount}
                  </span>
                </Link>
              </li>
            )}
          </ul>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-hairline pt-4">
            {currencySelect("currency-mobile")}
            {langButton}
          </div>

          <div className="mt-4 border-t border-stone-hairline pt-4">
            {user ? (
              <div className="flex flex-col gap-1">
                <p className="truncate px-4 pb-1 text-sm font-semibold text-slate-900">{user.name}</p>
                {user.role !== "traveler" && (
                  <Link href="/dashboard" className="rounded-xl px-4 py-3 text-base text-slate-800 hover:bg-linen">
                    {t("แดชบอร์ด", "Dashboard")}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-xl px-4 py-3 text-left text-base text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden />
                  {label("action.sign_out", lang)}
                </button>
              </div>
            ) : (
              <Button
                variant="outline"
                block
                onClick={() => {
                  setMobileOpen(false);
                  openAuth();
                }}
              >
                {label("action.sign_in", lang)}
              </Button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

/** W-1 footer: brand · Islands (from ROUTES) · SEATOO · Help. */
export function Footer() {
  const { lang, t, l } = useT();
  // The footer is on every page, home included: list the islands on the launch plan (live + soon).
  // Travel-info-only islands (Koh Chang) are on /islands.
  const islands = ROUTES.filter((r) => r.status !== "info").sort((a, b) => Number(b.status === "live") - Number(a.status === "live"));
  const linkCls = "text-slate-600 transition hover:text-brand-800";
  const headCls = "mb-4 text-sm font-semibold text-slate-900";

  return (
    <footer className="border-t border-stone-hairline bg-linen">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <SeatooLogo variant="dark" size="sm" />
            <p className="text-sm leading-relaxed text-slate-600">
              {t("ไปทะเล ไม่ต้องคิดเอง", "Sea trips, sorted.")}
              <br />
              {t("ลงเครื่องแล้วถึงเกาะ ในตั๋วเดียว", "Land, and we get you to the island — one ticket.")}
            </p>
          </div>

          <div>
            <h2 className={headCls}>{t("เกาะ", "Islands")}</h2>
            <ul className="space-y-2 text-sm">
              {islands.map((r) => (
                <li key={r.id}>
                  <Link href={`/islands/${r.id}`} className={linkCls}>
                    {l(r.island)}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/islands" className="font-semibold text-brand-800 hover:underline">
                  {t("เกาะทั้งหมด", "All islands")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className={headCls}>SEATOO</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/how-it-works" className={linkCls}>
                  {t("ใช้งานยังไง", "How it works")}
                </Link>
              </li>
              <li>
                <Link href="/guarantee" className={linkCls}>
                  {label("guarantee.name", lang)}
                </Link>
              </li>
              <li>
                <Link href="/planner" className={linkCls}>
                  {t("เช็กเที่ยวบิน", "Check my flight")}
                </Link>
              </li>
              <li>
                <Link href="/journal" className={linkCls}>
                  {t("คู่มือเที่ยวทะเล", "Guides")}
                </Link>
              </li>
              <li>
                <Link href="/for-resorts" className={linkCls}>
                  {t("สำหรับรีสอร์ต", "For resorts")}
                </Link>
              </li>
              <li>
                <Link href="/login?next=%2Fdashboard" className={linkCls}>
                  {t("เข้าสู่ระบบพาร์ทเนอร์", "Partner sign-in")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className={headCls}>{t("ช่วยเหลือ", "Help")}</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={SUPPORT_WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-whatsapp"
                  className="inline-flex items-center gap-2 font-semibold text-slate-800 hover:text-brand-800"
                >
                  <MessageCircle className="h-4 w-4 text-brand-600" aria-hidden />
                  WhatsApp {SUPPORT_PHONE}
                </a>
              </li>
              <li className="text-slate-500">{t("ทุกวัน 06:30–21:00 น.", "Daily 06:30–21:00 (Thai time)")}</li>
              <li>
                <Link href="/account" className={linkCls}>
                  {t("เช็กทริปของฉัน", "Check my trip")}
                </Link>
              </li>
              <li>
                <Link href="/terms" className={linkCls}>
                  {t("เงื่อนไขการใช้บริการ", "Terms")}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className={linkCls}>
                  {t("ความเป็นส่วนตัว", "Privacy")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-stone-hairline pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {COMPANY.nameEn || "SEATOO"}
          </p>
          <p>
            {TAT_LICENSE ? `${t("ใบอนุญาตประกอบธุรกิจนำเที่ยว", "TAT licence")} ${TAT_LICENSE} · ` : ""}
            {t("ชำระเงินผ่าน Stripe", "Payments by Stripe")}
          </p>
        </div>
      </div>
    </footer>
  );
}
