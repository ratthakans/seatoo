/**
 * Concierge bookings, flight delay log and Guarantee cases (C-1..C-6), server side.
 * Validation and money are decided here — never by the client.
 */
import { DEFAULT_ROUTE, isRouteId, routeById, type RouteId } from "@seatoo/domain/routes";
import {
  CONCIERGE,
  PENDING_HOLD_MINUTES,
  type BookingSource,
  type CheckInPoint,
  type ConciergeBooking,
  CUTOFF_CONFIG,
  eligibilityFor,
  normalizeFlightCode,
  QUOTA_PER_FLIGHT,
  seatsLeftOnFlight,
  tooLateToday,
  SAME_DAY_LEAD_MIN,
} from "@seatoo/domain/concierge";
import { findPartner, findStay } from "@seatoo/domain/catalog";
import { FLIGHTS, isReturnBoat } from "@seatoo/domain/schedule";
import { canonicalPhone } from "@seatoo/domain/phone";
import { guestKey, ownsBooking, type GuestProof } from "./guest-access";
import { quoteConcierge } from "./quote";
import {
  canTransition,
  evaluateDelay,
  type GuaranteeCase,
  type GuaranteeStatus,
  overnightWithinCap,
  seatooPaysAccommodation,
} from "@seatoo/domain/guarantee";
import type { Database, FlightDelayRecord, PassengerManifestEntry } from "@seatoo/domain/types";
import type { LiveFlightItem } from "@seatoo/domain/flights";
import { bangkokNowHHMM, code, mutateDb, nowIso, readDb, today } from "./db";
import { pushLine, sendWhatsAppTemplate } from "./messaging";
import { sendBookingEmail } from "./notifications";
import { bookingConfirmedEmail } from "./emails";

/**
 * The route a booking/eligibility request is for (I-1): missing → Koh Lipe; unknown → 400 unknown_route;
 * not open for sale yet → 409 route_not_live.
 */
export function requireLiveRoute(raw: unknown): RouteId {
  const id = raw == null || raw === "" ? DEFAULT_ROUTE : raw;
  if (!isRouteId(id)) throw new BookingError("unknown_route");
  if (routeById(id)!.status !== "live") throw new BookingError("route_not_live", 409);
  return id;
}

