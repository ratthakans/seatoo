"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Bell, CheckCircle2, MapPin, Plane, Ship } from "lucide-react";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { loc, thb } from "@seatoo/domain/format";
import { ROUTES, type RouteId } from "@seatoo/domain/routes";
import type { Lang } from "@seatoo/domain/types";
import { Img, Rating } from "@/components/shared/ui";
import { PARTNER_RESORT_CARDS } from "@/components/booking/resort-links";

const ISLAND_PHOTOS: Record<RouteId, string> = {
  lipe: "/images/dest-koh-lipe.jpg",
  phangan: "/images/dest-koh-lanta.jpg",
  tao: "/images/dest-koh-tao.jpg",
  kood: "/images/dest-koh-kood.jpg",
  mak: "/images/dest-koh-kood.jpg",
  phiphi: "/images/dest-phi-phi.jpg",
  yaonoi: "/images/dest-koh-lanta.jpg",
};

const ISLAND_SEASON: Record<RouteId, { th: string; en: string }> = {
  lipe: { th: "สวย พ.ย.–เม.ย.", en: "Best Nov–Apr" },
  phangan: { th: "สวย มี.ค.–ก.ย.", en: "Best Mar–Sep" },
  tao: { th: "สวย มี.ค.–ก.ย.", en: "Best Mar–Sep" },
  kood: { th: "สวย พ.ย.–พ.ค.", en: "Best Nov–May" },
  mak: { th: "สวย พ.ย.–พ.ค.", en: "Best Nov–May" },
  phiphi: { th: "สวย พ.ย.–เม.ย.", en: "Best Nov–Apr" },
  yaonoi: { th: "สวย พ.ย.–เม.ย.", en: "Best Nov–Apr" },
};

/**
 * Island-first explorer for the website home page:
 * Step 1: pick an island (from @seatoo/domain/routes) →
 * Step 2: for live islands (Koh Lipe), filter & pick a partner resort;
 *         for coming-soon islands, preview the usual airport/pier route & join the real waitlist.
 */
