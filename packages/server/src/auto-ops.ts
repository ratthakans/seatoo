/**
 * Master Edition v8.0 Auto-Ops, Driver Magic Links, 3-Moment Automation, Route Telemetry
 * & Validation Gate Metrics (server-only).
 *
 * Architecture:
 *  - Zero Staff at Airport → Auto-Dispatch (driver photo + plate + Gate 4 via WhatsApp & Ticket)
 *  - 1 Lean Pier Host at Pak Bara → triggered 15 min before van arrives (Counter B + boarding pass)
 *  - Resort Front Desk → automatic LINE Arrival Sync 15 min before Koh Lipe pontoon arrival
 *  - Route Telemetry → captures real durations across every leg to power the Dynamic Cutoff Engine
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  ARRIVAL_SYNC_MINUTES,
  AUTO_OPS_CONFIG,
  CUTOFF_CONFIG,
  connectionCutoff,
  type ConciergeBooking,
  type DispatchAssignment,
} from "@seatoo/domain/concierge";
import { findResort } from "@seatoo/domain/resorts";
import type { DriverProfile } from "@seatoo/domain/types";
import { ownsBooking, type GuestProof } from "./guest-access";
import { BookingError, effectiveTrip, resortLineTarget } from "./bookings";
import { code, mutateDb, nowIso, readDb, today } from "./db";
import { arrivalSyncText, pushLine, sendWhatsAppTemplate } from "./messaging";
import { CONCIERGE_COSTS, estimateStripeFee } from "./quote";

export type DriverEventKind = "at_gate_4" | "picked_up" | "arrived_pier";
export const DRIVER_EVENTS: DriverEventKind[] = ["at_gate_4", "picked_up", "arrived_pier"];

/** P-28: Strict monotonic progression so stale tabs or delayed driver taps never regress Gate 4 dispatch state. */
const DISPATCH_RANK: Record<DispatchAssignment["status"], number> = {
  unassigned: 0,
  assigned: 1,
  at_gate_4: 2,
  picked_up: 3,
  arrived_pier: 4,
};

const MAGIC_TTL_MS = 48 * 60 * 60 * 1000;

function magicSecret() {
  const secret = process.env.SEATOO_DRIVER_TOKEN_SECRET || process.env.CRON_SECRET;
  if (secret) return secret;
  // R-13: never sign driver links with a public default on production.
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production") throw new Error("driver_token_secret_missing");
  return "seatoo-local-driver-secret";
}

function b64url(input: string | Buffer) {
  return Buffer.from(input).toString("base64url");
}

/**
 * Signed 48h token so a local van driver can open a 1-tap run page from LINE without installing an app.
 * R-20: it names the driver (`i` id + `d` name); once the van is given to another driver the old link stops working.
 */
