"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CarFront,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  MessageCircle,
  Plane,
  ReceiptText,
  Ship,
  Users,
} from "lucide-react";
import { AUTO_OPS_CONFIG, CONCIERGE } from "@seatoo/domain/concierge";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { findResort } from "@seatoo/domain/resorts";
import { fmtDate, thb } from "@seatoo/domain/format";
import { useT } from "@/components/shared/providers";
import { label, toneOf } from "@seatoo/design-tokens";
import { Button, Card, Field, Input, Skeleton } from "@/components/shared/ui";
import { RouteGraphic } from "@/components/shared/route-graphic";
import { ApiError, conciergeApi, errorText, type GuestBooking, type GuestBookingView, type GuestGuarantee } from "./concierge-api";
import { forgetGuestKey, readGuestKey, saveGuestKey, takeKeyFromAddressBar } from "./guest-key";
import { ConciergePay } from "./concierge-pay";
import { GuaranteeNote } from "./guarantee-note";
import { BookingStatusPill } from "./status-pill";
import { TicketQr } from "./ticket-qr";
import { IslandGuide } from "./island-guide";
import { ReturnBoatCard } from "./return-boat-card";
import { canChooseReturnBoat, returnBoatNeededSoon } from "./return-boat";
import { bangkokToday } from "@/components/account/trips";

type Data = GuestBookingView;