export function IslandResortExplorer({ lang }: { lang: Lang }) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const [selectedId, setSelectedId] = useState<RouteId>("lipe");
  const [beach, setBeach] = useState<"all" | "sunrise" | "pattaya">("all");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneRoute, setDoneRoute] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selected = ROUTES.find((r) => r.id === selectedId) ?? ROUTES[0];
  const filteredResorts = PARTNER_RESORT_CARDS.filter((r) => {
    if (beach === "all") return true;
    const isSunrise = r.beach.en.toLowerCase().includes("sunrise");
    return beach === "sunrise" ? isSunrise : !isSunrise;
  });

  async function submitWaitlist(e: FormEvent) {
    e.preventDefault();
    const raw = contact.trim();
    if (!raw) {
      setError(t("กรุณากรอกอีเมลหรือเบอร์โทร / WhatsApp", "Please enter your email or phone / WhatsApp."));
      return;
    }
    setBusy(true);
    setError(null);
    const isEmail = raw.includes("@");
    try {
      const res = await fetch("/api/v1/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          route: selected.id,
          email: isEmail ? raw : undefined,
          phone: isEmail ? undefined : raw,
          lang,
          consent: true,
          source: "website_home",
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? "failed");
      }
      setDoneRoute(selected.id);
      setContact("");
    } catch {
      setError(t("ส่งข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", "Couldn't save your request. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Step 1: Island Selector */}
      <div>
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
          {t("1 · เลือกเกาะที่อยากไป", "1 · CHOOSE YOUR ISLAND")}
        </p>
        <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {ROUTES.map((route) => {
            const active = route.id === selected.id;
            const live = route.status === "live";
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => {
                  setSelectedId(route.id);
                  setBeach("all");
                  setError(null);
                }}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "border-brand-800 bg-brand-800 text-white shadow-sm"
                    : "border-stone-hairline bg-white text-neutral-800 hover:border-brand-300 hover:bg-brand-50/40"
                }`}
              >
                <span
                  aria-hidden
                  className={`h-2 w-2 rounded-full ${live ? "bg-emerald-400" : active ? "bg-white/60" : "bg-neutral-300"}`}
                />
                <span>{loc(route.island, lang)}</span>
                <span className={`text-[11px] font-medium ${active ? "text-white/80" : "text-neutral-500"}`}>
                  {live ? t("เปิดจอง", "Live") : t("เร็วๆ นี้", "Soon")}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Resorts (Live) OR Route Preview + Waitlist (Soon) */}
      {selected.status === "live" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
              {t(`2 · เลือกรีสอร์ตบน${loc(selected.island, lang)}`, `2 · PICK YOUR RESORT ON ${loc(selected.island, lang)}`)}
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", t("ทุกหาด", "All beaches")],
                  ["sunrise", t("หาดซันไรส์", "Sunrise Beach")],
                  ["pattaya", t("หาดพัทยา", "Pattaya Beach")],
                ] as const
              ).map(([key, labelText]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBeach(key)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    beach === key
                      ? "border-brand-700 bg-brand-50 text-brand-800"
                      : "border-stone-hairline bg-white text-neutral-600 hover:text-neutral-900"
                  }`}
                >
                  {labelText}
                </button>
              ))}
            </div>
          </div>

          <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {filteredResorts.map((r) => (
              <li key={r.slug} className="w-[78%] shrink-0 snap-start scroll-ml-4 sm:w-auto">
                <Link href={`/r/${encodeURIComponent(r.slug)}`} className="group block" data-resort-card={r.slug}>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-linen">
                    <Img src={r.image} alt={r.name} className="h-full w-full transition duration-700 ease-out group-hover:scale-105" />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-800 shadow-sm">
                      <MapPin className="h-3 w-3 text-brand-700" />
                      {loc(r.beach, lang)}
                    </span>
                  </div>
                  <div className="mt-3.5 space-y-1">
                    <Rating value={r.rating} reviews={r.reviews} className="text-xs" />
                    <h3 className="truncate text-base font-semibold text-neutral-900 group-hover:text-brand-700">{r.name}</h3>
                    <p className="line-clamp-1 text-xs text-neutral-500">{loc(r.summary, lang)}</p>
                    <p className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-coral-600 tabular">
                      {t(`จองรับส่ง ${thb(CONCIERGE.pricePerPerson)} / คน`, `Book transfer ${thb(CONCIERGE.pricePerPerson)} / person`)}
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="grid overflow-hidden rounded-3xl border border-stone-hairline bg-white shadow-card lg:grid-cols-12">
          <div className="relative min-h-[240px] lg:col-span-5">
            <Img src={ISLAND_PHOTOS[selected.id]} alt={loc(selected.island, lang)} className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-900/80 via-brand-900/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-white">
              <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur-md">{loc(ISLAND_SEASON[selected.id], lang)}</span>
              <span className="rounded-full bg-amber-500/90 px-3 py-1 text-white">{t("เปิดให้บริการเร็วๆ นี้", "Coming soon")}</span>
            </div>
          </div>
          <div className="space-y-5 p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">{loc(selected.province, lang)}</p>
              <h3 className="mt-1 text-2xl font-bold text-neutral-900">{loc(selected.island, lang)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{loc(selected.summary, lang)}</p>
            </div>
            <div className="grid gap-3 rounded-2xl border border-stone-hairline bg-linen p-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Plane className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-xs text-neutral-500">{t("สนามบินหลัก", "Usual airport")}</p>
                  <p className="font-semibold text-neutral-900">
                    {selected.airports.map((a) => `${loc(a.name, lang)} (${a.code})`).join(" / ")}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Ship className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-xs text-neutral-500">{t("ท่าเรือหลัก", "Mainland pier")}</p>
                  <p className="font-semibold text-neutral-900">{loc(selected.pier, lang)}</p>
                </div>
              </div>
            </div>
            {doneRoute === selected.id ? (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>
                  {t(
                    `บันทึกชื่อเรียบร้อย! เราจะแจ้งคุณทันทีที่เปิดเส้นทาง${loc(selected.island, lang)}`,
                    `You're on the list! We'll notify you as soon as ${loc(selected.island, lang)} opens.`,
                  )}
                </span>
              </div>
            ) : (
              <form onSubmit={submitWaitlist} className="space-y-2.5">
                <p className="text-xs font-semibold text-neutral-700">
                  {t(
                    "รายชื่อโรงแรมและราคาจะเปิดเมื่อทีม Host หน้างานพร้อม — ฝากอีเมลหรือเบอร์ไว้เพื่อรับแจ้งเตือนก่อนใคร",
                    "Partner resorts and pricing go live once our on-site Host & boat contracts are ready — get notified first.",
                  )}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder={t("อีเมล หรือ เบอร์โทร / WhatsApp", "Email or Phone / WhatsApp")}
                    className="h-11 flex-1 rounded-xl border border-stone-hairline bg-white px-3.5 text-sm text-neutral-900 outline-none focus:border-brand-700"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-coral-600 px-5 text-sm font-semibold text-white transition hover:bg-coral-700 disabled:opacity-60"
                  >
                    <Bell className="h-4 w-4" />
                    {busy ? t("กำลังบันทึก...", "Saving...") : t("แจ้งเตือนฉันเมื่อเปิดจอง", "Notify me")}
                  </button>
                </div>
                {error && <p className="text-xs text-red-600">{error}</p>}
              </form>
            )}
            <button
              type="button"
              onClick={() => setSelectedId("lipe")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800 hover:underline"
            >
              {t("อยากไปเที่ยวตอนนี้? ดูรีสอร์ตเกาะหลีเป๊ะ (เปิดจองแล้ว)", "Travelling soon? Explore Koh Lipe resorts (Live now)")}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