export function createDriverMagicToken(bookingCode: string, driverName: string, nowMs = Date.now(), driverId?: string): string {
  const payload = b64url(
    JSON.stringify({ c: bookingCode.toUpperCase(), d: driverName.slice(0, 80), i: driverId || undefined, exp: nowMs + MAGIC_TTL_MS }),
  );
  const sig = createHmac("sha256", magicSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export interface DriverLink {
  bookingCode: string;
  driverName: string;
  driverId?: string;
}

/** R-20: the link still belongs to whoever drives this booking now. */
export function linkMatchesDispatch(link: DriverLink, dispatch: { driverId?: string; driverName: string } | undefined) {
  if (!dispatch) return true; // never dispatched: nothing to compare yet
  if (link.driverId && dispatch.driverId) return link.driverId === dispatch.driverId;
  return link.driverName.trim().toLowerCase() === dispatch.driverName.trim().toLowerCase();
}

export function verifyDriverMagicToken(token: string, nowMs = Date.now()): DriverLink | null {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = createHmac("sha256", magicSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as { c?: string; d?: string; i?: string; exp?: number };
    if (!data.c || !data.d || typeof data.exp !== "number" || data.exp < nowMs) return null;
    return { bookingCode: data.c, driverName: data.d, driverId: data.i };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Drivers registry
// ---------------------------------------------------------------------------

export async function listDrivers(): Promise<DriverProfile[]> {
  return (await readDb()).drivers;
}

export interface UpsertDriverInput {
  id?: string;
  name: string;
  phone: string;
  vanPlate: string;
  vehicle?: string;
  photoUrl?: string;
  active?: boolean;
}

export function upsertDriver(input: UpsertDriverInput): Promise<DriverProfile> {
  const name = input.name?.trim();
  const vanPlate = input.vanPlate?.trim();
  const phoneDigits = String(input.phone ?? "").replace(/\D/g, "");
  if (!name || !vanPlate || phoneDigits.length < 9) throw new BookingError("invalid_contact");
  return mutateDb((db) => {
    const existing = input.id ? db.drivers.find((d) => d.id === input.id) : undefined;
    if (existing) {
      existing.name = name;
      existing.phone = phoneDigits;
      existing.vanPlate = vanPlate;
      if (input.vehicle !== undefined) existing.vehicle = input.vehicle.trim();
      if (input.photoUrl !== undefined) existing.photoUrl = input.photoUrl.trim() || undefined;
      if (input.active !== undefined) existing.active = input.active;
      return existing;
    }
    const created: DriverProfile = {
      id: code("drv-", 5).toLowerCase(),
      name,
      phone: phoneDigits,
      vanPlate,
      vehicle: input.vehicle?.trim() || "VIP Commuter Van",
      photoUrl: input.photoUrl?.trim() || undefined,
      active: input.active ?? true,
    };
    db.drivers.push(created);
    return created;
  });
}

// ---------------------------------------------------------------------------
// Auto-Dispatch assignment + WhatsApp Gate 4 notification
// ---------------------------------------------------------------------------

export interface AssignDispatchInput {
  driverId?: string;
  driverName?: string;
  driverPhoto?: string;
  driverPhone?: string;
  vanPlate?: string;
  vanTime?: string;
  pickupPoint?: string;
  roomNumber?: string;
  notifyGuest?: boolean;
}

export async function assignDispatch(
  bookingCode: string,
  input: AssignDispatchInput,
  by: string,
): Promise<{ booking: ConciergeBooking; magicToken: string; notified: boolean }> {
  const { booking, dispatch } = await mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === bookingCode.toUpperCase());
    if (!b) throw new BookingError("not_found", 404);
    if (b.status !== "confirmed" && b.status !== "completed") throw new BookingError("booking_not_confirmed", 409);

    // R-20: re-issuing a link without driverId means "same driver as now" — still check they are active
    const drvId = input.driverId ?? (input.driverName === undefined ? b.dispatch?.driverId : undefined);
    const drv = drvId ? db.drivers.find((d) => d.id === drvId) : undefined;
    if (drv && drv.active === false) throw new BookingError("driver_inactive", 409); // R-3
    const driverName = (input.driverName ?? drv?.name ?? b.dispatch?.driverName ?? "").trim();
    const vanPlate = (input.vanPlate ?? drv?.vanPlate ?? b.dispatch?.vanPlate ?? "").trim();
    if (!driverName || !vanPlate) throw new BookingError("invalid_contact");
    // R-20: a new driver never inherits the previous driver's photo or phone
    const sameDriver =
      !!b.dispatch && linkMatchesDispatch({ bookingCode: b.code, driverName, driverId: drv?.id ?? input.driverId }, b.dispatch);
    const prev = sameDriver ? b.dispatch : undefined;

    const now = nowIso();
    const next: DispatchAssignment = {
      driverId: drv?.id ?? input.driverId ?? prev?.driverId,
      driverName,
      driverPhoto: (input.driverPhoto ?? drv?.photoUrl ?? prev?.driverPhoto)?.trim() || undefined,
      driverPhone: (input.driverPhone ?? drv?.phone ?? prev?.driverPhone)?.trim() || undefined,
      vanPlate,
      vanTime: (input.vanTime ?? b.dispatch?.vanTime ?? b.flight.scheduledArrival).trim(),
      pickupPoint: (input.pickupPoint ?? b.dispatch?.pickupPoint ?? AUTO_OPS_CONFIG.pickupGate).trim(),
      status: b.dispatch?.status && b.dispatch.status !== "unassigned" ? b.dispatch.status : "assigned",
      assignedAt: now,
      assignedBy: by,
      notifiedAt: b.dispatch?.notifiedAt,
    };
    b.dispatch = next;
    if (input.roomNumber !== undefined) b.roomNumber = input.roomNumber.trim() || undefined;
    return { booking: b, dispatch: next };
  });

  let notified = false;
  if (input.notifyGuest !== false) {
    const to = booking.contact.whatsapp || booking.contact.phone;
    const res = await sendWhatsAppTemplate(to, "driver_dispatch", [
      booking.contact.name,
      dispatch.driverName,
      dispatch.vanPlate,
      dispatch.vanTime,
      dispatch.pickupPoint,
    ]).catch(() => ({ sent: false, provider: "error" }));
    notified = res.sent;
    await mutateDb((db) => {
      const b = db.bookings.find((x) => x.code === booking.code);
      if (!b || !b.dispatch) return;
      b.dispatch.notifiedAt = nowIso();
      b.automation = { ...b.automation, dispatchSentAt: nowIso() };
    });
  }

  const magicToken = createDriverMagicToken(booking.code, dispatch.driverName, Date.now(), dispatch.driverId);
  return { booking, magicToken, notified };
}

// ---------------------------------------------------------------------------
// Driver 1-tap events (Gate 4 → Picked Up → Arrived Pier) + Magic Run view
// ---------------------------------------------------------------------------

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? "";
}

