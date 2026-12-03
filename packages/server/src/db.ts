import fs from "fs";
import { samePhone } from "@seatoo/domain/phone";
import path from "path";
import { EXPERIENCES, STAYS, findExperience, findStay } from "@seatoo/domain/catalog";
import { addDays, applyDiscount, inventoryKey, priceCart, scheduleFor, toMin, toTime } from "@seatoo/domain/engine";
import { sendBookingEmail, sendSmsAlert } from "./notifications";
import { syncTripToSupabase } from "./supabase-sync";
import {
  Advisory,
  Cart,
  Database,
  LegStatus,
  PassengerManifestEntry,
  SeaLevel,
  Split,
  Trip,
  TripEvent,
  TripLeg,
  User,
} from "@seatoo/domain/types";

/** SEATOO_DB_DIR lets CI and smoke tests use a throwaway database. */
const DB_DIR = process.env.SEATOO_DB_DIR || (process.env.VERCEL ? "/tmp" : path.join(process.cwd(), "data"));
const DB_PATH = path.join(DB_DIR, "seatoo-db.json");

export function today() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
}
export function nowIso() {
  return new Date().toISOString();
}

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function code(prefix: string, len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}${out}`;
}

export function advisoryPreset(level: SeaLevel, reportedBy: string): Advisory {
  const base = { destination: "koh-lipe", reportedBy, updatedAt: nowIso() };
  if (level === "calm")
    return {
      ...base,
      level,
      wave: "0.3–0.5 m",
      wind: "6 kn",
      note: { th: "ทะเลสงบ เรือทุกเที่ยวออกตามเวลา", en: "Calm seas. All boats running on schedule." },
      zones: { th: "เปิดทุกจุดดำน้ำ รวมร่องน้ำจาบังและเกาะหินงาม", en: "All snorkel sites open incl. Jabang Channel and Hin Ngam" },
    };
  if (level === "moderate")
    return {
      ...base,
      level,
      wave: "1.0–1.4 m",
      wind: "14 kn",
      note: {
        th: "คลื่นปานกลางช่วงบ่าย เรือออกตามเวลา ทริปดำน้ำย้ายไปฝั่งหลบลม",
        en: "Moderate afternoon swell. Boats on schedule; snorkel trips moved to sheltered side.",
      },
      zones: { th: "อ่าวเรือใบ อ่าวแม่หม้าย หน้าเกาะอาดัง", en: "Sailboat Bay, Mae Mai Bay, Koh Adang front" },
    };
  return {
    ...base,
    level,
    wave: "2.0+ m",
    wind: "22 kn",
    note: {
      th: "งดเดินเรือชั่วคราวตามประกาศกรมเจ้าท่า ทีมงานกำลังเลื่อนรอบให้ทุกการจองโดยไม่มีค่าใช้จ่าย",
      en: "Sailings suspended by the Marine Department. We're rebooking every affected trip free of charge.",
    },
    zones: { th: "งดกิจกรรมทางทะเล", en: "All sea activities paused" },
  };
}

export interface BuildTripInput {
  cart: Cart;
  contact: { name: string; phone: string; email?: string };
  passengers?: PassengerManifestEntry[];
  pdpaAccepted?: boolean;
  userId: string;
  discountCode?: string;
  createdAt?: string;
  driverId?: string;
}

export function buildTrip(input: BuildTripInput): { trip: Trip; splits: Split[] } {
  const { cart, contact, userId } = input;
  const createdAt = input.createdAt ?? nowIso();
  const pax = Math.max(1, cart.search.pax);
  const tripCode = code("SE");
  const stay = cart.stay ? findStay(cart.stay.slug) : cart.dropoffResort ? findStay(cart.dropoffResort) : undefined;
  const beach =
    stay?.beach ?? (cart.dropoffResort ? { th: cart.dropoffResort, en: cart.dropoffResort } : { th: "หาดพัทยา", en: "Pattaya Beach" });

  const pricing = applyDiscount(priceCart(cart), input.discountCode);
  const legs: TripLeg[] = [];
  let schedule;

  if (cart.transfer) {
    const ready = cart.search.flightTime || (cart.search.from === "pakbara" ? toTime(toMin(cart.transfer.slotTime) - 30) : "08:00");
    schedule = scheduleFor(cart.search.from, ready, cart.transfer.slotTime);
    if (cart.search.from !== "pakbara") {
      const vanCost = pricing.lines.find((l) => l.key === "van")?.cost ?? 0;
      legs.push({
        id: "van",
        type: "van",
        title: {
          th: cart.transfer.vanType === "private" ? "รถส่วนตัวไปท่าเรือปากบารา" : "รถตู้ VIP ไปท่าเรือปากบารา",
          en: cart.transfer.vanType === "private" ? "Private van to Pak Bara" : "VIP van to Pak Bara",
        },
        date: cart.search.date,
        time: schedule.vanPickup,
        location:
          cart.search.from === "hdy"
            ? { th: "สนามบินหาดใหญ่ ประตู 3 ขาเข้า", en: "Hat Yai Airport, Arrivals Gate 3" }
            : { th: "จุดรับในตัวเมืองหาดใหญ่", en: "Hat Yai city pickup" },
        partnerId: input.driverId ?? "drv-ek",
        status: "assigned",
        payout: Math.round(vanCost / 2),
      });
    }
    legs.push({
      id: "pier",
      type: "pier",
      title: { th: "เช็คอินด่วนที่ท่าเรือปากบารา", en: "Fast-track check-in at Pak Bara" },
      date: cart.search.date,
      time: toTime(toMin(cart.transfer.slotTime) - 20),
      location: { th: "เคาน์เตอร์ Seatoo หน้าท่าเรือ", en: "Seatoo desk, pier entrance" },
      partnerId: "pier-mind",
      status: "assigned",
      payout: 0,
    });
    legs.push({
      id: "longtail",
      type: "longtail",
      title: { th: `เรือหางยาวส่งถึง${beach.th}`, en: `Longtail to ${beach.en}` },
      date: cart.search.date,
      time: schedule.pontoonArrive,
      location: { th: "โป๊ะลอยน้ำหน้าหาดพัทยา", en: "Floating pontoon, Pattaya Beach" },
      partnerId: "cap-yuso",
      status: "assigned",
      payout: 120 * pax,
    });
  }

  cart.experiences.forEach((ce, idx) => {
    const exp = findExperience(ce.slug);
    if (!exp) return;
    const units = exp.priceUnit === "person" ? pax : 1;
    legs.push({
      id: `exp${idx + 1}`,
      type: "experience",
      title: exp.title,
      date: ce.date,
      time: ce.time,
      location: exp.meetingPoint,
      partnerId: exp.captainId,
      status: "assigned",
      payout: exp.cost * units,
    });
  });

  if (cart.transfer) {
    legs.push({
      id: "return",
      type: "return",
      title: { th: "รับกลับจากหน้าหาด → ปากบารา → หาดใหญ่", en: "Beach pickup → Pak Bara → Hat Yai" },
      date: cart.search.returnDate,
      time: "08:30",
      location: { th: `หน้า${beach.th}`, en: beach.en },
      partnerId: "cap-yuso",
      status: "assigned",
      payout: 120 * pax,
    });
  }

  const splits: Split[] = [];
  cart.experiences.forEach((ce) => {
    const exp = findExperience(ce.slug);
    if (!exp || !ce.split || !exp.splittable) return;
    const slots = Math.max(2, Math.min(exp.maxGuests, ce.splitSlots));
    const perPerson = Math.ceil(exp.price / slots);
    splits.push({
      id: code("SP", 5),
      tripCode,
      experienceSlug: exp.slug,
      date: ce.date,
      time: ce.time,
      total: exp.price,
      slots,
      perPerson,
      organizer: contact.name,
      createdAt,
      participants: [
        { id: "p1", name: contact.name, phone: contact.phone, amount: perPerson, paid: true, paidAt: createdAt, organizer: true },
      ],
    });
    const credit = exp.price - perPerson;
    pricing.lines.push({
      key: `split:${exp.slug}`,
      label: { th: "ส่วนที่เพื่อนจ่ายผ่านลิงก์หารค่าเรือ", en: "Friends' share via split link" },
      amount: -credit,
      cost: 0,
    });
    pricing.subtotal -= credit;
    pricing.total -= credit;
    pricing.grossProfit -= credit;
  });

  const trip: Trip = {
    code: tripCode,
    userId,
    createdAt,
    status: "pending_payment",
    contact,
    passengers: input.passengers ?? cart.passengers,
    pdpaAcceptedAt: input.pdpaAccepted ? createdAt : undefined,
    travelers: pax,
    destination: cart.search.to,
    date: cart.search.date,
    returnDate: cart.search.returnDate,
    from: cart.search.from,
    flight: cart.search.flightCode ? { code: cart.search.flightCode, time: cart.search.flightTime ?? "" } : undefined,
    cart,
    schedule,
    pricing,
    legs,
    events: [{ at: createdAt, kind: "info", text: { th: "สร้างการจองแล้ว รอชำระเงิน", en: "Booking created, awaiting payment" } }],
    splitIds: splits.map((s) => s.id),
    delayReported: false,
    purchasedTryOn: [],
  };
  return { trip, splits };
}

function markPaid(trip: Trip, method: "promptpay" | "card", at: string) {
  trip.status = "confirmed";
  trip.payment = { method, paidAt: at, ref: code("PAY", 8) };
  trip.events.push({ at, kind: "success", text: { th: "ชำระเงินสำเร็จ ยืนยันการจองแล้ว", en: "Payment received, booking confirmed" } });
}

function seed(): Database {
  const r = rng(42);
  const t = today();
  const users: User[] = [
    {
      id: "u-traveler",
      phone: "0812345678",
      name: "ณัฐพล ทะเลงาม",
      email: "nattapol@example.com",
      role: "traveler",
      points: 1240,
      createdAt: addDays(t, -60) + "T09:00:00.000Z",
    },
    {
      id: "u-driver",
      phone: "0819902145",
      name: "เอกชัย สุขสม",
      role: "driver",
      partnerId: "drv-ek",
      points: 0,
      createdAt: addDays(t, -90) + "T09:00:00.000Z",
    },
    {
      id: "u-pier",
      phone: "0748821900",
      name: "มายด์ (ปากบารา Fast-Track)",
      role: "pier",
      partnerId: "pier-mind",
      points: 0,
      createdAt: addDays(t, -90) + "T09:00:00.000Z",
    },
    {
      id: "u-captain",
      phone: "0873315520",
      name: "ยูโซ๊ะ หลังจิ",
      role: "captain",
      partnerId: "cap-yuso",
      points: 0,
      createdAt: addDays(t, -90) + "T09:00:00.000Z",
    },
    {
      id: "u-captain2",
      phone: "0894628810",
      name: "บังหมัด สาและ",
      role: "captain",
      partnerId: "cap-mad",
      points: 0,
      createdAt: addDays(t, -90) + "T09:00:00.000Z",
    },
    {
      id: "u-shop",
      phone: "0747508880",
      name: "Lipe Blue Dive Shop",
      role: "shop",
      partnerId: "shop-blue",
      points: 0,
      createdAt: addDays(t, -90) + "T09:00:00.000Z",
    },
    {
      id: "u-resort",
      phone: "0747503990",
      name: "Idyllic Front Office",
      role: "resort",
      resortSlug: "idyllic-concept",
      points: 0,
      createdAt: addDays(t, -90) + "T09:00:00.000Z",
    },
    {
      id: "u-brand",
      phone: "0823334444",
      name: "Salty Linen Co.",
      role: "brand",
      brandName: "Salty Linen Co.",
      points: 0,
      createdAt: addDays(t, -90) + "T09:00:00.000Z",
    },
    { id: "u-admin", phone: "0800000000", name: "Seatoo Ops", role: "admin", points: 0, createdAt: addDays(t, -120) + "T09:00:00.000Z" },
  ];

  const names = [
    "ณัฐพล ทะเลงาม",
    "Emma Schneider",
    "ปภาวี ศรีสุข",
    "Liam O'Connor",
    "กันต์ธีร์ วัฒนา",
    "Sofia Rossi",
    "ชลธิชา บุญมา",
    "Kenji Tanaka",
    "ธนกร วงศ์ใหญ่",
    "Chloé Martin",
    "อรณิชา แสงทอง",
    "Noah Williams",
    "พีรพัฒน์ ใจดี",
    "Mia Johansson",
    "ศุภกร ทองดี",
    "Hannah Becker",
    "ภัทรา มณีวงศ์",
    "Lucas Dubois",
    "วรวุฒิ คงสุข",
    "Olivia Brown",
    "จิราพร พรหมมา",
    "Ethan Lee",
  ];
  const flights = [
    ["FD3102", "08:05"],
    ["VZ320", "08:40"],
    ["DD500", "09:45"],
    ["SL704", "11:15"],
  ];
  const db: Database = {
    users,
    trips: [],
    splits: [],
    advisories: [advisoryPreset("calm", "ยูโซ๊ะ หลังจิ")],
    payouts: [],
    waitlist: [],
    rentalOff: [],
    inventory: {},
    sessions: [],
    bookings: [],
    guaranteeCases: [],
    delayLog: [],
    partnerLeads: [],
  };
  db.advisories[0].updatedAt = `${t}T00:30:00.000Z`;

  const offsets = [-18, -15, -13, -11, -9, -8, -6, -5, -4, -3, -2, -1, 0, 0, 0, 1, 2, 3, 5, 6, 8, 10];
  offsets.forEach((off, i) => {
    const date = addDays(t, off);
    const nights = 2 + Math.floor(r() * 2);
    const pax = 1 + Math.floor(r() * 4);
    const fl = flights[i % flights.length];
    const stay = STAYS[i % STAYS.length];
    const withStay = r() > 0.35;
    const exps = EXPERIENCES.filter(() => r() > 0.55).slice(0, 2);
    const pierAt = toMin(fl[1]) + 130;
    const slot = ["09:30", "11:30", "13:30", "15:30"].find((s) => toMin(s) >= pierAt + 20) ?? "15:30";
    const slotOperator = slot === "11:30" || slot === "15:30" ? "satun-sea-line" : "andaman-express";
    const isTraveler = i === 12 || i === 17 || i === 3;
    const isResortLink = i === 13 || i === 14 || i === 16 || (!withStay && r() > 0.3);
    const cart: Cart = {
      search: { from: "hdy", to: "koh-lipe", date, returnDate: addDays(date, nights), pax, flightCode: fl[0], flightTime: fl[1] },
      transfer: { slotTime: slot, operatorId: slotOperator, vanType: r() > 0.75 ? "private" : "join" },
      stay: withStay && !isResortLink ? { slug: stay.slug } : undefined,
      experiences: exps.map((e) => ({ slug: e.slug, date: addDays(date, 1), time: e.slots[0], split: false, splitSlots: 4 })),
      rentals:
        r() > 0.35
          ? [{ id: "snorkel-set", qty: pax, days: nights }, ...(r() > 0.55 ? [{ id: "action-cam", qty: 1, days: nights }] : [])]
          : [],
      delayProtection: r() > 0.4,
      tryOn: r() > 0.5 ? ["linen-set", "pro-mask"] : r() > 0.3 ? ["linen-set"] : [],
      source: isResortLink ? { type: "resort", slug: i === 13 || i === 14 ? "idyllic-concept" : stay.slug } : undefined,
    };
    const createdAt = `${addDays(date, -7 - Math.floor(r() * 10))}T0${1 + Math.floor(r() * 8)}:15:00.000Z`;
    const name = isTraveler ? users[0].name : names[i % names.length];
    const { trip } = buildTrip({
      cart,
      contact: { name, phone: isTraveler ? users[0].phone : `08${Math.floor(10000000 + r() * 89999999)}` },
      userId: isTraveler ? "u-traveler" : `guest-${i}`,
      createdAt,
      driverId: i % 3 === 0 ? "drv-boy" : "drv-ek",
    });
    markPaid(trip, r() > 0.5 ? "promptpay" : "card", createdAt);
    if (trip.cart.tryOn.includes("linen-set") && off < 0 && i % 2 === 0) {
      trip.purchasedTryOn.push("linen-set");
    }
    db.inventory[inventoryKey(date, slot, cart.transfer!.operatorId)] =
      (db.inventory[inventoryKey(date, slot, cart.transfer!.operatorId)] ?? 0) + pax;

    // progress legs based on date
    trip.legs.forEach((leg) => {
      if (leg.date < t) {
        leg.status = "completed";
        leg.updatedAt = `${leg.date}T10:00:00.000Z`;
        if (leg.payout > 0)
          db.payouts.push({
            id: code("PO", 6),
            partnerId: leg.partnerId,
            tripCode: trip.code,
            legId: leg.id,
            amount: leg.payout,
            status: leg.date < addDays(t, -2) ? "paid" : "pending",
            createdAt: `${leg.date}T12:00:00.000Z`,
            paidAt: leg.date < addDays(t, -2) ? `${addDays(leg.date, 1)}T12:00:00.000Z` : undefined,
          });
      } else if (leg.date === t) {
        leg.status = i === 12 && leg.id === "van" ? "completed" : "accepted";
      } else if (off <= 3) {
        leg.status = "accepted";
      }
    });
    if (trip.legs.every((l) => l.status === "completed")) trip.status = "completed";
    else if (trip.legs.some((l) => l.status === "completed")) trip.status = "in_progress";
    db.trips.push(trip);
  });

  // An upcoming trip for the traveler with a split
  const upDate = addDays(t, 14);
  const { trip: upTrip, splits } = buildTrip({
    cart: {
      search: {
        from: "hdy",
        to: "koh-lipe",
        date: upDate,
        returnDate: addDays(upDate, 3),
        pax: 2,
        flightCode: "FD3102",
        flightTime: "08:05",
      },
      transfer: { slotTime: "11:30", operatorId: "satun-sea-line", vanType: "join" },
      stay: { slug: "idyllic-concept" },
      experiences: [{ slug: "sunset-catamaran", date: addDays(upDate, 1), time: "15:30", split: true, splitSlots: 6 }],
      rentals: [{ id: "snorkel-set", qty: 2, days: 3 }],
      delayProtection: true,
      tryOn: ["linen-set", "pro-mask"],
    },
    contact: { name: users[0].name, phone: users[0].phone, email: users[0].email },
    userId: "u-traveler",
    createdAt: `${addDays(t, -1)}T03:00:00.000Z`,
  });
  markPaid(upTrip, "promptpay", `${addDays(t, -1)}T03:05:00.000Z`);
  splits[0].participants.push(
    { id: "p2", name: "พิมพ์ชนก", amount: splits[0].perPerson, paid: true, paidAt: `${addDays(t, -1)}T04:00:00.000Z` },
    { id: "p3", name: "James", amount: splits[0].perPerson, paid: true, paidAt: `${addDays(t, -1)}T05:00:00.000Z` },
    { id: "p4", name: "เบลล์", amount: splits[0].perPerson, paid: false },
  );
  db.trips.push(upTrip);
  db.splits.push(...splits);
  db.trips.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return db;
}

let cache: Database | null = null;

/** Older local DB files predate the v7.1 tables; add them empty. */
function withV71Tables(db: Database): Database {
  db.sessions ??= [];
  db.bookings ??= [];
  db.guaranteeCases ??= [];
  db.delayLog ??= [];
  db.partnerLeads ??= [];
  return db;
}

export function readDb(): Database {
  if (cache) return cache;
  try {
    if (fs.existsSync(DB_PATH)) {
      cache = withV71Tables(JSON.parse(fs.readFileSync(DB_PATH, "utf-8")) as Database);
      return cache;
    }
  } catch {
    /* fallthrough to seed */
  }
  cache = seed();
  writeDb(cache);
  return cache;
}

export function writeDb(db: Database) {
  cache = db;
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Graceful fallback to in-memory cache in read-only serverless environments
  }
}

export function createTrip(input: BuildTripInput) {
  const db = readDb();
  const { trip, splits } = buildTrip(input);
  if (trip.cart.transfer) {
    const key = inventoryKey(trip.date, trip.cart.transfer.slotTime, trip.cart.transfer.operatorId);
    db.inventory[key] = (db.inventory[key] ?? 0) + trip.travelers;
  }
  db.trips.unshift(trip);
  db.splits.push(...splits);
  writeDb(db);
  syncTripToSupabase(trip).catch(() => {});
  return { trip, splits };
}

export function payTrip(tripCode: string, method: "promptpay" | "card") {
  const db = readDb();
  const trip = db.trips.find((t) => t.code === tripCode);
  if (!trip) return null;
  if (trip.status === "pending_payment") {
    markPaid(trip, method, nowIso());
    const user = db.users.find((u) => u.id === trip.userId);
    if (user) user.points += Math.floor(trip.pricing.total / 100);
    writeDb(db);
    syncTripToSupabase(trip).catch(() => {});
    sendSmsAlert(
      trip.contact.phone,
      `Seatoo Confirmed: ${trip.code} (${trip.date}). View your 1-QR Boarding Pass at ${process.env.NEXT_PUBLIC_APP_URL || "https://seatoo.co"}/account`,
    ).catch(() => {});
    sendBookingEmail(
      trip.contact.email,
      `Seatoo E-Ticket Confirmed — ${trip.code}`,
      `<h2>Booking Confirmed: ${trip.code}</h2><p>Hi ${trip.contact.name}, your Koh Lipe trip (${trip.date} – ${trip.returnDate}) is confirmed. Total paid: THB ${trip.pricing.total.toLocaleString()}.</p><p><a href="${process.env.NEXT_PUBLIC_APP_URL || "https://seatoo.co"}/account">Open your 1-QR Boarding Pass</a></p>`,
    ).catch(() => {});
  }
  return trip;
}