export class BookingError extends Error {
  constructor(
    public code: string,
    public status = 400,
  ) {
    super(code);
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Max total hold from creation, however many payment attempts are made. */
const MAX_HOLD_MINUTES = 60;

/** "YYYY-MM-DD" that is a real calendar date (rejects 2026-13-45, 2027-02-30). */
export function isCalendarDate(s: unknown): s is string {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function holdUntil(fromMs = Date.now()) {
  return new Date(fromMs + PENDING_HOLD_MINUTES * 60000).toISOString();
}

/**
 * Release seats held by unpaid bookings whose hold has passed (P-8).
 * Runs lazily wherever quota or a booking is read, so no cron is needed.
 */
function holdLapsed(b: ConciergeBooking, now: number) {
  // bookings created before holds existed: give them one hold window from creation
  return b.status === "pending_payment" && Date.parse(b.holdExpiresAt ?? holdUntil(Date.parse(b.createdAt))) <= now;
}

function expireIn(db: Database, now = Date.now()) {
  let changed = 0;
  for (const b of db.bookings) {
    if (!holdLapsed(b, now)) continue;
    b.status = "cancelled";
    b.cancelReason = "payment_timeout";
    changed++;
  }
  return changed;
}

/** Current data with lapsed holds released. Takes the write lock only when something has lapsed. */
async function freshDb(now = Date.now()): Promise<Database> {
  const db = await readDb();
  if (!db.bookings.some((b) => holdLapsed(b, now))) return db;
  return mutateDb((d) => {
    expireIn(d, now);
    return d;
  });
}

export async function expireUnpaidBookings(now = Date.now()) {
  const db = await readDb();
  if (!db.bookings.some((b) => holdLapsed(b, now))) return 0;
  return mutateDb((d) => expireIn(d, now));
}

// ---------------------------------------------------------------------------
// Quota
// ---------------------------------------------------------------------------

function bookedPaxIn(db: Database, date: string, flightCode: string, exceptCode?: string) {
  const fc = normalizeFlightCode(flightCode);
  return db.bookings
    .filter((b) => b.date === date && b.flight.code === fc && b.status !== "cancelled" && b.code !== exceptCode)
    .reduce((s, b) => s + b.quote.pax, 0);
}

export async function bookedPaxOnFlight(date: string, flightCode: string, exceptCode?: string) {
  return bookedPaxIn(await freshDb(), date, flightCode, exceptCode);
}

/** Seats left on every known HDY flight for one date (V-12), from a single DB read. */
export async function seatsLeftByFlight(date: string): Promise<Record<string, number>> {
  const db = await freshDb();
  const out: Record<string, number> = {};
  for (const f of FLIGHTS) out[f.code] = seatsLeftOnFlight(bookedPaxIn(db, date, f.code));
  return out;
}

export async function flightAvailability(date: string, flightCode: string) {
  const eligibility = eligibilityFor(flightCode);
  const booked = await bookedPaxOnFlight(date, flightCode);
  return {
    eligibility,
    // R-21: today's van can no longer be arranged for this flight
    tooLateToday:
      !!eligibility.scheduledArrival && tooLateToday(date, today(), bangkokNowHHMM(), eligibility.scheduledArrival, sameDayLeadMin()),
    lastGuaranteedBoat: CUTOFF_CONFIG.lastGuaranteedBoat,
    quota: QUOTA_PER_FLIGHT,
    booked,
    seatsLeft: seatsLeftOnFlight(booked),
  };
}

// ---------------------------------------------------------------------------
// Create / read / pay
// ---------------------------------------------------------------------------

/**
 * R-21 lead time for same-day bookings. Smoke tests book "today" at any hour, so outside production
 * `SEATOO_SAME_DAY_LEAD_MIN` may change it (e.g. -1440 = never too late). Production always uses the rule.
 */
export function sameDayLeadMin() {
  const v = Number(process.env.SEATOO_SAME_DAY_LEAD_MIN);
  return process.env.VERCEL_ENV !== "production" && process.env.SEATOO_SAME_DAY_LEAD_MIN && Number.isFinite(v) ? v : SAME_DAY_LEAD_MIN;
}

export interface CreateBookingInput {
  userId?: string;
  flightCode: string;
  date: string;
  returnDate: string;
  /** Boat leaving Koh Lipe on returnDate (B-2). Optional: the guest can pick it later. */
  returnBoat?: string;
  resortSlug?: string;
  /** Island route (I-1). Missing → Koh Lipe. Only live routes can be booked. */
  route?: string;
  /** Optional villa / room number for the resort LINE Arrival Sync (v8.0). */
  roomNumber?: string;
  contact: { name: string; phone: string; email?: string; whatsapp?: string };
  passengers: PassengerManifestEntry[];
  pdpaAccepted: boolean;
  /** Client-supplied idempotency key (P-27) to prevent duplicate bookings & quota double-holds on network retry. */
  idempotencyKey?: string;
}

export async function createConciergeBooking(input: CreateBookingInput): Promise<ConciergeBooking> {
  const { flightCode, date, returnDate, contact, passengers } = input;
  const route = requireLiveRoute(input.route);
  if (!input.pdpaAccepted) throw new BookingError("pdpa_required");
  if (typeof flightCode !== "string" || !flightCode.trim() || flightCode.length > 12) throw new BookingError("invalid_flight");
  if (!isCalendarDate(date) || !isCalendarDate(returnDate)) throw new BookingError("invalid_date");
  if (date < today()) throw new BookingError("date_in_past");
  if (returnDate <= date) throw new BookingError("return_before_outbound");
  if (input.returnBoat != null && input.returnBoat !== "" && !isReturnBoat(input.returnBoat)) throw new BookingError("invalid_return_boat");
  if (!contact?.name?.trim() || String(contact.phone ?? "").replace(/\D/g, "").length < 9) throw new BookingError("invalid_contact");
  if (!Array.isArray(passengers) || passengers.length < 1 || passengers.length > CONCIERGE.maxPaxPerBooking)
    throw new BookingError("invalid_passengers");
  if (passengers.some((p) => !p?.fullName?.trim() || !p?.idNumber?.trim() || (p.nationality !== "TH" && p.nationality !== "INTL")))
    throw new BookingError("invalid_passengers");

  const eligibility = eligibilityFor(flightCode);
  if (!eligibility.eligible || !eligibility.boat || !eligibility.cutoff || !eligibility.scheduledArrival)
    throw new BookingError(eligibility.reason ?? "not_eligible");
  if (tooLateToday(date, today(), bangkokNowHHMM(), eligibility.scheduledArrival, sameDayLeadMin()))
    throw new BookingError("too_late_today", 409); // R-21

  const pax = passengers.length;

  let source: BookingSource = { type: "direct" };
  if (input.resortSlug) {
    if (!findStay(input.resortSlug)) throw new BookingError("unknown_resort");
    source = { type: "resort", resortSlug: input.resortSlug };
  }

  const idemKey = typeof input.idempotencyKey === "string" ? input.idempotencyKey.trim().slice(0, 128) || undefined : undefined;
  const booking: ConciergeBooking = {
    code: code("ST-", 10),
    productId: CONCIERGE.id,
    userId: input.userId,
    ...(idemKey ? { idempotencyKey: idemKey } : {}),
    createdAt: nowIso(),
    status: "pending_payment",
    source,
    route,
    roomNumber: input.roomNumber?.trim().slice(0, 40) || undefined,
    contact: {
      name: contact.name.trim(),
      phone: String(contact.phone).trim(),
      email: contact.email?.trim() || undefined,
      whatsapp: contact.whatsapp?.trim() || undefined,
    },
    passengers: passengers.map((p) => ({ fullName: p.fullName.trim(), idNumber: p.idNumber.trim(), nationality: p.nationality })),
    pdpaAcceptedAt: nowIso(),
    date,
    flight: { code: eligibility.flightCode, scheduledArrival: eligibility.scheduledArrival },
    boat: eligibility.boat,
    cutoff: eligibility.cutoff,
    returnDate,
    returnBoat: isReturnBoat(input.returnBoat) ? input.returnBoat : undefined,
    quote: quoteConcierge(pax, source, passengers),
    holdExpiresAt: holdUntil(),
  };
  // quota check, idempotency lookup and insert under one lock, so retries or two instances can't double-sell seats
  return mutateDb((db) => {
    expireIn(db);
    if (idemKey) {
      const existing = db.bookings.find((b) => b.idempotencyKey === idemKey && b.status !== "cancelled");
      if (existing) return existing;
    }
    if (seatsLeftOnFlight(bookedPaxIn(db, date, eligibility.flightCode)) < pax) throw new BookingError("flight_quota_full", 409);
    db.bookings.unshift(booking);
    return booking;
  });
}

export async function getBooking(bookingCode: string) {
  return (await freshDb()).bookings.find((b) => b.code === bookingCode.toUpperCase()) ?? null;
}

export function attachCharge(bookingCode: string, method: "card" | "promptpay", chargeId: string | null) {
  return mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === bookingCode);
    if (!b) return null;
    b.payment = { ...b.payment, method, chargeId: chargeId ?? undefined };
    // A real charge in progress (3-D Secure page, PromptPay QR) extends the hold so seats aren't released
    // mid-payment — but never past MAX_HOLD_MINUTES from creation, so retrying can't hold a flight forever.
    if (b.status === "pending_payment" && chargeId) {
      const cap = Date.parse(b.createdAt) + MAX_HOLD_MINUTES * 60000;
      b.holdExpiresAt = new Date(Math.min(Date.parse(holdUntil()), cap)).toISOString();
    }
    return b;
  });
}