export function BookingTicket({ code }: { code: string }) {
  const { t, l, lang } = useT();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  // P-18: going home today/tomorrow with no boat yet → the return-boat card comes first (the day-before
  // WhatsApp lands here). Decided on the first load only, so the card doesn't jump away once saved.
  const [boatFirst, setBoatFirst] = useState<boolean | null>(null);

  // R-18: the guest key for this code (from our own booking, the WhatsApp/email `?k=` link, or a signed-in owner).
  const [guestKey, setGuestKey] = useState<string | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      takeKeyFromAddressBar(code); // `?k=` → saved, and gone from the address bar
      const key = readGuestKey(code);
      const next = await conciergeApi.booking(code, key);
      if (next.access === "owner" && next.guestKey) saveGuestKey(code, next.guestKey);
      else if (next.access === "public" && key) forgetGuestKey(code); // the saved key isn't valid for this code
      setGuestKey(next.access === "owner" ? (next.guestKey ?? key) : undefined);
      setData(next);
      setBoatFirst((first) => first ?? returnBoatNeededSoon(next.booking, bangkokToday()));
      setError("");
    } catch (e) {
      setError(e instanceof ApiError ? e.code : "server_error");
    }
  }, [code]);

  useEffect(() => {
    load();
  }, [load]);

  if (error && !data) {
    return (
      <Card className="space-y-3 p-6 text-center">
        <p className="text-sm text-slate-700">{errorText(error, lang)}</p>
        <Button variant="outline" onClick={load}>
          {label("action.retry", lang)}
        </Button>
      </Card>
    );
  }
  if (!data) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label={t("กำลังโหลดการจอง", "Loading your booking")}>
        <Card className="overflow-hidden">
          <div className="bg-brand-900/90 px-5 py-6">
            <Skeleton className="h-3 w-24 bg-white/15" />
            <Skeleton className="mt-2 h-8 w-44 bg-white/20" />
            <Skeleton className="mt-6 h-10 w-full max-w-sm bg-white/15" />
          </div>
          <div className="grid grid-cols-3 divide-x divide-stone-hairline border-b border-stone-hairline p-4">
            <Skeleton className="mx-auto h-10 w-16" />
            <Skeleton className="mx-auto h-10 w-16" />
            <Skeleton className="mx-auto h-10 w-16" />
          </div>
          <div className="space-y-3 p-5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-20 w-full" />
        </Card>
      </div>
    );
  }

  const { booking: b, guarantee: g } = data;
  const masked = data.access === "public";
  const resort = b.source.type === "resort" ? findResort(b.source.resortSlug) : undefined;
  const showQr = b.status === "confirmed" || b.status === "completed";
  const returnBoatCard = canChooseReturnBoat(b, bangkokToday()) && (
    <ReturnBoatCard
      key={b.returnBoat ?? ""}
      booking={b}
      guestKey={guestKey}
      onSaved={(booking) => setData((d) => (d ? { ...d, booking } : d))}
    />
  );

  return (
    <div className="space-y-5">
      {masked && (
        // R-18: the code alone (it is on the QR) shows a short version of the booking.
        <p
          data-testid="ticket-masked"
          className="flex items-start gap-2 rounded-xl border border-stone-hairline bg-white px-4 py-3 text-sm text-slate-600"
        >
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
          {t(
            "เพื่อความเป็นส่วนตัว เราซ่อนชื่อและเบอร์ติดต่อบางส่วน เปิดลิงก์จาก WhatsApp หรืออีเมลของคุณเพื่อดูรายละเอียดทั้งหมด",
            "For privacy, names and contact details are partly hidden. Open the link from your WhatsApp or email to see full details.",
          )}
        </p>
      )}

      {b.payment?.refundDue && (
        // R-22: money is owed back (paid after the hold ended, or paid twice).
        <div
          data-testid="refund-due"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <ReceiptText className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">{t("เรากำลังคืนเงินให้คุณ", "A refund is on its way")}</p>
            <p className="mt-1">
              {t(
                "การจองนี้มียอดเงินที่เราต้องคืนให้คุณ ทีม SEATOO จะติดต่อคุณเรื่องการคืนเงิน ไม่ต้องทำอะไรเพิ่ม",
                "We owe you money back for this booking. The SEATOO team will contact you about the refund — you don't need to do anything.",
              )}
            </p>
          </div>
        </div>
      )}

      {boatFirst && returnBoatCard}

      <Card className="overflow-hidden">
        <div className="bg-brand-900 px-5 py-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs uppercase tracking-wider text-brand-200">{t("รหัสการจอง", "Booking")}</p>
            <BookingStatusPill booking={b} />
          </div>
          {/* D-1: paid tickets carry the QR — right of the code on desktop, under it on phones. */}
          <div className="mt-1 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-mono text-2xl font-bold tracking-wide">{b.code}</p>
              {/* D-5: the shared route graphic replaces the "HDY → Pak Bara → Koh Lipe" line (its aria-label reads the stops). */}
              <RouteGraphic lang={lang} tone="light" className="mt-7 max-w-sm" />
              {resort ? (
                <p className="mt-3 text-sm text-brand-100">
                  {t("ที่พัก:", "Staying at")} <span className="nobr">{resort.name}</span>
                  {b.roomNumber ? ` · ${b.roomNumber}` : ""}
                </p>
              ) : b.roomNumber ? (
                <p className="mt-3 text-sm text-brand-100">
                  {t("ที่พักปลายทาง:", "Drop-off stay:")} {b.roomNumber}
                </p>
              ) : null}
            </div>
            {showQr && <TicketQr code={b.code} />}
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-stone-hairline/80 text-center">
          <Cell icon={<Plane className="h-4 w-4" />} label={b.flight.code} value={b.flight.scheduledArrival} />
          <Cell icon={<Clock className="h-4 w-4" />} label={t("เวลาตัดรับ", "Cutoff")} value={b.cutoff} />
          <Cell icon={<Ship className="h-4 w-4" />} label={t("เรือปากบารา", "Boat")} value={b.boat} />
        </div>

        {/* Boarding pass perforated notch divider */}
        <div className="ticket-notch border-t border-dashed border-stone-hairline" aria-hidden="true" />

        {showQr && <LiveJourneyStrip booking={b} />}

        <dl className="space-y-2 px-5 py-4 text-sm">
          <Row label={t("วันเดินทางไป", "Arrival")} value={fmtDate(b.date, lang, { weekday: true, year: true })} />
          <Row label={t("วันเดินทางกลับ", "Return")} value={fmtDate(b.returnDate, lang, { weekday: true, year: true })} />
          <Row label={t("เรือขากลับ", "Return boat")} value={b.returnBoat ?? t("ยังไม่ได้เลือก", "Not chosen yet")} testId="return-boat" />
          <Row label={t("ผู้ติดต่อ", "Contact")} value={b.contact.name} />
          {b.roomNumber && (
            <Row label={resort ? t("ห้องพัก / วิลล่า", "Room / Villa") : t("ที่พักปลายทาง", "Koh Lipe stay")} value={b.roomNumber} />
          )}
          <Row label={t("ยอดชำระ", "Total")} value={thb(b.quote.total)} />
          {b.payment?.refund && (
            <Row
              label={t("การคืนเงิน", "Refund")}
              value={`${b.payment.refund.status === "done" ? t("คืนเงินแล้ว", "Refunded") : t("กำลังดำเนินการ", "Processing")} · ${thb(b.payment.refund.amountThb)}`}
            />
          )}
          <Row label={t("ค่าอุทยานฯ ชำระที่ท่าเรือ", "Park fee, paid on site")} value={thb(b.quote.parkFeeDueOnSite)} />
          {resort?.pontoonProtocol && (
            <Row label={t("การรับส่งหน้าโป๊ะ", "Pontoon handover")} value={label(`pontoon.${resort.pontoonProtocol}`, lang)} />
          )}
        </dl>
      </Card>

      {showQr && <AutoDispatchCard booking={b} guestKey={guestKey} onUpdated={(booking) => setData((d) => (d ? { ...d, booking } : d))} />}

      {b.status === "pending_payment" && (
        <Card className="space-y-4 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t("ชำระเงินเพื่อยืนยันการจอง", "Pay to confirm your booking")}</h2>
            <p className="mt-1 text-xs text-slate-500">
              {t("ถ้าคุณเพิ่งชำระเงิน อาจใช้เวลาสักครู่ในการยืนยัน", "If you've just paid, confirmation can take a moment.")}{" "}
              <button type="button" onClick={load} className="font-medium text-brand-800 underline">
                {t("รีเฟรช", "Refresh")}
              </button>
            </p>
          </div>
          <ConciergePay code={b.code} total={b.quote.total} holdExpiresAt={b.holdExpiresAt} onPaid={load} onHoldExpired={load} />
        </Card>
      )}

      {!boatFirst && returnBoatCard}

      {g && <GuaranteeStatusCard g={g} />}

      <Card className="space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <Users className="h-4 w-4 text-brand-700" /> {t("ผู้เดินทาง", "Travellers")}
        </h2>
        <ul className="divide-y divide-slate-100 text-sm">
          {b.passengers.map((p, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-2">
              <span className="font-medium text-slate-800">{p.fullName}</span>
              <span className="font-mono text-xs text-slate-500">
                {p.idNumber} · {p.nationality === "TH" ? t("ไทย", "Thai") : t("ต่างชาติ", "Intl")}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="font-semibold text-slate-900">{t("สิ่งที่รวมในราคา", "What's included")}</h2>
        <ul className="space-y-1.5 text-sm text-slate-700">
          {CONCIERGE.included.map((x, idx) => {
            const text =
              idx === 3
                ? t(
                    "ทีม SEATOO ประสานการรับส่งถึงหน้าหาดบนเกาะหลีเป๊ะ และแจ้งคุณทาง WhatsApp",
                    "The SEATOO team coordinates your arrival to your beach on Koh Lipe and keeps you posted on WhatsApp",
                  )
                : l(x);
            return (
              <li key={x.en} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {text}
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-slate-500">
          {t(
            `ไม่รวมค่าธรรมเนียมอุทยานแห่งชาติตะรุเตา ${thb(b.quote.parkFeeDueOnSite)} สำหรับการจองนี้ ชำระเองที่ท่าเรือ`,
            `Not included: Tarutao National Park fee, ${thb(b.quote.parkFeeDueOnSite)} for this booking, paid on site.`,
          )}
        </p>
      </Card>

      {/* V-5: paid tickets get "what to do on Koh Lipe" (journal guides + curated partners). */}
      {showQr && <IslandGuide code={b.code} />}

      <GuaranteeNote />

      <Button variant="outline" block href={SUPPORT_WHATSAPP}>
        <MessageCircle className="h-4 w-4" /> {t("ติดต่อ SEATOO ทาง WhatsApp", "Message SEATOO on WhatsApp")}
      </Button>
    </div>
  );
}

function LiveJourneyStrip({ booking: b }: { booking: GuestBooking }) {
  const { t } = useT();
  const dStatus = b.dispatch?.status;
  const stage1Done =
    Boolean(b.checkIn?.airport) || dStatus === "picked_up" || dStatus === "arrived_pier" || Boolean(b.telemetry?.guestMetDriverAt);
  const stage2Done = Boolean(b.checkIn?.pier) || dStatus === "arrived_pier";
  const stage3Done = Boolean(b.checkIn?.beach) || b.status === "completed";

  const steps = [
    { label: t("HDY Gate 4", "HDY Gate 4"), done: stage1Done },
    { label: t("ท่าเรือปากบารา", "Pak Bara Pier"), done: stage2Done },
    { label: t("หน้าหาดหลีเป๊ะ", "Lipe Beach"), done: stage3Done },
  ];

  return (
    <div className="border-b border-stone-hairline/70 bg-linen/70 px-5 py-3">
      <ol className="grid grid-cols-3 gap-2 text-center">
        {steps.map((s, idx) => (
          <li key={s.label} className="flex flex-col items-center gap-1">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold tabular transition-colors ${
                s.done ? "bg-emerald-600 text-white" : "border border-stone-hairline bg-white text-slate-500"
              }`}
            >
              {s.done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
            </span>
            <span className={`text-[11px] font-medium leading-tight ${s.done ? "text-emerald-800" : "text-slate-600"}`}>{s.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function AutoDispatchCard({
  booking: b,
  guestKey,
  onUpdated,
}: {
  booking: GuestBooking;
  /** R-18 proof. Without it the guest types the contact phone — we never send back the (masked) phone from the GET. */
  guestKey?: string;
  onUpdated: (b: GuestBooking) => void;
}) {
  const { t, lang } = useT();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState("");
  const needPhone = !guestKey;
  const d = b.dispatch;
  const status = d?.status ?? "unassigned";

  async function sendFeedback(feedback: "met_driver" | "needs_help") {
    setNote("");
    if (needPhone && !phone.trim()) {
      setNote(t("กรอกเบอร์โทรที่ใช้จองก่อน", "Enter the phone number you booked with first."));
      return;
    }
    setBusy(true);
    try {
      const res = await conciergeApi.gateFeedback(b.code, guestKey ? { feedback, key: guestKey } : { feedback, phone: phone.trim() });
      onUpdated(res.booking);
      if (feedback === "met_driver") {
        setNote(t("บันทึกเรียบร้อย ขอให้เดินทางปลอดภัยครับ", "Confirmed — have a smooth ride to Pak Bara!"));
      } else if (res.opsNotified) {
        setNote(
          res.alreadyAlerted
            ? t(
                "เราส่งแจ้งทีมปฏิบัติการไปแล้วเมื่อสักครู่ ทีมกำลังติดต่อกลับ หากด่วนโทรหรือทัก WhatsApp ด้านล่างได้ทันที",
                "Ops was already alerted moments ago and is reaching out. For urgent help, call or message WhatsApp below.",
              )
            : t("แจ้งทีมปฏิบัติการด่วนแล้ว ทีมจะติดต่อกลับทาง WhatsApp ทันที", "Ops alerted — our team is reaching out on WhatsApp right now."),
        );
      } else {
        setNote(
          t(
            "บันทึกคำขอแล้ว แต่ยังส่งแจ้งทีมอัตโนมัติไม่สำเร็จ — กรุณาโทรหรือทัก WhatsApp ทีมฉุกเฉินด้านล่างทันทีครับ",
            "Request recorded, but instant Ops alert could not be delivered — please call or message our WhatsApp desk below right away.",
          ),
        );
      }
    } catch (e) {
      setNote(errorText(e instanceof ApiError ? e.code : "server_error", lang));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4 p-5" data-testid="auto-dispatch-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <CarFront className="h-4 w-4 text-brand-700" />
          {t("รถตู้ · จุดรับสนามบินหาดใหญ่", "Van · HDY airport pickup")}
        </h2>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
          {label(`dispatch.${status}`, lang)}
        </span>
      </div>

      {d && needPhone && (
        <Field
          label={t("เบอร์โทรที่ใช้จอง", "Phone number you booked with")}
          hint={t("ใช้ยืนยันว่าเป็นผู้จองก่อนแจ้งทีมงาน", "So we know it's you before we alert the team.")}
        >
          <Input type="tel" autoComplete="tel" name="gate-feedback-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
      )}

      {d ? (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900">{d.driverName}</p>
            <p className="font-mono text-xs font-semibold text-brand-800">
              {t("ทะเบียนรถ:", "Plate:")} {d.vanPlate} · {t("รอบรถ:", "Van:")} {d.vanTime}
            </p>
            <p className="flex items-center gap-1 text-xs text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-brand-700" />
              {t(
                `จุดนัดพบ: ${d.pickupPoint} อาคารผู้โดยสารขาเข้า (มองหาป้าย SEATOO)`,
                `Meet at ${d.pickupPoint}, Arrivals (look for the SEATOO sign)`,
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy || Boolean(b.telemetry?.guestMetDriverAt)}
              onClick={() => sendFeedback("met_driver")}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {b.telemetry?.guestMetDriverAt ? t("เจอคนขับแล้ว", "Driver met") : t("เจอคนขับแล้ว", "Met driver")}
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => sendFeedback("needs_help")}>
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              {t("ยังไม่เจอคนขับ", "Can't find driver")}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-600">
          {t(
            `ระบบจะส่งชื่อคนขับ ทะเบียนรถ และปักหมุดจุดนัด ${AUTO_OPS_CONFIG.pickupGate} ให้คุณทาง WhatsApp และหน้านี้ก่อนเครื่องลงจอด — ที่ท่าเรือปากบาราพบ SEATOO Host ที่ ${AUTO_OPS_CONFIG.pierCounter}`,
            `We'll send your driver's name, van plate and ${AUTO_OPS_CONFIG.pickupGate} pickup pin via WhatsApp and here before you land. At Pak Bara pier, meet our SEATOO Host at ${AUTO_OPS_CONFIG.pierCounter}.`,
          )}
        </p>
      )}
      {note && <p className="text-xs font-medium text-brand-800">{note}</p>}
    </Card>
  );
}

function GuaranteeStatusCard({ g }: { g: GuestGuarantee }) {
  const { t, lang } = useT();
  const text: Record<GuestGuarantee["status"], string> = {
    on_track: t("เที่ยวบินของคุณเป็นไปตามกำหนด", "Your flight is on track."),
    at_risk: t(
      "เที่ยวบินของคุณอาจล่าช้า ทีมงานกำลังติดตามและจะแจ้งคุณทาง WhatsApp",
      "Your flight may be delayed. Our team is watching it and will update you on WhatsApp.",
    ),
    rebooked: t(
      `เราเลื่อนรอบเรือให้คุณแล้ว: ${g.newBoat ?? ""}${g.newBoatDate ? ` วันที่ ${g.newBoatDate}` : ""}`,
      `We've moved you to the ${g.newBoat ?? ""} boat${g.newBoatDate ? ` on ${g.newBoatDate}` : ""}.`,
    ),
    overnight_provided: t(
      `เราจัดที่พักใกล้ท่าเรือให้ 1 คืน${g.overnight ? ` ที่ ${g.overnight}` : ""} และเรือรอบเช้า${g.newBoat ? ` ${g.newBoat}` : ""}${g.newBoatDate ? ` วันที่ ${g.newBoatDate}` : ""}`,
      `We've arranged one night near the pier${g.overnight ? ` at ${g.overnight}` : ""} and the morning boat${g.newBoat ? ` at ${g.newBoat}` : ""}${g.newBoatDate ? ` on ${g.newBoatDate}` : ""}.`,
    ),
    force_majeure: t(
      "มีประกาศงดเดินเรือ เราจะเลื่อนรอบรถ–เรือให้โดยไม่มีค่าใช้จ่าย ค่าที่พักผู้เดินทางชำระเอง ทีมงานจะติดต่อคุณ",
      "Boats are suspended by the authorities. We'll rebook your van and boat for free; accommodation is paid by guests. Our team will contact you.",
    ),
    resolved: t("เรื่องนี้ได้รับการดูแลเรียบร้อยแล้ว", "This has been resolved."),
  };
  const tone =
    g.status === "at_risk" || g.status === "force_majeure"
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : "border-emerald-200 bg-emerald-50 text-emerald-900";
  return (
    <div className={`rounded-2xl border p-4 text-sm ${tone}`}>
      <p className="flex flex-wrap items-center justify-between gap-2 font-semibold">
        Seamless Arrival Guarantee
        <span className="text-xs font-semibold" style={{ color: toneOf("guarantee", g.status) }}>
          {label(`guarantee.${g.status}`, lang)}
        </span>
      </p>
      <p className="mt-1">{text[g.status]}</p>
    </div>
  );
}

function Cell({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0 px-1 py-3">
      {/* D-1: icon above the label so it never breaks mid-word at 375px. */}
      <p className="flex flex-col items-center gap-0.5 text-[11px] leading-tight text-slate-500">
        {icon}
        <span className="nobr">{label}</span>
      </p>
      <p className="mt-0.5 text-lg font-bold tabular text-slate-900">{value}</p>
    </div>
  );
}

function Row({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3" data-testid={testId}>
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{value}</dd>
    </div>
  );
}
