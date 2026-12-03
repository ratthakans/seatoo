import fs from "fs";
import { samePhone } from "@seatoo/domain/phone";
import path from "path";
import { addDays } from "@seatoo/domain/clock";
import type { Database, User } from "@seatoo/domain/types";

/** SEATOO_DB_DIR lets CI and smoke tests use a throwaway database. */
const DB_DIR = process.env.SEATOO_DB_DIR || (process.env.VERCEL ? "/tmp" : path.join(process.cwd(), "data"));
const DB_PATH = path.join(DB_DIR, "seatoo-db.json");

export function today() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
}
export function nowIso() {
  return new Date().toISOString();
}

export function code(prefix: string, len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}${out}`;
}

function seed(): Database {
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
      id: "u-resort",
      phone: "0747503990",
      name: "Idyllic Front Office",
      role: "resort",
      resortSlug: "idyllic-concept",
      points: 0,
      createdAt: addDays(t, -90) + "T09:00:00.000Z",
    },
    { id: "u-admin", phone: "0800000000", name: "Seatoo Ops", role: "admin", points: 0, createdAt: addDays(t, -120) + "T09:00:00.000Z" },
  ];

  return { users, sessions: [], bookings: [], guaranteeCases: [], delayLog: [], partnerLeads: [] };
}

let cache: Database | null = null;

/** Tables of the pre-v7.1 multi-product model (X-2). Dropped from older local DB files on read. */
const LEGACY_TABLES = ["trips", "splits", "advisories", "payouts", "waitlist", "rentalOff", "inventory"];

/** Older local DB files predate the v7.1 tables; add them empty and drop the legacy ones. */
function withV71Tables(db: Database): Database {
  for (const t of LEGACY_TABLES) delete (db as unknown as Record<string, unknown>)[t];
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