export async function getDriverMagicRun(token: string) {
  const verified = verifyDriverMagicToken(token);
  if (!verified) throw new BookingError("invalid_magic_token", 401);
  const db = await readDb();
  const b = db.bookings.find((x) => x.code === verified.bookingCode);
  if (!b) throw new BookingError("not_found", 404);
  if (b.status === "cancelled") throw new BookingError("booking_cancelled", 410); // R-20
  if (!linkMatchesDispatch(verified, b.dispatch)) throw new BookingError("link_replaced", 410); // R-20
  const trip = effectiveTrip(b, db.guaranteeCases);
  return {
    code: b.code,
    date: trip.date,
    boat: trip.boat,
    leadName: firstName(b.contact.name),
    pax: b.passengers.length || b.quote.pax,
    flight: b.flight,
    dispatch: b.dispatch
      ? {
          driverName: b.dispatch.driverName,
          vanPlate: b.dispatch.vanPlate,
          vanTime: b.dispatch.vanTime,
          pickupPoint: b.dispatch.pickupPoint,
          status: b.dispatch.status,
        }
      : {
          driverName: verified.driverName,
          vanPlate: "-",
          vanTime: b.flight.scheduledArrival,
          pickupPoint: AUTO_OPS_CONFIG.pickupGate,
          status: "assigned" as const,
        },
    telemetry: b.telemetry ?? {},
    guaranteeStatus: trip.guarantee?.status ?? null,
  };
}

/**
 * R-14: a step saved offline is sent later with the time it was tapped. Accept it only if it is
 * a real time within the last 48 h and not in the future (2 min clock skew); otherwise use server time.
 */
export function tapTime(at: string | undefined, nowMs = Date.now()): string | undefined {
  if (!at) return undefined;
  const t = Date.parse(at);
  if (Number.isNaN(t) || t > nowMs + 2 * 60_000 || t < nowMs - MAGIC_TTL_MS) return undefined;
  return new Date(t).toISOString();
}