/**
 * Idempotent: a second call for an already-confirmed booking changes nothing.
 * `payerEmail` (what the guest typed on Stripe's page) fills in a missing contact email, so the
 * confirmation email has somewhere to go.
 */
export async function markBookingPaid(bookingCode: string, method: "card" | "promptpay", chargeId?: string, payerEmail?: string) {
  let duplicate = false;
  let tooLateAtPay = false;
  const { b, confirmedNow } = await mutateDb((db) => {
    expireIn(db);
    const b = db.bookings.find((x) => x.code === bookingCode.toUpperCase());
    if (!b) return { b: null, confirmedNow: false };
    const late = b.status === "cancelled" && b.cancelReason === "payment_timeout";
    // R-22: a different charge paid for a booking that is already paid = the guest paid twice
    if (b.payment?.paidAt && chargeId && b.payment.chargeId && chargeId !== b.payment.chargeId) {
      const seen = b.payment.duplicateCharges ?? [];
      if (!seen.some((d) => d.chargeId === chargeId)) {
        b.payment.duplicateCharges = [...seen, { chargeId, method, at: nowIso() }];
        duplicate = true;
      }
      return { b, confirmedNow: false };
    }
    if (b.status !== "pending_payment" && !late) return { b, confirmedNow: false };
    const paid = { method, chargeId: chargeId ?? b.payment?.chargeId, paidAt: nowIso() };
    if (late && seatsLeftOnFlight(bookedPaxIn(db, b.date, b.flight.code, b.code)) < b.quote.pax) {
      // paid after the hold lapsed and the seats are gone: keep it cancelled and flag the refund for ops
      b.payment = { ...paid, lateRefundRequired: true, refundReason: "late_paid" };
      return { b, confirmedNow: false };
    }
    // A2 (R-21 at payment): paid so late that today's van can't be arranged any more → don't confirm, refund
    if (b.date === today() && tooLateToday(b.date, today(), bangkokNowHHMM(), b.flight.scheduledArrival, sameDayLeadMin())) {
      b.payment = { ...paid, lateRefundRequired: true, refundReason: "too_late_today" };
      b.status = "cancelled";
      b.cancelReason = "too_late_today";
      b.holdExpiresAt = undefined;
      tooLateAtPay = true;
      return { b, confirmedNow: false };
    }
    b.status = "confirmed";
    if (!b.contact.email && payerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail)) b.contact.email = payerEmail.slice(0, 200);
    b.cancelReason = undefined;
    b.holdExpiresAt = undefined;
    b.payment = paid;
    return { b, confirmedNow: true };
  });
  if (b && duplicate)
    pushLine(process.env.OPS_LINE_TO, `[SEATOO] ${b.code} ถูกจ่ายซ้ำ (${method}) — คืนเงินรายการที่ 2 ใน Backoffice`).catch(() => {});
  if (b && tooLateAtPay)
    pushLine(
      process.env.OPS_LINE_TO,
      `[SEATOO] ${b.code} จ่ายแล้วแต่ไม่ทันจัดรถวันนี้ (ไฟลท์ ${b.flight.code} ${b.flight.scheduledArrival}) — โทรหาแขก + คืนเงินใน Backoffice`,
    ).catch(() => {});
  if (!b || !confirmedNow) return b;
  const to = b.contact.whatsapp || b.contact.phone;
  sendWhatsAppTemplate(to, "booking_confirmed", [b.contact.name, b.code, b.flight.code, b.boat, `${b.code}?k=${guestKey(b.code)}`]).catch(
    () => {},
  );
  if (b.contact.email) {
    const mail = bookingConfirmedEmail(b, process.env.NEXT_PUBLIC_APP_URL || "https://seatoo.co");
    await sendBookingEmail(b.contact.email, mail.subject, mail.html).catch(() => {});
  }
  return b;
}

