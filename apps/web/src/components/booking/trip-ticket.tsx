"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Plane,
  RefreshCw,
  ShoppingBag,
  Users,
  Waves,
} from "lucide-react";
import { SUPPORT_PHONE, SUPPORT_WHATSAPP, TRY_ON, findDestination, findPartner } from "@seatoo/domain/catalog";
import { fmtDate, fmtDateTime, thb } from "@seatoo/domain/format";
import { Advisory, Split, Trip } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, Input, Modal } from "@/components/shared/ui";

const LEG_BADGE: Record<string, { tone: "neutral" | "brand" | "success" | "warning" | "danger"; th: string; en: string }> = {
  assigned: { tone: "neutral", th: "รอมอบหมาย/ยืนยัน", en: "Scheduled" },
  accepted: { tone: "brand", th: "ผู้ให้บริการรับงานแล้ว", en: "Confirmed" },
  checked_in: { tone: "warning", th: "เช็คอินแล้ว", en: "Checked in" },
  completed: { tone: "success", th: "เสร็จสิ้น", en: "Completed" },
  declined: { tone: "danger", th: "กำลังเปลี่ยนผู้ให้บริการ", en: "Reassigning" },
};

export function TripTicket({
  initialTrip,
  initialAdvisory,
  initialSplits,
}: {
  initialTrip: Trip;
  initialAdvisory?: Advisory;
  initialSplits: Split[];
}) {
  const { lang, t, l } = useT();
  const toast = useToast();

  const [trip, setTrip] = useState(initialTrip);
  const [advisory, setAdvisory] = useState(initialAdvisory);
  const [qrUrl, setQrUrl] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [delayModal, setDelayModal] = useState(false);
  const [delayNote, setDelayNote] = useState("");
  const [guideOpen, setGuideOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const dest = findDestination(trip.destination);

  useEffect(() => {
    QRCode.toDataURL(`SEATOO:${trip.code}`, {
      width: 300,
      margin: 2,
      color: { dark: "#0b3b5b", light: "#ffffff" },
    }).then(setQrUrl);
  }, [trip.code]);

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/trips/${trip.code}`);
      if (res.ok) {
        const d = await res.json();
        setTrip(d.trip);
        setAdvisory(d.advisory);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function patchTrip(action: string, extra?: Record<string, string>) {
    setBusy(action);
    try {
      const res = await fetch(`/api/trips/${trip.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast("error", t("ไม่สามารถดำเนินการได้", "Action failed"));
        return;
      }
      setTrip(d.trip);
      if (action === "report_delay") {
        setDelayModal(false);
        setDelayNote("");
        toast("success", t("แจ้งเที่ยวบินล่าช้าแล้ว ทีมงานกำลังจัดรอบใหม่ให้", "Delay reported — we're updating your transfer"));
      } else if (action === "cancel") {
        toast("info", t("ยกเลิกการจองเรียบร้อย", "Booking cancelled"));
      } else if (action === "buy_tryon") {
        toast("success", t("สั่งซื้อสินค้าเรียบร้อย จัดส่งถึงบ้านภายใน 3 วัน", "Ordered — delivering to your home in 3 days"));
      }
    } finally {
      setBusy(null);
    }
  }

  function downloadIcs() {
    const dtStart = trip.date.replace(/-/g, "") + "T080000";
    const dtEnd = trip.returnDate.replace(/-/g, "") + "T160000";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Seatoo//Travel//EN",
      "BEGIN:VEVENT",
      `UID:${trip.code}@seatoo.co`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:Seatoo · ${dest ? l(dest.name) : trip.destination} (${trip.code})`,
      `DESCRIPTION:Booking ${trip.code} for ${trip.travelers} travelers. Support: ${SUPPORT_PHONE}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Seatoo-${trip.code}.ics`;
    a.click();
  }

  async function downloadPng() {
    if (!qrUrl) return;
    const canvas = document.createElement("canvas");
    canvas.width = 840;
    canvas.height = 1120;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, 840, 1120);
    ctx.fillStyle = "#0b3b5b";
    ctx.fillRect(0, 0, 840, 230);

    ctx.fillStyle = "#7ab6d2";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("SEATOO · E-TICKET", 48, 60);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 52px sans-serif";
    ctx.fillText(trip.code, 48, 128);
    ctx.font = "24px sans-serif";
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`${trip.contact.name} · ${trip.travelers} pax · ${trip.date}`, 48, 178);

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(48, 260, 744, 340, 24);
    ctx.fill();

    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = reject;
      img.src = qrUrl;
    });
    ctx.drawImage(img, 80, 290, 280, 280);

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("1-QR Fast-Track Pass", 396, 356);
    ctx.fillStyle = "#475569";
    ctx.font = "22px sans-serif";
    ctx.fillText("Pier, pontoon & beach transfer included", 396, 404);
    ctx.fillText("Show this image offline at any checkpoint", 396, 444);

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(48, 630, 744, 350, 24);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("Itinerary", 80, 680);
    ctx.font = "20px sans-serif";
    ctx.fillStyle = "#334155";
    trip.legs.slice(0, 5).forEach((leg, i) => {
      ctx.fillText(`${leg.date} ${leg.time} — ${leg.title.en}`, 80, 730 + i * 46);
    });

    ctx.fillStyle = "#64748b";
    ctx.font = "20px sans-serif";
    ctx.fillText(`24/7 Support: ${SUPPORT_PHONE}`, 48, 1050);

    const a = document.createElement("a");
    a.download = `Seatoo-Ticket-${trip.code}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  }

  const advStyle =
    advisory?.level === "calm"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : advisory?.level === "moderate"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-red-200 bg-red-50 text-red-900";

  const tryOnItems = TRY_ON.filter((i) => trip.cart.tryOn.includes(i.id));

  return (
    <div className="space-y-6">
      {/* Sea advisory */}
      {advisory && (
        <div className={`flex items-start justify-between gap-3 rounded-2xl border p-4 ${advStyle}`}>
          <div className="flex items-start gap-2.5 text-sm">
            <Waves className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                {t("สภาพทะเล", "Sea conditions")}: {l(advisory.note)} ({advisory.wave})
              </p>
              <p className="mt-0.5 text-xs opacity-85">{l(advisory.zones)}</p>
            </div>
          </div>
          <button type="button" onClick={refresh} className="rounded-lg p-1.5 hover:bg-black/5" aria-label="refresh">
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      )}

      {/* Main Boarding Pass E-Ticket */}
      <div className="overflow-hidden rounded-3xl border border-[#e7e2d8] bg-white shadow-pop">
        <div className="bg-brand-900 px-6 py-6 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span>Seatoo Boarding Pass</span>
            </div>
            <Badge tone={trip.status === "cancelled" ? "danger" : "success"} dot>
              {trip.status === "confirmed"
                ? t("ยืนยันแล้ว", "Confirmed")
                : trip.status === "in_progress"
                  ? t("กำลังเดินทาง", "In progress")
                  : trip.status === "completed"
                    ? t("เสร็จสิ้น", "Completed")
                    : trip.status === "cancelled"
                      ? t("ยกเลิกแล้ว", "Cancelled")
                      : t("รอชำระเงิน", "Pending")}
            </Badge>
          </div>

          {/* Airline-style Route Codes */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3 sm:gap-5">
              <div>
                <p className="text-2xl font-bold tracking-tight sm:text-3xl">HDY</p>
                <p className="text-[11px] text-brand-200">{t("หาดใหญ่", "Hat Yai")}</p>
              </div>
              <span className="text-brand-300">→</span>
              <div>
                <p className="text-2xl font-bold tracking-tight sm:text-3xl">PBK</p>
                <p className="text-[11px] text-brand-200">{t("ปากบารา", "Pak Bara")}</p>
              </div>
              <span className="text-brand-300">→</span>
              <div>
                <p className="text-2xl font-bold tracking-tight text-emerald-300 sm:text-3xl">LPE</p>
                <p className="text-[11px] text-brand-200">{dest ? l(dest.name) : "Koh Lipe"}</p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[11px] uppercase tracking-wider text-brand-200">{t("รหัสตั๋ว", "Ticket ref")}</p>
              <h1 className="font-mono text-2xl font-bold tracking-wider">{trip.code}</h1>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-brand-100">
            <span>
              {trip.contact.name} · {trip.travelers} {t("ท่าน", "pax")}
            </span>
            <span className="tabular">
              {fmtDate(trip.date, lang)} – {fmtDate(trip.returnDate, lang)}
            </span>
          </div>
        </div>

        {/* QR + actions with perforated ticket notch */}
        <div className="ticket-notch flex flex-col items-center gap-6 border-b border-dashed border-[#d8d1c5] p-6 sm:flex-row">
          <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-3">
            {qrUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrUrl} alt={`QR ${trip.code}`} className="h-44 w-44" />
            ) : (
              <div className="h-44 w-44 animate-pulse rounded-lg bg-slate-100" />
            )}
          </div>
          <div className="flex-1 space-y-3 text-center sm:text-left">
            <h2 className="text-lg font-semibold text-slate-900">
              {t("แสดง QR นี้ที่จุดขึ้นรถและท่าเรือ", "Show this QR at pickup and pier check-in")}
            </h2>
            <p className="text-sm text-slate-600">
              {t(
                "รวมค่าเข้าท่าเรือ ค่าโป๊ะ และเรือส่งหน้าหาดแล้ว บันทึกภาพลงเครื่องไว้ใช้งานได้แม้ไม่มีสัญญาณ",
                "Pier, pontoon and beachfront longtail included. Save a copy to use offline at sea.",
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
              <Button size="sm" onClick={downloadPng}>
                <Download className="h-4 w-4" />
                {t("ดาวน์โหลดตั๋ว PNG", "Save PNG")}
              </Button>
              <Button size="sm" variant="outline" onClick={downloadIcs}>
                <CalendarPlus className="h-4 w-4" />
                {t("เพิ่มลงปฏิทิน", "Add to Calendar")}
              </Button>
            </div>
          </div>
        </div>

        {/* Live legs timeline */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              {t("กำหนดการเดินทาง (Live)", "Live itinerary")}
            </h3>
            <button onClick={refresh} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              {t("รีเฟรช", "Refresh")}
            </button>
          </div>

          <div className="space-y-3">
            {trip.legs.map((leg) => {
              const partner = findPartner(leg.partnerId);
              const badge = LEG_BADGE[leg.status] ?? LEG_BADGE.assigned;
              return (
                <div
                  key={leg.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-800 tabular">
                        <Clock className="h-3.5 w-3.5" /> {fmtDate(leg.date, lang)} · {leg.time}
                      </span>
                      <Badge tone={badge.tone} dot>
                        {lang === "en" ? badge.en : badge.th}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{l(leg.title)}</p>
                    <p className="text-xs text-slate-500">{l(leg.location)}</p>
                  </div>

                  {partner && (
                    <div className="text-xs sm:text-right">
                      <p className="font-semibold text-slate-800">{partner.name}</p>
                      <p className="text-slate-500">{partner.vehicle}</p>
                      <a
                        href={`tel:${partner.phone}`}
                        className="mt-0.5 inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                      >
                        <Phone className="h-3 w-3" /> {partner.phone}
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Travel-Day Arrival Cheat-Sheet */}
      <Card className="overflow-hidden border-[#e7e2d8]">
        <button
          type="button"
          onClick={() => setGuideOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#f8f6f1]"
        >
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 text-brand-700" />
            <div>
              <p className="text-sm font-semibold text-neutral-900">
                {t("คู่มือจุดนัดพบ & เตรียมตัววันเดินทาง", "Travel-day meeting points & arrival guide")}
              </p>
              <p className="text-xs text-neutral-500">
                {t(
                  "ประตู 3 สนามบินหาดใหญ่ (Hong Move EV) · เคาน์เตอร์ปากบารา · ลงโป๊ะหน้าหาด",
                  "HDY Gate 3 (Hong Move EV) · Pak Bara Desk · Beachfront pontoon",
                )}
              </p>
            </div>
          </div>
          <ChevronDown className={`h-5 w-5 text-neutral-400 transition ${guideOpen ? "rotate-180" : ""}`} />
        </button>

        {guideOpen && (
          <div className="space-y-3 border-t border-[#e7e2d8] bg-[#f8f6f1]/60 px-5 py-4 text-xs text-neutral-700">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold text-neutral-900">
                  1. {t("สนามบินหาดใหญ่ (HDY) — ประตู 3 ขาเข้า", "Hat Yai Airport (HDY) — Arrivals Gate 3")}
                </p>
                <p className="mt-0.5 text-neutral-600">
                  {t(
                    "รับกระเป๋าแล้วเดินออกประตู 3 มองหาจุดรับรอง Hong Move 100% EV โชว์ QR นี้ให้คนขับสแกนแล้วออกเดินทางได้ทันที",
                    "Exit Gate 3 after baggage claim and look for the Hong Move 100% EV bay. Show this QR to depart immediately.",
                  )}
                </p>
              </div>
              <a
                href="https://maps.google.com/?q=Hat+Yai+International+Airport"
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-700 hover:underline"
              >
                Maps <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="flex items-start justify-between gap-3 border-t border-[#e7e2d8] pt-3">
              <div>
                <p className="font-bold text-neutral-900">
                  2. {t("ท่าเรือปากบารา — เคาน์เตอร์ Seatoo Fast-Track", "Pak Bara Pier — Seatoo Fast-Track Desk")}
                </p>
                <p className="mt-0.5 text-neutral-600">
                  {t(
                    "ไม่ต้องต่อแถวซื้อตั๋วหรือจ่ายค่าเข้าท่าเรือ/อุทยานฯ ทีมงานเตรียมบัตรคิวเรือให้แล้ว สแกน 1-QR แล้วเดินเข้าช่องทางด่วนได้เลย",
                    "Skip the ticket and park-fee queues. Scan your 1-QR at our desk right by the pier gate to board.",
                  )}
                </p>
              </div>
              <a
                href="https://maps.google.com/?q=Pak+Bara+Pier+Satun"
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-700 hover:underline"
              >
                Maps <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="border-t border-[#e7e2d8] pt-3">
              <p className="font-bold text-neutral-900">3. {t("โป๊ะกลางทะเล → หน้าหาดรีสอร์ท", "Floating Pontoon → Resort Beachfront")}</p>
              <p className="mt-0.5 text-neutral-600">
                {t(
                  "แนะนำสวมรองเท้าแตะและกางเกงขาสั้น เพราะเรือหางยาวจะเทียบส่งลงหาดทรายหน้ารีสอร์ทโดยตรง กัปตันช่วยยกกระเป๋าและนำอุปกรณ์เช่ามาพร้อมเรือ",
                  "Wear sandals or shorts — your longtail lands directly on the beach sand in front of your resort with your bags and rental gear.",
                )}
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Split links */}
      {initialSplits.map((sp) => (
        <Link key={sp.id} href={`/split/${sp.id}`} className="block">
          <Card className="flex items-center justify-between gap-4 border-brand-200 bg-brand-50/50 p-4 transition hover:bg-brand-50">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-brand-700" />
              <div>
                <p className="text-sm font-semibold text-slate-900">{t("ลิงก์หารค่าเรือกับเพื่อน", "Split boat payment link")}</p>
                <p className="text-xs text-slate-600">
                  {t(
                    `จ่ายแล้ว ${sp.participants.filter((p) => p.paid).length}/${sp.slots} คน`,
                    `${sp.participants.filter((p) => p.paid).length}/${sp.slots} paid`,
                  )}{" "}
                  · {thb(sp.perPerson)}/{t("คน", "ea")}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-brand-800">{t("เปิดลิงก์ →", "Open →")}</span>
          </Card>
        </Link>
      ))}

      {/* Try-on purchase */}
      {tryOnItems.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShoppingBag className="h-4 w-4 text-brand-700" />
            {t("สินค้าที่ส่งไปให้ลองที่รีสอร์ท", "Resort try-on items")}
          </div>
          {tryOnItems.map((item) => {
            const bought = trip.purchasedTryOn.includes(item.id);
            return (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5">
                <div>
                  <p className="text-xs font-semibold text-brand-700">{item.brand}</p>
                  <p className="text-sm font-medium text-slate-900">
                    {l(item.name)} · <span className="tabular">{thb(item.price)}</span>
                  </p>
                </div>
                {bought ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {t("สั่งส่งกลับบ้านแล้ว", "Ordered for delivery")}
                  </Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={busy === "buy_tryon"}
                    onClick={() => patchTrip("buy_tryon", { itemId: item.id })}
                  >
                    {t("สั่งซื้อส่งกลับบ้าน", "Order for home delivery")}
                  </Button>
                )}
              </div>
            );
          })}
        </Card>
      )}

      {/* Activity log + Actions */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">{t("อัปเดตล่าสุด", "Activity log")}</h3>
          <ul className="space-y-2.5 text-xs">
            {[...trip.events]
              .reverse()
              .slice(0, 6)
              .map((ev, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span
                    className={`mt-1 h-2 w-2 shrink-0 rounded-full ${ev.kind === "success" ? "bg-emerald-500" : ev.kind === "warning" ? "bg-amber-500" : "bg-brand-500"}`}
                  />
                  <div>
                    <p className="text-slate-800">{l(ev.text)}</p>
                    <p className="text-slate-400">{fmtDateTime(ev.at, lang)}</p>
                  </div>
                </li>
              ))}
          </ul>
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">{t("จัดการการจอง & ช่วยเหลือ", "Manage & support")}</h3>
          <div className="flex flex-col gap-2">
            {trip.status !== "cancelled" && trip.status !== "completed" && !trip.delayReported && (
              <Button variant="outline" size="sm" onClick={() => setDelayModal(true)}>
                <Plane className="h-4 w-4" />
                {t("แจ้งเที่ยวบินล่าช้า", "Report flight delay")}
              </Button>
            )}
            <a
              href={`tel:${SUPPORT_PHONE}`}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Phone className="h-4 w-4 text-brand-700" />
              {t("ติดต่อศูนย์ช่วยเหลือ", "Call support")} {SUPPORT_PHONE}
            </a>
            <a
              href={`${SUPPORT_WHATSAPP}?text=${encodeURIComponent(`Hi Seatoo Concierge, I need help with booking ${trip.code}`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-sm font-semibold text-white hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              {t("แชต WhatsApp (24/7 Concierge)", "WhatsApp Concierge (EN/TH)")}
            </a>
            {(trip.status === "confirmed" || trip.status === "pending_payment") && (
              <Button
                variant="ghost"
                size="sm"
                className="text-red-600 hover:bg-red-50"
                loading={busy === "cancel"}
                onClick={() => patchTrip("cancel")}
              >
                <AlertTriangle className="h-4 w-4" />
                {t("ยกเลิกการจอง", "Cancel booking")}
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* Delay modal */}
      <Modal open={delayModal} onClose={() => setDelayModal(false)} title={t("แจ้งเที่ยวบินล่าช้า", "Report flight delay")} size="sm">
        <div className="space-y-4 pt-2">
          <p className="text-sm text-slate-600">
            {t(
              "ระบุเวลาเครื่องลงใหม่ ทีมงานจะจัดรอบรถตู้และสปีดโบ๊ทให้ใหม่โดยอัตโนมัติ",
              "Share your updated landing time and we'll automatically move you to the next van and boat.",
            )}
          </p>
          <Input
            value={delayNote}
            onChange={(e) => setDelayNote(e.target.value)}
            placeholder={t("เช่น ดีเลย์ 45 นาที ลง 08:50 น.", "e.g. Delayed 45m, landing 08:50")}
          />
          <Button block loading={busy === "report_delay"} onClick={() => patchTrip("report_delay", { note: delayNote })}>
            {t("ส่งแจ้งทีมงาน", "Notify operations")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