export async function recordDriverEvent(
  bookingCode: string,
  event: DriverEventKind,
  actor: string,
  at?: string,
  link?: DriverLink,
): Promise<{ booking: ConciergeBooking; pierWelcomeSent: boolean }> {
  if (!DRIVER_EVENTS.includes(event)) throw new BookingError("invalid_dispatch_event");
  const tappedAt = tapTime(at);
  const { booking, sendPierWelcome } = await mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === bookingCode.toUpperCase());
    if (!b) throw new BookingError("not_found", 404);
    if (link && b.status === "cancelled") throw new BookingError("booking_cancelled", 410); // R-20
    if (b.status !== "confirmed" && b.status !== "completed") throw new BookingError("booking_not_confirmed", 409);
    if (link && !linkMatchesDispatch(link, b.dispatch)) throw new BookingError("link_replaced", 410); // R-20

    const now = tappedAt ?? nowIso();
    b.dispatch ??= {
      driverName: actor,
      vanPlate: "-",
      vanTime: b.flight.scheduledArrival,
      pickupPoint: AUTO_OPS_CONFIG.pickupGate,
      status: "assigned",
      assignedAt: now,
      assignedBy: actor,
    };
    const curRank = DISPATCH_RANK[b.dispatch.status] ?? 0;
    const nextRank = DISPATCH_RANK[event];
    if (nextRank > curRank) {
      b.dispatch.status = event;
    }
    b.telemetry ??= {};
    if (event === "at_gate_4") {
      b.telemetry.gate4ArrivedAt ??= now;
    } else if (event === "picked_up") {
      b.telemetry.gate4ArrivedAt ??= now;
      b.telemetry.gate4PickedUpAt ??= now;
      // Mark airport hand-off checked in so guest timelines and legacy views reflect departure from HDY.
      b.checkIn ??= {};
      b.checkIn.airport ??= { at: now, by: actor };
    } else if (event === "arrived_pier") {
      b.telemetry.gate4ArrivedAt ??= now;
      b.telemetry.gate4PickedUpAt ??= now;
      b.telemetry.pierArrivedAt ??= now;
      b.checkIn ??= {};
      b.checkIn.airport ??= { at: now, by: actor };
    }
    const shouldWelcome = event === "arrived_pier" && !b.automation?.pierWelcomeSentAt;
    if (shouldWelcome) b.automation = { ...b.automation, pierWelcomeSentAt: now };
    return { booking: b, sendPierWelcome: shouldWelcome };
  });

  let pierWelcomeSent = false;
  if (sendPierWelcome) {
    const to = booking.contact.whatsapp || booking.contact.phone;
    const res = await sendWhatsAppTemplate(to, "pier_welcome", [
      booking.contact.name,
      `SEATOO Host (${AUTO_OPS_CONFIG.pierCounter}, Pak Bara Pier)`,
    ]).catch(() => ({ sent: false, provider: "error" }));
    pierWelcomeSent = res.sent;
    pushLine(
      process.env.OPS_LINE_TO,
      `[SEATOO Pier] รถตู้ถึงท่าเรือแล้ว: ${booking.code} คุณ${booking.contact.name} (${booking.quote.pax} ท่าน) → เรือ ${booking.boat}`,
    ).catch(() => {});
  }

  return { booking, pierWelcomeSent };
}

// ---------------------------------------------------------------------------
// Guest Gate 4 safety net ("Met driver" / "Need help")
// ---------------------------------------------------------------------------

export async function recordGuestGateFeedback(
  bookingCode: string,
  feedback: "met_driver" | "needs_help",
  proof: GuestProof,
): Promise<{ booking: ConciergeBooking; opsNotified: boolean; alreadyAlerted: boolean; owner: boolean }> {
  if (feedback !== "met_driver" && feedback !== "needs_help") throw new BookingError("invalid_dispatch_event");
  let owner = false;
  const { booking, shouldPush, alreadyAlerted } = await mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === bookingCode.toUpperCase());
    if (!b) throw new BookingError("not_found", 404);
    owner = ownsBooking(b, proof);
    // A2: "can't find my driver" at Gate 4 must work with the code alone (QR on the phone, no key, typo in the phone).
    // It only alerts ops, de-duplicated below — but only on the trip day (±1) for a paid booking.
    const tripDay = Math.abs(Date.parse(`${b.date}T00:00:00+07:00`) - Date.parse(`${today()}T00:00:00+07:00`)) <= 86_400_000;
    const codeOnlyHelp = feedback === "needs_help" && tripDay && b.status === "confirmed";
    if (!owner && !codeOnlyHelp) throw new BookingError("phone_mismatch", 403);
    const now = nowIso();
    b.telemetry ??= {};
    if (feedback === "met_driver") {
      b.telemetry.guestMetDriverAt ??= now;
      return { booking: b, shouldPush: false, alreadyAlerted: false };
    }
    const prevMs = b.telemetry.guestNeedsHelpAt ? Date.parse(b.telemetry.guestNeedsHelpAt) : 0;
    const recent = prevMs > 0 && Date.now() - prevMs < 5 * 60 * 1000;
    b.telemetry.guestNeedsHelpAt = now;
    return { booking: b, shouldPush: !recent, alreadyAlerted: recent };
  });

  let opsNotified = alreadyAlerted;
  if (shouldPush) {
    const res = await pushLine(
      process.env.OPS_LINE_TO,
      `[URGENT Gate 4] แขกแจ้งยังไม่เจอคนขับ: ${booking.code} คุณ${booking.contact.name} (${booking.contact.phone}) · ไฟลท์ ${booking.flight.code} · คนขับ: ${booking.dispatch?.driverName ?? "ยังไม่ระบุ"}`,
    ).catch(() => ({ sent: false, provider: "error" }));
    opsNotified = res.sent;
  }
  return { booking, opsNotified, alreadyAlerted, owner };
}