function refreshTripStatus(trip: Trip) {
  if (trip.status === "cancelled" || trip.status === "pending_payment") return;
  const active = trip.legs.filter((l) => l.status !== "declined");
  if (active.length && active.every((l) => l.status === "completed")) trip.status = "completed";
  else if (active.some((l) => l.status === "completed" || l.status === "checked_in")) trip.status = "in_progress";
  else trip.status = "confirmed";
}

const LEG_EVENT: Record<string, { th: string; en: string }> = {
  accepted: { th: "ยืนยันรับงานแล้ว", en: "confirmed" },
  checked_in: { th: "เช็คอินผู้โดยสารแล้ว", en: "checked you in" },
  completed: { th: "เสร็จสิ้น", en: "completed" },
  declined: { th: "ปฏิเสธงาน กำลังหาผู้ให้บริการใหม่", en: "declined, reassigning" },
};

export function updateLeg(tripCode: string, legId: string, status: LegStatus, actor?: string) {
  const db = readDb();
  const trip = db.trips.find((t) => t.code === tripCode);
  const leg = trip?.legs.find((l) => l.id === legId);
  if (!trip || !leg) return null;
  const at = nowIso();
  leg.status = status;
  leg.updatedAt = at;
  const ev = LEG_EVENT[status];
  if (ev) {
    trip.events.push({
      at,
      kind: status === "declined" ? "warning" : "success",
      text: {
        th: `${leg.title.th} — ${ev.th}${actor ? ` (${actor})` : ""}`,
        en: `${leg.title.en} — ${ev.en}${actor ? ` (${actor})` : ""}`,
      },
    });
  }
  if (status === "completed" && leg.payout > 0 && !db.payouts.some((p) => p.tripCode === tripCode && p.legId === legId)) {
    db.payouts.push({ id: code("PO", 6), partnerId: leg.partnerId, tripCode, legId, amount: leg.payout, status: "pending", createdAt: at });
  }
  refreshTripStatus(trip);
  writeDb(db);
  return { trip, leg };
}

export function addEvent(trip: Trip, event: TripEvent) {
  trip.events.push(event);
}

export function findUserByPhone(phone: string) {
  return readDb().users.find((u) => samePhone(u.phone, phone));
}

export function upsertTraveler(phone: string, name?: string, email?: string) {
  const db = readDb();
  const digits = phone.replace(/\D/g, ""); // stored as typed; matched with samePhone()
  let user = db.users.find((u) => samePhone(u.phone, digits));
  if (!user) {
    user = { id: code("u-", 8), phone: digits, name: name || "Traveler", email, role: "traveler", points: 0, createdAt: nowIso() };
    db.users.push(user);
    writeDb(db);
  } else if (name && user.name === "Traveler") {
    user.name = name;
    writeDb(db);
  }
  return user;
}