export async function bookingsForResort(resortSlug: string, fromDate = today()) {
  return (await freshDb()).bookings.filter(
    (b) => b.source.type === "resort" && b.source.resortSlug === resortSlug && b.status !== "cancelled" && b.returnDate >= fromDate,
  );
}

// ---------------------------------------------------------------------------
// Delay log (C-6) + guarantee watch (C-4)
// ---------------------------------------------------------------------------

/**
 * Record a live arrival observation, capture landing telemetry, open Guarantee cases and trigger
 * Master Edition v8.0 Auto-Delay WhatsApp + Ops LINE notifications (deduplicated per revised time).
 * Fallback (simulated) schedules must not be passed here — they'd pollute the field data.
 */
export async function recordArrival(live: LiveFlightItem, source: FlightDelayRecord["source"]) {
  const { row, opened, notifyQueue } = await mutateDb((db) => {
    const date = live.scheduledDate || today();
    const flightCode = normalizeFlightCode(live.number);
    const key = `${date}|${flightCode}`;
    const revised = live.revisedTime && live.revisedTime !== "--:--" ? live.revisedTime : undefined;
    const now = nowIso();
    const existing = db.delayLog.find((r) => r.key === key);
    const row: FlightDelayRecord = {
      key,
      date,
      flightCode,
      airline: live.airline,
      scheduledArrival: live.scheduledTime,
      revisedArrival: revised,
      delayMin: Math.max(0, live.delayedMinutes || 0),
      status: live.status,
      source,
      firstSeenAt: existing?.firstSeenAt ?? now,
      updatedAt: now,
    };
    if (existing) Object.assign(existing, row);
    else db.delayLog.push(row);

    const opened: string[] = [];
    const notifyQueue: Array<{
      code: string;
      to: string;
      name: string;
      flightCode: string;
      delayMin: number;
      vanTime: string;
      driverName: string;
      vanPlate: string;
      verdict: string;
    }> = [];
    const cancelled = /cancel/i.test(live.status);
    const landed = /land|arriv/i.test(live.status);
    for (const b of db.bookings) {
      if (b.status !== "confirmed" || b.date !== date || b.flight.code !== flightCode) continue;
      if (landed) {
        b.telemetry ??= {};
        b.telemetry.flightLandedAt ??= now;
      }
      const verdict = cancelled ? "missed" : revised ? evaluateDelay(b.boat, b.cutoff, revised) : "on_track";
      if (verdict === "on_track") continue;
      let c = db.guaranteeCases.find((x) => x.id === b.guaranteeCaseId);
      if (!c) {
        c = {
          id: code("GC-"),
          bookingCode: b.code,
          cause: "flight_delay",
          status: "at_risk",
          openedAt: now,
          updatedAt: now,
          flightCode,
          scheduledArrival: b.flight.scheduledArrival,
          revisedArrival: revised,
          originalBoat: b.boat,
          costAbsorbed: 0,
          notes: [],
        };
        db.guaranteeCases.unshift(c);
        b.guaranteeCaseId = c.id;
        opened.push(c.id);
      }
      if (c.status === "on_track" || c.status === "at_risk") {
        c.revisedArrival = revised;
        c.updatedAt = now;
        c.notes.push({
          at: now,
          by: "flight-watch",
          text: cancelled
            ? `Flight ${flightCode} ${live.status}: rebook or overnight needed`
            : verdict === "missed"
              ? `Lands ${revised} — will miss the ${b.boat} boat: rebook or overnight needed`
              : `Lands ${revised} — inside delay buffer for the ${b.boat} boat: Auto-Dispatch van on standby`,
        });
        const sig = revised || live.status;
        if (b.automation?.delayNotifiedRevised !== sig) {
          b.automation = { ...b.automation, delayNotifiedAt: now, delayNotifiedRevised: sig };
          notifyQueue.push({
            code: b.code,
            to: b.contact.whatsapp || b.contact.phone,
            name: b.contact.name,
            flightCode,
            delayMin: row.delayMin,
            vanTime: b.dispatch?.vanTime ?? revised ?? b.flight.scheduledArrival,
            driverName: b.dispatch?.driverName ?? "SEATOO Van Team",
            vanPlate: b.dispatch?.vanPlate ?? "Gate 4",
            verdict,
          });
        }
      }
    }
    return { row, opened, notifyQueue };
  });

  for (const n of notifyQueue) {
    sendWhatsAppTemplate(n.to, "flight_delay_reassigned", [
      n.name,
      n.flightCode,
      String(n.delayMin),
      n.vanTime,
      n.driverName,
      n.vanPlate,
    ]).catch(() => {});
    pushLine(
      process.env.OPS_LINE_TO,
      `[SEATOO Auto-Delay] ${n.code} ไฟลท์ ${n.flightCode} ดีเลย์ ${n.delayMin} นาที (${n.verdict}) — ยิง WhatsApp แจ้งคุณ${n.name} แล้ว`,
    ).catch(() => {});
  }
  return { row, opened };
}

