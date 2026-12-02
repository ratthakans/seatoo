"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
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
import { SUPPORT_PHONE, SUPPORT_WHATSAPP, TAT_LICENSE } from "@seatoo/domain/catalog";
import { User } from "@seatoo/domain/types";
import { SeatooLogo } from "@/components/shared/brand-logo";
import { useAuthModal, useCart, useT, useToast } from "@/components/shared/providers";
import { Avatar, Button, Field, Input, Modal, cn } from "@/components/shared/ui";

const QUICK_ACCOUNTS = [
  { phone: "0812345678", label: { th: "นักเดินทาง", en: "Traveler" } },
  { phone: "0819902145", label: { th: "คนขับรถตู้", en: "Driver" } },
  { phone: "0748821900", label: { th: "ท่าเรือปากบารา", en: "Pier Desk" } },
  { phone: "0873315520", label: { th: "กัปตันเรือ", en: "Captain" } },
  { phone: "0747508880", label: { th: "ร้านดำน้ำ", en: "Dive Shop" } },
  { phone: "0747503990", label: { th: "รีสอร์ท", en: "Resort" } },
  { phone: "0823334444", label: { th: "แบรนด์ Try-on", en: "Brand" } },
  { phone: "0800000000", label: { th: "Operations HQ", en: "Operations HQ" } },
];

export function SiteShell({ children, minimal }: { children: React.ReactNode; minimal?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">{children}</main>
      {!minimal && <Footer />}
      <AuthModal />
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t } = useT();
  const { itemCount } = useCart();
  const { openAuth } = useAuthModal();
  const toast = useToast();

  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => {});
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    toast("info", t("ออกจากระบบแล้ว", "Signed out"));
    router.refresh();
  }

  const navLinks = [
    { href: "/search", label: t("รถ & เรือ", "Transfers") },
    { href: "/planner", label: t("เวลา & น้ำขึ้นน้ำลง", "Time & Tide") },
    { href: "/flights", label: t("ตารางบินสด", "Live Flights") },
    { href: "/destinations/koh-lipe", label: t("เกาะหลีเป๊ะ", "Koh Lipe") },
    { href: "/trips", label: t("ทริปของฉัน", "My Trips") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="shrink-0 transition hover:opacity-90">
          <SeatooLogo variant="dark" />
        </Link>

        {/* Primary nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((n) => {
            const active = pathname === n.href || (n.href !== "/" && pathname.startsWith(n.href));
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition",
                  active ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {/* Language switcher */}
          <button
            type="button"
            onClick={() => setLang(lang === "th" ? "en" : "th")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Switch language"
          >
            <Globe className="h-4 w-4" />
            <span className="uppercase">{lang}</span>
          </button>

          {/* Checkout / Trip Bag */}
          <Link
            href="/checkout"
            className="relative inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">{t("ทริปที่เลือก", "Trip bag")}</span>
            {itemCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-coral-500 px-1.5 text-[11px] font-bold text-white tabular">
                {itemCount}
              </span>
            )}
          </Link>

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
                        href="/trips"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      >
                        <Ticket className="h-4 w-4 text-slate-400" />
                        {t("ทริปของฉัน", "My Trips")}
                      </Link>
                      {user.role !== "traveler" && (
                        <Link
                          href={user.role === "admin" ? "/admin" : `/partner/${user.role}`}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                        >
                          <Briefcase className="h-4 w-4 text-slate-400" />
                          {t("เปิดพอร์ทัลของฉัน", "Open my workspace")}
                        </Link>
                      )}
                      {user.role === "admin" && (
                        <Link
                          href="/partner"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                        >
                          <LayoutDashboard className="h-4 w-4 text-slate-400" />
                          {t("ดูพอร์ทัลพาร์ทเนอร์ทั้งหมด", "All partner portals")}
                        </Link>
                      )}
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
            <Button size="sm" variant="outline" onClick={() => openAuth()}>
              {t("เข้าสู่ระบบ", "Sign in")}
            </Button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden"
            aria-label="menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
              >
                {n.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  const { t } = useT();
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <SeatooLogo variant="dark" size="sm" />
            <p className="text-sm leading-relaxed text-slate-600">
              {t(
                "แพลตฟอร์มจองการเดินทางทางทะเลแบบ Door-to-Beach รวมรถ เรือ ที่พัก และกิจกรรมไว้ในบัตรผ่านเดียว",
                "Door-to-beach island travel across Southern Thailand. Vans, speedboats, beach transfers, stays and local experiences on one ticket."
              )}
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t("ปลายทาง", "Destinations")}
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link href="/destinations/koh-lipe" className="hover:text-brand-800">{t("เกาะหลีเป๊ะ", "Koh Lipe")}</Link></li>
              <li><Link href="/search" className="hover:text-brand-800">{t("ค้นหารถ & เรือ", "Search transfers")}</Link></li>
              <li><Link href="/planner" className="hover:text-brand-800">{t("คำนวณเวลา & น้ำขึ้นน้ำลง", "Time & Tide Calculator")}</Link></li>
              <li><Link href="/journal" className="hover:text-brand-800">{t("คู่มือ & บล็อก", "Seatoo Journal")}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t("สำหรับพาร์ทเนอร์", "Partners")}
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link href="/partner" className="hover:text-brand-800">{t("Partner Portal (คนขับ & กัปตัน)", "Partner Portal")}</Link></li>
              <li><Link href="/partner/resort" className="hover:text-brand-800">{t("Resort Dashboard", "Resort Dashboard")}</Link></li>
              <li><Link href="/r/idyllic-concept" className="hover:text-brand-800">{t("ลิงก์จองสำหรับแขกรีสอร์ท", "Resort guest booking")}</Link></li>
              <li><Link href="/admin" className="hover:text-brand-800">Operations Console</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t("ศูนย์ช่วยเหลือ", "Support")}
            </h4>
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
              <li className="text-xs text-slate-500">
                {t("เปิดบริการทุกวัน 06:30 – 21:00 น.", "Daily 06:30 – 21:00 ICT")}
              </li>
              <li><Link href="/trips" className="hover:text-brand-800">{t("ตรวจสอบสถานะทริป", "Manage booking")}</Link></li>
              <li className="flex gap-3 pt-1 text-xs">
                <Link href="/terms" className="text-slate-500 hover:text-brand-800">{t("เงื่อนไขการใช้บริการ", "Terms")}</Link>
                <span>·</span>
                <Link href="/privacy" className="text-slate-500 hover:text-brand-800">{t("นโยบาย PDPA", "Privacy (PDPA)")}</Link>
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