// ---------------------------------------------------------------------------
// Moment 3: Resort LINE Arrival Sync (15 min before pontoon arrival)
// ---------------------------------------------------------------------------

function bangkokHHMM(date: Date): string {
  return date.toLocaleTimeString("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hour12: false });
}

export async function triggerResortArrivalSync(
  bookingCode: string,
  etaHHMM?: string,
): Promise<{ sent: boolean; provider: string; message: string; booking: ConciergeBooking }> {
  const db = await readDb();
  const b = db.bookings.find((x) => x.code === bookingCode.toUpperCase());
  if (!b) throw new BookingError("not_found", 404);
  const eta = etaHHMM || bangkokHHMM(new Date(Date.now() + ARRIVAL_SYNC_MINUTES * 60000));
  const resort = b.source.type === "resort" ? findResort(b.source.resortSlug) : undefined;
  const text = arrivalSyncText(b.contact.name, b.quote.pax, eta, {
    minutes: ARRIVAL_SYNC_MINUTES,
    roomNumber: b.roomNumber,
    pontoonProtocol: resort?.pontoonProtocol,
  });

  const target = b.source.type === "resort" ? resortLineTarget(b.source.resortSlug) || process.env.OPS_LINE_TO : process.env.OPS_LINE_TO;
  const res = await pushLine(target, text);
  const updated = await mutateDb((d) => {
    const x = d.bookings.find((item) => item.code === b.code)!;
    x.automation = { ...x.automation, arrivalSyncSentAt: nowIso(), arrivalSyncProvider: res.provider };
    return x;
  });
  return { sent: res.sent, provider: res.provider, message: text, booking: updated };
}

// ---------------------------------------------------------------------------
// Scheduled 3-Moment Automation Sweep (cron/ops-sync)
// ---------------------------------------------------------------------------

export async function runOpsAutomation(nowMs = Date.now()) {
  const day = today();
  const db = await readDb();
  const pierAlerts: string[] = [];
  const arrivalSyncs: string[] = [];

  for (const b of db.bookings) {
    if (b.status !== "confirmed" && b.status !== "completed") continue;
    const trip = effectiveTrip(b, db.guaranteeCases);
    if (trip.date !== day) continue;

    // Moment 2: 15 min before van reaches Pak Bara pier (vanExpectedMin - 15 = 90 min after Gate 4 pickup)
    const pickedAt = b.telemetry?.gate4PickedUpAt ? Date.parse(b.telemetry.gate4PickedUpAt) : NaN;
    const pierTriggerMs = (AUTO_OPS_CONFIG.vanExpectedMin - AUTO_OPS_CONFIG.pierPreArrivalMin) * 60000;
    if (!Number.isNaN(pickedAt) && nowMs - pickedAt >= pierTriggerMs && !b.automation?.pierPreArrivalSentAt) {
      const eta = bangkokHHMM(new Date(pickedAt + AUTO_OPS_CONFIG.vanExpectedMin * 60000));
      await pushLine(
        process.env.OPS_LINE_TO,
        `[SEATOO Pier 15m] รถตู้กำลังถึงท่าเรือใน ~15 นาที (${eta} น.): ${b.code} คุณ${b.contact.name} (${b.quote.pax} ท่าน) · เตรียม Boarding Pass + ผ้าเย็นที่ ${AUTO_OPS_CONFIG.pierCounter}`,
      ).catch(() => {});
      await sendWhatsAppTemplate(b.contact.whatsapp || b.contact.phone, "pier_welcome", [
        b.contact.name,
        `${AUTO_OPS_CONFIG.pierCounter}, Pak Bara Pier`,
      ]).catch(() => {});
      await mutateDb((d) => {
        const x = d.bookings.find((item) => item.code === b.code);
        if (x)
          x.automation = {
            ...x.automation,
            pierPreArrivalSentAt: nowIso(),
            pierWelcomeSentAt: x.automation?.pierWelcomeSentAt ?? nowIso(),
          };
      });
      pierAlerts.push(b.code);
    }

    // Moment 3: 15 min before speedboat reaches Koh Lipe pontoon (boatExpectedMin - 15 = 60 min after pier check-in)
    const boatAt = b.telemetry?.boatDepartedAt || b.checkIn?.pier?.at;
    const boatMs = boatAt ? Date.parse(boatAt) : NaN;
    const syncTriggerMs = (AUTO_OPS_CONFIG.boatExpectedMin - ARRIVAL_SYNC_MINUTES) * 60000;
    if (!Number.isNaN(boatMs) && nowMs - boatMs >= syncTriggerMs && !b.automation?.arrivalSyncSentAt) {
      const eta = bangkokHHMM(new Date(boatMs + AUTO_OPS_CONFIG.boatExpectedMin * 60000));
      await triggerResortArrivalSync(b.code, eta).catch(() => {});
      arrivalSyncs.push(b.code);
    }
  }

  return { date: day, pierAlerts, arrivalSyncs, syncedAt: nowIso() };
}

// ---------------------------------------------------------------------------
// Route Telemetry & Dynamic Cutoff Engine (v8.0 Data Moat)
// ---------------------------------------------------------------------------

function diffMin(startIso?: string, endIso?: string): number | null {
  if (!startIso || !endIso) return null;
  const s = Date.parse(startIso);
  const e = Date.parse(endIso);
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return null;
  const m = Math.round((e - s) / 60000);
  return m > 0 && m < 600 ? m : null;
}

function stats(values: number[]) {
  if (!values.length) return { samples: 0, avgMin: null as number | null, p90Min: null as number | null };
  const sorted = [...values].sort((a, b) => a - b);
  const avgMin = Math.round(sorted.reduce((s, v) => s + v, 0) / sorted.length);
  const p90Min = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))];
  return { samples: sorted.length, avgMin, p90Min };
}

