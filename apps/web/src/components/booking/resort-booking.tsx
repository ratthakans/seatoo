"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Loader2, ShieldCheck } from "lucide-react";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { addDays } from "@seatoo/domain/clock";
import { thb } from "@seatoo/domain/format";
import type { PassengerManifestEntry } from "@seatoo/domain/types";
import { label } from "@seatoo/design-tokens";
import { useT } from "@/components/shared/providers";
import { Button, Card, Counter, Field, Input, Segmented, Stepper } from "@/components/shared/ui";
import {
  ApiError,
  conciergeApi,
  errorText,
  type EligibilityList,
  type FlightAvailability,
  type GuestBooking,
  type GuestQuote,
} from "./concierge-api";
import { ConciergePay } from "./concierge-pay";
import { ReturnBoatPicker, type ReturnBoatChoice } from "./return-boat-picker";
import { EligibilityResult } from "./flight-check";
import { canBookFlight, RECHECK_FLIGHT_ERRORS } from "./availability";
import { saveGuestKey } from "./guest-key";
import { idempotencyKeyFor } from "./idempotency";
import { BoatFlightPicker, ReturnFlightSuggestions } from "./flight-suggestions";
import { DEFAULT_PAX, parsePrefill } from "./resort-links";
import { keepWords } from "@/components/website/keep-words";

function bangkokToday() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
}

type Step = "flight" | "details" | "pay";