export async function delayLog(fromDate?: string) {
  return (await readDb()).delayLog.filter((r) => !fromDate || r.date >= fromDate).sort((a, b) => (a.key < b.key ? 1 : -1));
}

// ---------------------------------------------------------------------------
// Ops: guarantee case transitions
// ---------------------------------------------------------------------------

export interface CaseUpdate {
  status: GuaranteeStatus;
  by: string;
  note?: string;
  newBoat?: string;
  newBoatDate?: string;
  overnight?: { partnerName: string; rooms: number; costPerRoom: number };
  extraCost?: number;
  /** True when rolled over to the next boat at 0 THB operator fee (v8.0 Zero-Fee Rollover). */
  zeroFeeRollover?: boolean;
}

export async function listGuaranteeCases(open = true) {
  return (await readDb()).guaranteeCases.filter((c) => !open || c.status !== "resolved");
}

/** Open a force-majeure case for a booking (ops, when the Marine Department suspends sailings). */
export function openForceMajeure(bookingCode: string, by: string, note?: string): Promise<GuaranteeCase> {
  return mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === bookingCode.toUpperCase());
    if (!b || b.status !== "confirmed") throw new BookingError("booking_not_confirmed", 404);
    const now = nowIso();
    let c = db.guaranteeCases.find((x) => x.id === b.guaranteeCaseId);
    if (c && !canTransition(c.status, "force_majeure")) throw new BookingError("invalid_transition", 409);
    if (!c) {
      c = {
        id: code("GC-"),
        bookingCode: b.code,
        cause: "force_majeure",
        status: "force_majeure",
        openedAt: now,
        updatedAt: now,
        flightCode: b.flight.code,
        scheduledArrival: b.flight.scheduledArrival,
        originalBoat: b.boat,
        costAbsorbed: 0,
        notes: [],
      };
      db.guaranteeCases.unshift(c);
      b.guaranteeCaseId = c.id;
    } else {
      c.cause = "force_majeure";
      c.status = "force_majeure";
      c.updatedAt = now;
    }
    c.notes.push({ at: now, by, text: note || "Sailings suspended — free rebooking, guest pays accommodation" });
    return c;
  });
}