export function AuthModal() {
  const { open, closeAuth, next } = useAuthModal();
  const { t, l } = useT();
  const toast = useToast();
  const router = useRouter();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("0812345678");
  const [otp, setOtp] = useState("123456");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep("phone");
      setErr(null);
      setOtp("123456");
    }
  }, [open]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(
          data.error === "invalid_otp"
            ? t("รหัส OTP ไม่ถูกต้อง (ใช้ 123456)", "Invalid OTP (use 123456)")
            : t("กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง", "Please enter a valid phone number")
        );
        return;
      }
      toast("success", t(`ยินดีต้อนรับ, ${data.user.name}`, `Welcome, ${data.user.name}`));
      closeAuth();
      if (next) {
        router.push(next);
      } else if (data.user.role === "admin") {
        router.push("/admin");
      } else if (data.user.role !== "traveler") {
        router.push(`/partner/${data.user.role}`);
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={closeAuth} title={t("เข้าสู่ระบบ Seatoo", "Sign in to Seatoo")} size="sm">
      {step === "phone" ? (
        <div className="space-y-4 pt-2">
          <Field
            label={t("เบอร์โทรศัพท์", "Mobile number")}
            hint={t("ระบบจะส่งรหัส OTP 6 หลักทาง SMS", "We'll send a 6-digit SMS code")}
          >
            <Input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081-234-5678"
              autoFocus
            />
          </Field>

          <Button
            block
            onClick={async () => {
              if (phone.replace(/\D/g, "").length < 9) {
                setErr(t("กรุณากรอกเบอร์โทรศัพท์ 9–10 หลัก", "Enter a 9–10 digit phone number"));
                return;
              }
              setErr(null);
              try {
                const r = await fetch("/api/auth/send-otp", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ phone }),
                });
                const d = await r.json();
                if (d?.mode === "live_sms") setOtp("");
              } catch {
                /* fallback to sandbox OTP */
              }
              setStep("otp");
            }}
          >
            {t("ส่งรหัส OTP", "Continue with SMS")}
          </Button>
          {err && <p className="text-xs text-red-600">{err}</p>}

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs font-medium text-slate-500">
              {t("เลือกบัญชีที่ลงทะเบียนไว้", "Quick sign-in")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_ACCOUNTS.map((a) => (
                <button
                  key={a.phone}
                  type="button"
                  onClick={() => {
                    setPhone(a.phone);
                    setStep("otp");
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800"
                >
                  {l(a.label)}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4 pt-2">
          <p className="text-sm text-slate-600">
            {t(`กรอกรหัส OTP ที่ส่งไปยัง ${phone}`, `Enter the 6-digit code sent to ${phone}`)}
          </p>
          <Field label="OTP" hint={t("รหัสยืนยัน: 123456", "Verification code: 123456")} error={err ?? undefined}>
            <Input
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              className="text-center text-lg font-semibold tracking-[0.35em] tabular"
              autoFocus
            />
          </Field>
          {!QUICK_ACCOUNTS.some((a) => a.phone === phone.replace(/\D/g, "")) && (
            <Field label={t("ชื่อของคุณ (สำหรับบัญชีใหม่)", "Your name (new account)")}>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("เช่น สมชาย ใจดี", "e.g. Alex Chen")} />
            </Field>
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setStep("phone")}>
              {t("ย้อนกลับ", "Back")}
            </Button>
            <Button type="submit" loading={loading} className="flex-1">
              {t("ยืนยันเข้าสู่ระบบ", "Verify & sign in")}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