export function ResortBooking({
  resortSlug,
  resortName,
  initialFlight = "",
  initialDate = "",
  initialPax = DEFAULT_PAX,
}: {
  /** Partner resort slug; omitted on `/book` for direct bookings from any Koh Lipe stay. */
  resortSlug?: string;
  resortName?: string;
  /** From `?flight=` (W-4) — already validated by the page; checked live like a typed value. */
  initialFlight?: string;
  /** From `?date=` (W-4). */
  initialDate?: string;
  /** From `?pax=` (W-6) — still clamped to the seats left on the flight below. */
  initialPax?: number;
}) {
  const { t, l, lang } = useT();
  const router = useRouter();
  const minDate = bangkokToday();

  const [step, setStep] = useState<Step>("flight");

  // Step 1 — flight
  const [flight, setFlight] = useState(() => parsePrefill({ flight: initialFlight }).flight);
  const [date, setDate] = useState(() => parsePrefill({ date: initialDate }, minDate).date);
  const [list, setList] = useState<EligibilityList | null>(null);
  const [checking, setChecking] = useState(false);
  const [avail, setAvail] = useState<FlightAvailability | null>(null);
  const [checkError, setCheckError] = useState("");
  const [pax, setPax] = useState(() => parsePrefill({ pax: initialPax }).pax);
  const [quote, setQuote] = useState<GuestQuote | null>(null);

  // Step 2 — details
  const [passengers, setPassengers] = useState<PassengerManifestEntry[]>([]);
  const [contact, setContact] = useState({ name: "", phone: "", whatsapp: "", email: "" });
  const [roomNumber, setRoomNumber] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [returnBoat, setReturnBoat] = useState<ReturnBoatChoice>("");
  const [pdpa, setPdpa] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Step 3 — pay
  const [booking, setBooking] = useState<GuestBooking | null>(null);
  const [guestKey, setGuestKey] = useState<string | undefined>(undefined);

  // V-12: flights that make the boat + seats left, for the chosen date.
  useEffect(() => {
    if (!date) {
      setList(null);
      return;
    }
    let cancelled = false;
    conciergeApi
      .eligibleFlights(date)
      .then((r) => !cancelled && setList(r))
      .catch(() => !cancelled && setList(null));
    return () => {
      cancelled = true;
    };
  }, [date]);

  // Live eligibility + seats as the guest types.
  useEffect(() => {
    const code = flight.replace(/\s+/g, "").toUpperCase();
    setAvail(null);
    setCheckError("");
    setFormError("");
    if (code.length < 3 || !date) return;
    let cancelled = false;
    const id = window.setTimeout(async () => {
      setChecking(true);
      try {
        const r = await conciergeApi.availability(code, date);
        if (!cancelled) setAvail(r);
      } catch (e) {
        if (!cancelled) setCheckError(e instanceof ApiError ? e.code : "server_error");
      } finally {
        if (!cancelled) setChecking(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [flight, date]);

  // R-21: `tooLateToday` from the API also blocks the flight for today.
  const bookable = canBookFlight(avail);
  // A typed/prefilled flight is still being checked — don't flash the flight list meanwhile.
  const pendingCheck = flight.replace(/\s+/g, "").length >= 3 && !!date && !avail && !checkError;
  const maxPax = bookable ? Math.min(CONCIERGE.maxPaxPerBooking, avail.seatsLeft) : CONCIERGE.maxPaxPerBooking;

  useEffect(() => {
    if (pax > maxPax) setPax(maxPax);
  }, [maxPax, pax]);

  useEffect(() => {
    if (!bookable) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    conciergeApi
      .quote(pax, resortSlug)
      .then((q) => !cancelled && setQuote(q))
      .catch(() => !cancelled && setQuote(null));
    return () => {
      cancelled = true;
    };
  }, [bookable, pax, resortSlug]);

  // Keep one passenger row per traveller.
  useEffect(() => {
    setPassengers((prev) => Array.from({ length: pax }, (_, i) => prev[i] ?? { fullName: "", idNumber: "", nationality: "INTL" as const }));
  }, [pax]);

  useEffect(() => {
    if (date && (!returnDate || returnDate <= date)) setReturnDate(addDays(date, 3));
  }, [date, returnDate]);

  const goDetails = () => {
    if (!bookable) return;
    setStep("details");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!avail) return;
    setFormError("");
    if (!pdpa) {
      setFormError(errorText("pdpa_required", lang));
      return;
    }
    setSubmitting(true);
    try {
      const body = {
        flightCode: avail.eligibility.flightCode,
        date,
        returnDate,
        returnBoat: returnBoat || undefined,
        resortSlug: resortSlug || undefined,
        roomNumber: roomNumber.trim() || undefined,
        contact: {
          name: contact.name.trim(),
          phone: contact.phone.trim(),
          whatsapp: contact.whatsapp.trim() || undefined,
          email: contact.email.trim() || undefined,
        },
        passengers: passengers.map((p) => ({ ...p, fullName: p.fullName.trim(), idNumber: p.idNumber.trim() })),
        pdpaAccepted: true,
      };
      // R-23: same body (retry / double tap) → same key → the API returns the booking it already made.
      const { booking, guestKey } = await conciergeApi.createBooking(body, idempotencyKeyFor(body));
      // R-18: this browser made the booking — keep its key so the ticket opens with full details.
      saveGuestKey(booking.code, guestKey);
      setGuestKey(guestKey);
      setBooking(booking);
      setStep("pay");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "server_error";
      setFormError(errorText(code, lang));
      if (RECHECK_FLIGHT_ERRORS.has(code)) {
        // Re-check live availability and send the guest back to pick again.
        setStep("flight");
        conciergeApi
          .availability(avail.eligibility.flightCode, date)
          .then(setAvail)
          .catch(() => {});
      }
    } finally {
      setSubmitting(false);
    }
  }

  const onPaid = useCallback(() => {
    if (booking) router.push(`/booking/${booking.code}`);
  }, [booking, router]);

  // A2: the hold ran out on the pay step → ask the API what happened (it may have been paid in another tab,
  // or released). Still unpaid → the countdown re-syncs; anything else → the ticket explains it.
  const bookingCode = booking?.code;
  const onHoldExpired = useCallback(async () => {
    if (!bookingCode) return;
    try {
      const next = await conciergeApi.booking(bookingCode, guestKey);
      if (next.booking.status === "pending_payment" && (next.booking.holdSecondsLeft ?? 0) > 0) setBooking(next.booking);
      else router.push(`/booking/${bookingCode}`);
    } catch {
      router.push(`/booking/${bookingCode}`);
    }
  }, [bookingCode, guestKey, router]);

  const steps = [t("เที่ยวบิน", "Flight"), t("ผู้เดินทาง", "Travellers"), t("ชำระเงิน", "Pay")];
  const stepIndex = step === "flight" ? 0 : step === "details" ? 1 : 2;

  return (
    <div className="space-y-5">
      <Stepper steps={steps} current={stepIndex} />

      {step === "flight" && (
        <Card className="space-y-5 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t("เที่ยวบินที่ลงหาดใหญ่ของคุณ", "Your flight into Hat Yai")}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {resortName
                ? t(
                    `รถตู้รอรับที่ Gate 4 สนามบินหาดใหญ่ (HDY) มีเจ้าหน้าที่ SEATOO ดูแลที่ท่าเรือปากบารา พาไปถึง ${resortName} บนเกาะหลีเป๊ะ`,
                    `A van at Hat Yai airport (HDY) Gate 4, a SEATOO Host at Pak Bara pier, and on to ${resortName} on Koh Lipe.`,
                  )
                : t(
                    "รถตู้รอรับที่ Gate 4 สนามบินหาดใหญ่ (HDY) มีเจ้าหน้าที่ SEATOO ดูแลที่ท่าเรือปากบารา ส่งถึงหน้าหาดบนเกาะหลีเป๊ะ",
                    "A van at Hat Yai airport (HDY) Gate 4, a SEATOO Host at Pak Bara pier, and on to your beach on Koh Lipe.",
                  )}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("เลขเที่ยวบิน", "Flight number")}>
              <Input
                value={flight}
                onChange={(e) => setFlight(e.target.value.toUpperCase().slice(0, 8))}
                placeholder="FD3102"
                autoCapitalize="characters"
                autoComplete="off"
              />
            </Field>
            <Field label={t("วันที่ลงหาดใหญ่", "Arrival date")}>
              <Input type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>

          {checking && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("กำลังตรวจสอบเที่ยวบิน…", "Checking your flight…")}
            </p>
          )}
          {checkError && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorText(checkError, lang)}</p>}
          {formError && !checkError && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
          {avail && <EligibilityResult result={avail} list={list} onPickLaterDate={() => setDate(addDays(minDate, 1))} />}

          {list && !bookable && !pendingCheck && (
            <BoatFlightPicker list={list} date={list.date} selected={flight} onPick={(code) => setFlight(code)} />
          )}

          {bookable && (
            <div className="space-y-4 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t("จำนวนผู้เดินทาง", "Travellers")}</p>
                  <p className="text-xs text-slate-500">{t(`สูงสุด ${maxPax} ท่านสำหรับเที่ยวบินนี้`, `Up to ${maxPax} on this flight`)}</p>
                </div>
                <Counter value={pax} onChange={setPax} min={1} max={maxPax} />
              </div>

              {quote ? (
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-baseline justify-between">
                    <p className="text-sm text-slate-600">
                      {thb(quote.pricePerPerson)} × {quote.pax}{" "}
                      {t("ท่าน · ไป–กลับ", quote.pax === 1 ? "person · round trip" : "people · round trip")}
                    </p>
                    <p className="text-2xl font-bold tabular text-slate-900">{thb(quote.total)}</p>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                    {quote.product.included.map((x, idx) => {
                      const text =
                        idx === 3
                          ? t(
                              "ทีม SEATOO ประสานการรับส่งถึงหน้าหาดบนเกาะหลีเป๊ะ และแจ้งคุณทาง WhatsApp",
                              "The SEATOO team coordinates your arrival to your beach on Koh Lipe and keeps you posted on WhatsApp",
                            )
                          : l(x);
                      return (
                        <li key={x.en} className="flex gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          {text}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-3 text-xs text-slate-500">
                    {t(
                      `ไม่รวมค่าธรรมเนียมอุทยานฯ ตะรุเตา ชำระเองที่ท่าเรือ (ต่างชาติ ${thb(CONCIERGE.parkFeeIntlOnSite)} / ไทย ${thb(CONCIERGE.parkFeeThaiOnSite)} ต่อท่าน)`,
                      `Not included: Tarutao National Park fee, paid on site (${thb(CONCIERGE.parkFeeIntlOnSite)} per foreign visitor / ${thb(CONCIERGE.parkFeeThaiOnSite)} Thai).`,
                    )}
                  </p>
                </div>
              ) : (
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> {t("กำลังคำนวณราคา…", "Getting your price…")}
                </p>
              )}

              <Button variant="accent" size="lg" block onClick={goDetails} disabled={!quote}>
                {t("ต่อไป: ข้อมูลผู้เดินทาง", "Next: traveller details")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </Card>
      )}

      {step === "details" && avail && (
        <form onSubmit={submit} className="space-y-5">
          <Summary avail={avail} date={date} quote={quote} />

          <Card className="space-y-5 p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{t("ผู้เดินทาง", "Travellers")}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {t(
                  "ใช้สำหรับรายชื่อผู้โดยสารที่ต้องแจ้งกรมเจ้าท่า กรอกตามพาสปอร์ตหรือบัตรประชาชน",
                  "Needed for the Marine Department passenger manifest. Enter names as on the passport or ID.",
                )}
              </p>
            </div>
            {passengers.map((p, i) => (
              <div key={i} className="space-y-3 rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-800">{t(`ผู้เดินทางคนที่ ${i + 1}`, `Traveller ${i + 1}`)}</p>
                <Field label={t("ชื่อ–นามสกุล", "Full name")}>
                  <Input
                    required
                    autoComplete={i === 0 ? "name" : "off"}
                    value={p.fullName}
                    onChange={(e) => setPassengers((ps) => ps.map((x, j) => (j === i ? { ...x, fullName: e.target.value } : x)))}
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("เลขพาสปอร์ต / บัตรประชาชน", "Passport / ID number")}>
                    <Input
                      required
                      autoComplete="off"
                      value={p.idNumber}
                      onChange={(e) => setPassengers((ps) => ps.map((x, j) => (j === i ? { ...x, idNumber: e.target.value } : x)))}
                    />
                  </Field>
                  <Field label={t("สัญชาติ", "Nationality")}>
                    <Segmented
                      value={p.nationality}
                      onChange={(v) => setPassengers((ps) => ps.map((x, j) => (j === i ? { ...x, nationality: v } : x)))}
                      className="h-11 w-full items-center"
                      options={[
                        { value: "INTL", label: t("ต่างชาติ", "International") },
                        { value: "TH", label: t("ไทย", "Thai") },
                      ]}
                    />
                  </Field>
                </div>
              </div>
            ))}
          </Card>

          <Card className="space-y-4 p-5 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">{t("ผู้ติดต่อ", "Contact")}</h2>
            <Field label={t("ชื่อ", "Name")}>
              <Input required autoComplete="name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("เบอร์โทร (รวมรหัสประเทศ)", "Phone (with country code)")}>
                <Input
                  required
                  type="tel"
                  autoComplete="tel"
                  placeholder={t("081-234-5678", "+66 81 234 5678")}
                  value={contact.phone}
                  onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                />
              </Field>
              <Field label="WhatsApp" hint={t("เราจะส่งอัปเดตการเดินทางทาง WhatsApp", "We send trip updates on WhatsApp")}>
                <Input
                  type="tel"
                  placeholder={t("ถ้าต่างจากเบอร์โทร", "If different from phone")}
                  value={contact.whatsapp}
                  onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })}
                />
              </Field>
            </div>
            <Field label={t("อีเมล", "Email")}>
              <Input
                type="email"
                autoComplete="email"
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
              />
            </Field>
            <Field
              label={
                resortName
                  ? t("เลขห้อง / วิลล่า (ไม่บังคับ)", "Room / Villa number (optional)")
                  : t("ชื่อที่พักบนเกาะหลีเป๊ะ / เลขห้อง (ไม่บังคับ)", "Koh Lipe resort / room (optional)")
              }
              hint={
                resortSlug
                  ? t(
                      "ทีม SEATOO ใช้ข้อมูลนี้ประสานการรับเมื่อถึงเกาะกับฟร้อนท์รีสอร์ต",
                      "The SEATOO team uses this to coordinate your arrival with the resort front desk.",
                    )
                  : t("ทีม SEATOO ใช้ข้อมูลนี้ประสานการรับเมื่อถึงเกาะ", "The SEATOO team uses this information to coordinate your arrival.")
              }
            >
              <Input
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value.slice(0, 40))}
                placeholder={resortName ? t("เช่น ห้อง 4", "e.g. Villa 4") : t("เช่น ชื่อที่พัก / ห้อง 12", "e.g. your resort / room 12")}
              />
            </Field>
            <Field label={t("วันเดินทางกลับจากเกาะหลีเป๊ะ", "Return date from Koh Lipe")}>
              <Input
                type="date"
                required
                min={date ? addDays(date, 1) : minDate}
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
            </Field>
            <div className="space-y-2">
              <p id="return-boat-label" className="text-sm font-medium text-slate-700">
                {keepWords(t("รอบเรือขากลับจากเกาะหลีเป๊ะ", "Return boat from Koh Lipe"))}
              </p>
              <p className="text-xs text-slate-500">
                {keepWords(
                  t(
                    "รถของเรารอรับที่ท่าเรือปากบาราแล้วพาไปสนามบินหาดใหญ่ เลือกรอบที่ทันเที่ยวบินขากลับของคุณ",
                    "Our van meets your boat at Pak Bara and drives you to Hat Yai airport. Pick the boat that makes your flight home.",
                  ),
                )}
              </p>
              <ReturnBoatPicker value={returnBoat} onChange={setReturnBoat} allowLater labelledBy="return-boat-label" />
            </div>

            {list && <ReturnFlightSuggestions flights={list.returnFlights} returnDate={returnDate || undefined} />}

            <label className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={pdpa}
                onChange={(e) => setPdpa(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand-800"
              />
              <span>
                {t("ฉันยอมรับ", "I agree to the ")}
                <Link href="/terms" target="_blank" className="font-medium text-brand-800 underline">
                  {t("ข้อกำหนดการให้บริการ", "Terms of Service")}
                </Link>
                {t(" และ ", " and ")}
                <Link href="/privacy" target="_blank" className="font-medium text-brand-800 underline">
                  {t("นโยบายความเป็นส่วนตัว (PDPA)", "Privacy Policy (PDPA)")}
                </Link>
                {t(
                  " และยินยอมให้ส่งข้อมูลผู้เดินทางให้กรมเจ้าท่าและผู้ให้บริการรถ–เรือเพื่อการเดินทางนี้",
                  ", and consent to sharing traveller details with the Marine Department and the van and boat operators for this trip.",
                )}
              </span>
            </label>

            {formError && (
              <p
                role="alert"
                aria-live="assertive"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"
              >
                {formError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="shrink-0 whitespace-nowrap sm:min-w-[8.5rem]"
                onClick={() => setStep("flight")}
              >
                <ArrowLeft className="h-4 w-4 shrink-0" /> {label("action.back", lang)}
              </Button>
              <Button type="submit" variant="accent" size="lg" block loading={submitting}>
                {t("ต่อไป: ชำระเงิน", "Next: payment")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        </form>
      )}

      {step === "pay" && booking && avail && (
        <div className="space-y-5">
          <Summary
            avail={avail}
            date={date}
            quote={quote}
            code={booking.code}
            total={booking.quote.total}
            pax={booking.quote.pax}
            stayLabel={resortName ?? (roomNumber.trim() || undefined)}
            roomLabel={resortName && roomNumber.trim() ? roomNumber.trim() : undefined}
            returnBoat={booking.returnBoat}
          />
          <Card className="space-y-4 p-5 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">{t("ชำระเงิน", "Payment")}</h2>
            <ConciergePay
              code={booking.code}
              total={booking.quote.total}
              holdExpiresAt={booking.holdExpiresAt}
              holdSecondsLeft={booking.holdSecondsLeft}
              syncKey={booking}
              guestKey={guestKey}
              onPaid={onPaid}
              onHoldExpired={onHoldExpired}
            />
          </Card>
          <p className="text-center text-xs text-slate-500">
            {t("การจองของคุณ: ", "Your booking: ")}
            <Link href={`/booking/${booking.code}`} className="font-semibold text-brand-800 underline">
              {booking.code}
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}

function Summary({
  avail,
  date,
  quote,
  code,
  total,
  pax,
  stayLabel,
  roomLabel,
  returnBoat,
}: {
  avail: FlightAvailability;
  date: string;
  quote: GuestQuote | null;
  code?: string;
  total?: number;
  pax?: number;
  stayLabel?: string;
  roomLabel?: string;
  returnBoat?: string | null;
}) {
  const { t } = useT();
  const e = avail.eligibility;
  const paxCount = pax ?? quote?.pax;
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm">
      <div className="min-w-0 space-y-0.5">
        <p className="font-semibold text-brand-900">
          {e.flightCode} · {date}
          {paxCount ? ` · ${t(`${paxCount} ท่าน`, `${paxCount} pax`)}` : ""}
        </p>
        <p className="text-xs text-brand-800/80">
          {t(
            `ลง ${e.scheduledArrival} · เรือ ${e.boat} · ตัดรับ ${e.cutoff}`,
            `Lands ${e.scheduledArrival} · ${e.boat} boat · cutoff ${e.cutoff}`,
          )}
          {code ? ` · ${code}` : ""}
        </p>
        {(stayLabel || returnBoat) && (
          <p className="text-xs text-brand-800/90">
            {stayLabel ? `${stayLabel}${roomLabel ? ` (${roomLabel})` : ""}` : ""}
            {stayLabel && returnBoat ? " · " : ""}
            {returnBoat ? t(`เรือกลับ ${returnBoat}`, `Return boat ${returnBoat}`) : ""}
          </p>
        )}
      </div>
      <div className="shrink-0 text-right">
        <p className="flex items-center justify-end gap-1 text-[11px] font-medium text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" /> {t("รับประกัน", "Guaranteed")}
        </p>
        <p className="text-lg font-bold tabular text-slate-900">{thb(total ?? quote?.total ?? 0)}</p>
      </div>
    </div>
  );
}