export async function updateGuaranteeCase(id: string, u: CaseUpdate): Promise<GuaranteeCase> {
  const { c, b } = await mutateDb((db) => {
    const c = db.guaranteeCases.find((x) => x.id === id);
    if (!c) throw new BookingError("case_not_found", 404);
    if (!canTransition(c.status, u.status)) throw new BookingError("invalid_transition", 409);
    const now = nowIso();

    if (u.newBoat !== undefined && !TIME_RE.test(String(u.newBoat))) throw new BookingError("invalid_new_boat");
    if (u.newBoatDate !== undefined && !isCalendarDate(u.newBoatDate)) throw new BookingError("invalid_new_boat_date");
    if (u.extraCost !== undefined && (typeof u.extraCost !== "number" || !Number.isFinite(u.extraCost) || u.extraCost < 0))
      throw new BookingError("invalid_extra_cost");
    if (u.overnight && (typeof u.overnight.costPerRoom !== "number" || typeof u.overnight.rooms !== "number"))
      throw new BookingError("overnight_details_required");

    if (u.status === "rebooked") {
      if (!u.newBoat || !u.newBoatDate) throw new BookingError("new_boat_required");
      c.newBoat = u.newBoat;
      c.newBoatDate = u.newBoatDate;
    }
    if (u.status === "overnight_provided") {
      const o = u.overnight;
      if (!o || !o.partnerName?.trim() || !(o.rooms >= 1)) throw new BookingError("overnight_details_required");
      // The 1,500/room cap is what SEATOO pays; under force majeure the guest pays, so no cap.
      if (seatooPaysAccommodation(c.cause) && !overnightWithinCap(o.costPerRoom)) throw new BookingError("overnight_over_cap");
      if (!u.newBoat || !u.newBoatDate) throw new BookingError("new_boat_required");
      c.overnight = { partnerName: o.partnerName.trim(), rooms: Math.floor(o.rooms), costPerRoom: o.costPerRoom };
      c.newBoat = u.newBoat;
      c.newBoatDate = u.newBoatDate;
      if (seatooPaysAccommodation(c.cause)) c.costAbsorbed += c.overnight.rooms * c.overnight.costPerRoom;
    }
    if (u.extraCost && u.extraCost > 0) c.costAbsorbed += u.extraCost;
    if (u.zeroFeeRollover !== undefined) c.zeroFeeRollover = Boolean(u.zeroFeeRollover);

    c.status = u.status;
    c.updatedAt = now;
    c.notes.push({ at: now, by: u.by, text: u.note || `→ ${u.status}` });
    return { c, b: db.bookings.find((x) => x.code === c.bookingCode) };
  });

  if (b && (u.status === "rebooked" || u.status === "overnight_provided")) {
    const plan =
      u.status === "rebooked"
        ? `Moved to the ${c.newBoat} boat on ${c.newBoatDate}`
        : `Night at ${c.overnight!.partnerName}, then the ${c.newBoat} boat on ${c.newBoatDate}`;
    const delay = c.revisedArrival ? String(Math.max(0, toMinutes(c.revisedArrival) - toMinutes(c.scheduledArrival))) : "—";
    sendWhatsAppTemplate(b.contact.whatsapp || b.contact.phone, "flight_delay_rebooked", [
      b.contact.name,
      b.flight.code,
      delay,
      plan,
    ]).catch(() => {});
  }
  return c;
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

// ---------------------------------------------------------------------------
// Arrival Sync to the resort front desk (C-8)
// ---------------------------------------------------------------------------

export function resortLineTarget(resortSlug: string) {
  const stay = findStay(resortSlug);
  return stay ? findPartner(stay.partnerId)?.arrivalSyncLineTo : undefined;
}

export async function notifyResortArrival(bookingCode: string, etaHHMM: string, text: string) {
  const b = await getBooking(bookingCode);
  if (!b || b.source.type !== "resort") return { sent: false, provider: "no_resort" };
  return pushLine(resortLineTarget(b.source.resortSlug), text.replace("{eta}", etaHHMM));
}

// ---------------------------------------------------------------------------
// Ops: bookings list, check-in, manifest (P-11, P-12, P-13)
// ---------------------------------------------------------------------------

/** Boat and date the guests will actually travel on, after any guarantee rebooking. */
export function effectiveTrip(b: ConciergeBooking, cases: GuaranteeCase[]) {
  const c = cases.find((x) => x.id === b.guaranteeCaseId);
  return {
    boat: c?.newBoat ?? b.boat,
    date: c?.newBoatDate ?? b.date,
    guarantee: c ? { id: c.id, status: c.status, cause: c.cause } : null,
  };
}

/**
 * Guest picks or changes the return boat (B-2). Allowed until the return day while the booking is
 * pending payment, confirmed or completed (on the island). Proof of ownership: the signed-in owner, or the contact phone on the booking.
 */
export function setReturnBoat(bookingCode: string, returnBoat: unknown, proof: GuestProof) {
  if (!isReturnBoat(returnBoat)) return Promise.reject(new BookingError("invalid_return_boat"));
  return mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === String(bookingCode).toUpperCase());
    if (!b) throw new BookingError("not_found", 404);
    if (!ownsBooking(b, proof)) throw new BookingError("phone_mismatch", 403);
    // completed = the guest already reached the island: the return leg is still ahead (P-18)
    if (!["pending_payment", "confirmed", "completed"].includes(b.status) || b.returnDate < today())
      throw new BookingError("booking_closed", 409);
    // a Host's confirmation was for the old boat
    if (b.returnBoat !== returnBoat) delete b.returnConfirmed;
    b.returnBoat = returnBoat;
    return b;
  });
}