export async function telemetrySummary() {
  const db = await readDb();
  const baggage: number[] = [];
  const van: number[] = [];
  const boat: number[] = [];

  for (const b of db.bookings) {
    const t = b.telemetry;
    if (!t) continue;
    const bg = diffMin(t.flightLandedAt, t.gate4PickedUpAt);
    if (bg !== null) baggage.push(bg);
    const vn = diffMin(t.gate4PickedUpAt, t.pierArrivedAt);
    if (vn !== null) van.push(vn);
    const bt = diffMin(t.boatDepartedAt ?? b.checkIn?.pier?.at, t.beachArrivedAt ?? b.checkIn?.beach?.at);
    if (bt !== null) boat.push(bt);
  }

  const byAirline = new Map<string, { airline: string; flights: number; delayed: number; totalDelayMin: number; maxDelayMin: number }>();
  for (const d of db.delayLog) {
    const key = d.airline || d.flightCode.slice(0, 2);
    const cur = byAirline.get(key) ?? { airline: key, flights: 0, delayed: 0, totalDelayMin: 0, maxDelayMin: 0 };
    cur.flights++;
    if (d.delayMin >= 15) cur.delayed++;
    cur.totalDelayMin += d.delayMin;
    cur.maxDelayMin = Math.max(cur.maxDelayMin, d.delayMin);
    byAirline.set(key, cur);
  }

  const baggageStats = stats(baggage);
  const vanStats = stats(van);
  const boatStats = stats(boat);

  const dynBaggage = baggageStats.p90Min ?? CUTOFF_CONFIG.baggageMin;
  const dynVan = vanStats.p90Min ?? CUTOFF_CONFIG.vanMin;
  const allDelays = db.delayLog.map((d) => d.delayMin).filter((m) => m > 0);
  const delayStats = stats(allDelays);
  const dynBuffer = delayStats.p90Min ? Math.max(45, Math.min(90, delayStats.p90Min)) : CUTOFF_CONFIG.delayBufferMin;
  const recommendedCutoff = connectionCutoff(CUTOFF_CONFIG.lastGuaranteedBoat, {
    ...CUTOFF_CONFIG,
    baggageMin: dynBaggage,
    vanMin: dynVan,
    delayBufferMin: dynBuffer,
  });

  return {
    configured: {
      baggageMin: CUTOFF_CONFIG.baggageMin,
      vanMin: CUTOFF_CONFIG.vanMin,
      delayBufferMin: CUTOFF_CONFIG.delayBufferMin,
      lastGuaranteedBoat: CUTOFF_CONFIG.lastGuaranteedBoat,
      cutoff: connectionCutoff(CUTOFF_CONFIG.lastGuaranteedBoat),
    },
    observed: {
      baggageToGate4: baggageStats,
      gate4ToPierVan: vanStats,
      pierToBeachBoat: boatStats,
      flightDelay: delayStats,
    },
    dynamicRecommendation: {
      baggageMin: dynBaggage,
      vanMin: dynVan,
      delayBufferMin: dynBuffer,
      recommendedCutoff,
      confidence:
        baggage.length + van.length + db.delayLog.length >= 30
          ? "high"
          : baggage.length + van.length + db.delayLog.length >= 10
            ? "medium"
            : "collecting",
    },
    airlines: [...byAirline.values()]
      .map((a) => ({
        airline: a.airline,
        flights: a.flights,
        delayed: a.delayed,
        avgDelayMin: Math.round(a.totalDelayMin / a.flights),
        maxDelayMin: a.maxDelayMin,
      }))
      .sort((a, b) => b.avgDelayMin - a.avgDelayMin),
  };
}