export interface OpsBookingsQuery {
  /** Travelling that day (outbound date, or the rebooked date). */
  date?: string;
  status?: string;
  /** Not finished before this date: the outbound (or rebooked) date or the return date is on/after it. */
  from?: string;
  /** Support search (P-22): booking code, contact or passenger name, or phone / WhatsApp digits. */
  q?: string;
  /** Max rows; the newest trips are kept. */
  limit?: number;
}

/** Does a booking match a support search? Code and names: case-insensitive substring; phone: ≥ 4 digits. */
export function matchesSearch(b: ConciergeBooking, q: string) {
  const text = q.trim().toLowerCase();
  if (!text) return true;
  if (b.code.toLowerCase().includes(text)) return true;
  if (b.contact.name.toLowerCase().includes(text)) return true;
  if (b.passengers.some((p) => p.fullName.toLowerCase().includes(text))) return true;
  const digits = text.replace(/\D/g, "");
  if (digits.length < 4 || /[a-z]/.test(text)) return false;
  // A partial local number ("0812…") has no country code yet: match it without the leading 0.
  const needle = canonicalPhone(digits).replace(/^0/, "");
  return [b.contact.phone, b.contact.whatsapp].some((p) => p && canonicalPhone(p).includes(needle));
}

export async function listOpsBookings(opts: OpsBookingsQuery) {
  const db = await freshDb();
  let rows = db.bookings
    .filter((b) => !opts.status || b.status === opts.status)
    .filter((b) => !opts.q || matchesSearch(b, opts.q))
    .map((b) => ({ booking: b, trip: effectiveTrip(b, db.guaranteeCases) }))
    .filter(({ booking, trip }) => !opts.date || booking.date === opts.date || trip.date === opts.date)
    .filter(({ booking, trip }) => !opts.from || trip.date >= opts.from || booking.returnDate >= opts.from)
    .sort((a, b) => (a.trip.date + a.trip.boat).localeCompare(b.trip.date + b.trip.boat));
  if (opts.limit && rows.length > opts.limit) rows = rows.slice(rows.length - opts.limit);
  return rows;
}

/** Idempotent: checking in twice at the same point keeps the first time (safe to retry on a weak connection). */
export function checkInBooking(bookingCode: string, point: CheckInPoint, by: string) {
  return mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === bookingCode.toUpperCase());
    if (!b) throw new BookingError("not_found", 404);
    if (b.status !== "confirmed" && b.status !== "completed") throw new BookingError("booking_not_confirmed", 409);
    b.checkIn ??= {};
    const already = Boolean(b.checkIn[point]);
    if (!already) {
      const now = nowIso();
      b.checkIn[point] = { at: now, by };
      b.telemetry ??= {};
      if (point === "airport") b.telemetry.gate4PickedUpAt ??= now;
      if (point === "pier") {
        b.telemetry.pierArrivedAt ??= now;
        b.telemetry.boatDepartedAt ??= now;
      }
      if (point === "beach") {
        b.telemetry.beachArrivedAt ??= now;
        b.status = "completed";
      }
    }
    return { booking: b, alreadyCheckedIn: already };
  });
}

export interface ManifestRow {
  bookingCode: string;
  boatDate: string;
  boat: string;
  fullName: string;
  idNumber: string;
  nationality: "TH" | "INTL";
  contactPhone: string;
  pierCheckIn?: string;
}

/**
 * Passenger manifest for the Marine Department: FULL ID numbers. Only expose to pier/admin.
 * Includes confirmed bookings travelling on that date (after rebooking), optionally one boat.
 */
export async function manifest(date: string, boat?: string): Promise<ManifestRow[]> {
  const rows: ManifestRow[] = [];
  for (const { booking: b, trip } of await listOpsBookings({ date })) {
    if (b.status !== "confirmed" && b.status !== "completed") continue;
    if (trip.date !== date || (boat && trip.boat !== boat)) continue;
    for (const p of b.passengers)
      rows.push({
        bookingCode: b.code,
        boatDate: trip.date,
        boat: trip.boat,
        fullName: p.fullName,
        idNumber: p.idNumber,
        nationality: p.nationality,
        contactPhone: b.contact.phone,
        pierCheckIn: b.checkIn?.pier?.at,
      });
  }
  return rows;
}

export function manifestCsv(rows: ManifestRow[]) {
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    // neutralise spreadsheet formula injection, then CSV-quote
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const head = ["booking", "date", "boat", "full_name", "id_number", "nationality", "contact_phone", "pier_check_in"];
  const lines = rows.map((r) =>
    [r.bookingCode, r.boatDate, r.boat, r.fullName, r.idNumber, r.nationality, r.contactPhone, r.pierCheckIn ?? ""].map(esc).join(","),
  );
  return "\uFEFF" + [head.join(","), ...lines].join("\r\n") + "\r\n";
}