// ---------------------------------------------------------------------------
// Validation Gate 2 & Stripe Unit Economics Dashboard (v8.0)
// ---------------------------------------------------------------------------

export async function validationGateMetrics() {
  const db = await readDb();
  const paid = db.bookings.filter((b) => (b.status === "confirmed" || b.status === "completed") && b.payment?.refund?.status !== "done");
  const paidPax = paid.reduce((s, b) => s + b.quote.pax, 0);
  const grossRevenueThb = paid.reduce((s, b) => s + b.quote.total, 0);
  const totalCommissionThb = paid.reduce((s, b) => s + b.quote.resortCommission, 0);

  let totalStripeFeesThb = 0;
  let totalDirectCogsThb = 0;
  for (const b of paid) {
    const method = b.payment?.method ?? "card";
    const intl = b.passengers.some((p) => p.nationality === "INTL");
    totalStripeFeesThb += estimateStripeFee(b.quote.total, method, intl);
    totalDirectCogsThb += (CONCIERGE_COSTS.cogsPerPax + CONCIERGE_COSTS.otherVariablePerPax) * b.quote.pax;
  }

  const totalGuaranteeCostAbsorbedThb = db.guaranteeCases.reduce((s, c) => s + (c.costAbsorbed || 0), 0);
  const zeroFeeRolloverCount = db.guaranteeCases.filter((c) => c.zeroFeeRollover).length;
  const totalContributionThb =
    Math.round((grossRevenueThb - totalDirectCogsThb - totalStripeFeesThb - totalCommissionThb - totalGuaranteeCostAbsorbedThb) * 100) /
    100;
  const avgContributionPerPaxThb = paidPax > 0 ? Math.round((totalContributionThb / paidPax) * 100) / 100 : 0;

  const day = today();
  const pastTrips = paid.filter((b) => b.date < day || b.status === "completed");
  const completedTrips = pastTrips.filter((b) => b.status === "completed");
  const completionRatePct = pastTrips.length > 0 ? Math.round((completedTrips.length / pastTrips.length) * 1000) / 10 : 100;

  const referenceMargin = avgContributionPerPaxThb > 0 ? avgContributionPerPaxThb : 895;
  const leanBreakEvenPax = Math.ceil(AUTO_OPS_CONFIG.leanOpexMonthlyThb / referenceMargin);

  return {
    paymentProvider: CONCIERGE_COSTS.paymentProvider,
    leanOpexMonthlyThb: AUTO_OPS_CONFIG.leanOpexMonthlyThb,
    leanBreakEvenPax,
    paidBookings: paid.length,
    paidPax,
    grossRevenueThb,
    totalStripeFeesThb: Math.round(totalStripeFeesThb * 100) / 100,
    totalCommissionThb,
    totalGuaranteeCostAbsorbedThb,
    totalContributionThb,
    avgContributionPerPaxThb,
    zeroFeeRolloverCount,
    completionRatePct,
    pastTripsCount: pastTrips.length,
    completedTripsCount: completedTrips.length,
    gate2: {
      paxTargetMin: AUTO_OPS_CONFIG.validationGatePaxMin,
      paxTargetMax: AUTO_OPS_CONFIG.validationGatePaxTarget,
      paxPassed: paidPax >= AUTO_OPS_CONFIG.validationGatePaxMin,
      marginTargetThb: AUTO_OPS_CONFIG.validationGateMarginMinThb,
      marginPassed: paidPax > 0 && avgContributionPerPaxThb >= AUTO_OPS_CONFIG.validationGateMarginMinThb,
      completionTargetPct: AUTO_OPS_CONFIG.validationGateCompletionPct,
      completionPassed: pastTrips.length > 0 && completionRatePct >= AUTO_OPS_CONFIG.validationGateCompletionPct,
    },
  };
}
