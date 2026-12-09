/**
 * SEATOO storage (P-16). One async API, two backends:
 *
 * - **Postgres** when `DATABASE_URL` is set (Supabase in production). Each collection is a table in the
 *   `seatoo` schema holding one JSON row per record. Every write goes through `mutateDb()`, which takes a
 *   transaction-scoped advisory lock, re-reads the data and saves only the rows that changed, so two
 *   serverless instances can never overwrite each other (seat quota, sessions, OTP).
 * - **Local JSON file** otherwise (dev, CI, smoke). `SEATOO_DB_DIR` points it at a throwaway folder.
 *
 * Callers never see the backend: read with `readDb()`, change with `mutateDb(db => …)`.
 */
import { randomInt } from "crypto";
import fs from "fs";
import path from "path";
import { samePhone } from "@seatoo/domain/phone";
import { addDays } from "@seatoo/domain/clock";
import type { Database, User } from "@seatoo/domain/types";

export function today() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
}
/** Bangkok wall-clock time "HH:MM". */
export function bangkokNowHHMM(d = new Date()) {
  return d.toLocaleTimeString("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hour12: false });
}
export function nowIso() {
  return new Date().toISOString();
}

export function code(prefix: string, len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[randomInt(chars.length)]; // R-18: crypto, not Math.random
  return `${prefix}${out}`;
}

/** Demo accounts for the local file database (dev, CI, smoke). Never seeded into Postgres. */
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
  const drivers = [
    {
      id: "drv-ek",
      name: "เอกชัย สุขสม",
      phone: "0819902145",
      vanPlate: "ฮฉ 4821 สงขลา",
      vehicle: "VIP Commuter Van (10 seats)",
      active: true,
    },
    {
      id: "drv-boy",
      name: "ธีรพงษ์ แก้วมณี",
      phone: "0845120933",
      vanPlate: "กข 7719 สงขลา",
      vehicle: "VIP Commuter Van (10 seats)",
      active: true,
    },
  ];
  return { ...emptyDb(), users, drivers };
}

function emptyDb(): Database {
  return {
    users: [],
    sessions: [],
    bookings: [],
    orders: [],
    reviews: [],
    guaranteeCases: [],
    delayLog: [],
    partnerLeads: [],
    waitlist: [],
    drivers: [],
  };
}

type Collection = keyof Database;

/**
 * Table per collection. `newestFirst` collections are kept with the latest record at index 0 (code uses
 * `unshift`), so they load in reverse insertion order.
 */
const TABLES: Record<Collection, { table: string; key: string; newestFirst: boolean }> = {
  users: { table: "users", key: "id", newestFirst: false },
  sessions: { table: "sessions", key: "token", newestFirst: false },
  bookings: { table: "bookings", key: "code", newestFirst: true },
  orders: { table: "orders", key: "code", newestFirst: true },
  reviews: { table: "reviews", key: "id", newestFirst: true },
  guaranteeCases: { table: "guarantee_cases", key: "id", newestFirst: true },
  delayLog: { table: "delay_log", key: "key", newestFirst: false },
  partnerLeads: { table: "partner_leads", key: "id", newestFirst: true },
  waitlist: { table: "waitlist", key: "id", newestFirst: true },
  drivers: { table: "drivers", key: "id", newestFirst: false },
};
const COLLECTIONS = Object.keys(TABLES) as Collection[];

// ---------------------------------------------------------------- Postgres driver

type Row = Record<string, unknown>;
export interface SqlDriver {
  query(text: string, params?: unknown[]): Promise<Row[]>;
  /** Runs `fn` inside BEGIN … COMMIT (ROLLBACK on throw). */
  tx<T>(fn: (query: SqlDriver["query"]) => Promise<T>): Promise<T>;
}

/** Fixed key for `pg_advisory_xact_lock`: serialises every write to SEATOO data. */
const WRITE_LOCK = 7_461_001;

export const SCHEMA_SQL = [
  `create schema if not exists seatoo`,
  ...COLLECTIONS.map(
    (c) => `create table if not exists seatoo.${TABLES[c].table} (
      id text primary key,
      seq bigint generated always as identity,
      data jsonb not null,
      updated_at timestamptz not null default now()
    )`,
  ),
  `create table if not exists seatoo.kv (key text primary key, data jsonb not null, expires_at timestamptz not null)`,
  // Supabase exposes `public` over its REST API; this schema isn't exposed, and RLS with no policies
  // blocks the anon/authenticated roles anyway. The server connects as the table owner.
  ...[...COLLECTIONS.map((c) => TABLES[c].table), "kv"].map((t) => `alter table seatoo.${t} enable row level security`),
];

let driver: SqlDriver | null | undefined;
let ready: Promise<void> | null = null;

/** Tests inject an in-process Postgres (PGlite); pass null to go back to the file backend. */
export function setSqlDriverForTests(d: SqlDriver | null) {
  driver = d;
  ready = null;
}

async function pgDriver(url: string): Promise<SqlDriver> {
  const { Pool } = await import("pg");
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const pool = new Pool({ connectionString: url, max: 3, ssl: local ? undefined : { rejectUnauthorized: false } });
  return {
    query: async (text, params) => (await pool.query(text, params as unknown[])).rows,
    tx: async (fn) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const out = await fn(async (text, params) => (await client.query(text, params as unknown[])).rows);
        await client.query("commit");
        return out;
      } catch (e) {
        await client.query("rollback").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

async function sql(): Promise<SqlDriver | null> {
  if (driver === undefined) {
    const url = process.env.DATABASE_URL;
    driver = url ? await pgDriver(url) : null;
  }
  if (driver && !ready) ready = migrate(driver);
  if (driver) await ready;
  return driver;
}

async function migrate(d: SqlDriver) {
  for (const stmt of SCHEMA_SQL) await d.query(stmt);
  await ensureAdmins(d);
}

/** `SEATOO_ADMIN_PHONES` (comma-separated) get an admin account. Admin is never granted through the API. */
async function ensureAdmins(d: SqlDriver) {
  const phones = (process.env.SEATOO_ADMIN_PHONES ?? "")
    .split(",")
    .map((p) => p.replace(/\D/g, ""))
    .filter((p) => p.length >= 9);
  if (!phones.length) return;
  await d.tx(async (q) => {
    await q("select pg_advisory_xact_lock($1)", [WRITE_LOCK]);
    const { db, snap } = await loadAll(q);
    for (const phone of phones) {
      const user = db.users.find((u) => samePhone(u.phone, phone));
      if (user) user.role = "admin";
      else db.users.push({ id: code("u-", 8), phone, name: "Seatoo Ops", role: "admin", points: 0, createdAt: nowIso() });
    }
    await saveDiff(q, db, snap);
  });
}

type Snapshot = Record<Collection, Map<string, string>>;

async function loadAll(q: SqlDriver["query"]): Promise<{ db: Database; snap: Snapshot }> {
  const db = emptyDb();
  const snap = {} as Snapshot;
  for (const c of COLLECTIONS) {
    const { table, newestFirst } = TABLES[c];
    const rows = await q(`select id, data from seatoo.${table} order by seq ${newestFirst ? "desc" : "asc"}`);
    snap[c] = new Map();
    (db[c] as unknown[]) = rows.map((r) => {
      const data = typeof r.data === "string" ? JSON.parse(r.data) : r.data;
      snap[c].set(String(r.id), JSON.stringify(data));
      return data;
    });
  }
  return { db, snap };
}

/**
 * Upserts changed/new records and deletes removed ones. New `newestFirst` records are inserted
 * oldest-first so the newest gets the highest `seq`.
 */
async function saveDiff(q: SqlDriver["query"], db: Database, snap: Snapshot) {
  for (const c of COLLECTIONS) {
    const { table, key, newestFirst } = TABLES[c];
    const records = (db[c] as unknown as Row[]) ?? [];
    const ids: string[] = [];
    const datas: string[] = [];
    const seen = new Set<string>();
    const ordered = newestFirst ? [...records].reverse() : records;
    for (const r of ordered) {
      const id = String(r[key]);
      seen.add(id);
      const json = JSON.stringify(r);
      if (snap[c].get(id) !== json) {
        ids.push(id);
        datas.push(json);
      }
    }
    const gone = [...snap[c].keys()].filter((id) => !seen.has(id));
    if (ids.length) {
      await q(
        `insert into seatoo.${table} (id, data)
         select u.id, u.data::jsonb from unnest($1::text[], $2::text[]) with ordinality as u(id, data, n) order by u.n
         on conflict (id) do update set data = excluded.data, updated_at = now()`,
        [ids, datas],
      );
    }
    if (gone.length) await q(`delete from seatoo.${table} where id = any($1::text[])`, [gone]);
  }
}

// ---------------------------------------------------------------- File backend

const DB_DIR = process.env.SEATOO_DB_DIR || (process.env.VERCEL ? "/tmp" : path.join(process.cwd(), "data"));
const DB_PATH = path.join(DB_DIR, "seatoo-db.json");
let cache: Database | null = null;

/** Tables of the pre-v7.1 multi-product model (X-2). Dropped from older local DB files on read. */
const LEGACY_TABLES = ["trips", "splits", "advisories", "payouts", "rentalOff", "inventory"];

function withV71Tables(db: Database): Database {
  for (const t of LEGACY_TABLES) delete (db as unknown as Record<string, unknown>)[t];
  for (const c of COLLECTIONS) (db[c] as unknown[]) ??= [];
  return db;
}

function readFileDb(): Database {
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
  writeFileDb(cache);
  return cache;
}

function writeFileDb(db: Database) {
  cache = db;
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // read-only filesystem: keep the in-memory copy
  }
}

let fileQueue: Promise<unknown> = Promise.resolve();

// ---------------------------------------------------------------- Public API

/** A snapshot of all data. Do not mutate it — use `mutateDb`. */
export async function readDb(): Promise<Database> {
  const d = await sql();
  if (!d) return readFileDb();
  return (await loadAll(d.query)).db;
}

/**
 * Read-modify-write under a lock. `fn` gets a fresh copy; whatever it changes is saved when it returns.
 * If it throws, nothing is saved. Do not call `mutateDb` from inside `fn`.
 */
export async function mutateDb<T>(fn: (db: Database) => T | Promise<T>): Promise<T> {
  const d = await sql();
  if (d) {
    return d.tx(async (q) => {
      await q("select pg_advisory_xact_lock($1)", [WRITE_LOCK]);
      const { db, snap } = await loadAll(q);
      const out = await fn(db);
      await saveDiff(q, db, snap);
      return out;
    });
  }
  const run = fileQueue.then(async () => {
    const db = structuredClone(readFileDb());
    const out = await fn(db);
    writeFileDb(db);
    return out;
  });
  fileQueue = run.catch(() => {});
  return run;
}

const kvMemory = new Map<string, { data: unknown; expiresAt: number }>();

/**
 * Small expiring key/value records (OTP codes, rate-limit counters — P-17), updated atomically.
 * `fn` gets the current value (undefined if missing or expired) and returns the next value
 * (undefined deletes it), its time-to-live and the result to hand back.
 */
export async function kvUpdate<V, R>(
  key: string,
  fn: (current: V | undefined) => { next: V | undefined; ttlMs: number; result: R },
): Promise<R> {
  const d = await sql();
  if (!d) {
    const now = Date.now();
    const cur = kvMemory.get(key);
    const { next, ttlMs, result } = fn(cur && cur.expiresAt > now ? (cur.data as V) : undefined);
    if (next === undefined) kvMemory.delete(key);
    else kvMemory.set(key, { data: next, expiresAt: now + ttlMs });
    return result;
  }
  return d.tx(async (q) => {
    await q("select pg_advisory_xact_lock(hashtext($1))", [`kv:${key}`]);
    const rows = await q("select data from seatoo.kv where key = $1 and expires_at > now()", [key]);
    const raw = rows[0]?.data;
    const cur = (typeof raw === "string" ? JSON.parse(raw) : raw) as V | undefined;
    const { next, ttlMs, result } = fn(cur);
    if (next === undefined) await q("delete from seatoo.kv where key = $1", [key]);
    else
      await q(
        `insert into seatoo.kv (key, data, expires_at) values ($1, $2::jsonb, now() + make_interval(secs => $3))
         on conflict (key) do update set data = excluded.data, expires_at = excluded.expires_at`,
        [key, JSON.stringify(next), ttlMs / 1000],
      );
    // opportunistic cleanup
    if (Math.random() < 0.05) await q("delete from seatoo.kv where expires_at <= now()");
    return result;
  });
}

/** Clears the in-process memory of both backends' caches (tests). */
export function resetDbCacheForTests() {
  cache = null;
  kvMemory.clear();
}

export async function findUserByPhone(phone: string) {
  return (await readDb()).users.find((u) => samePhone(u.phone, phone));
}

/** Insert a user found by phone, or return the existing one. Call inside `mutateDb`. */
export function upsertTravelerIn(db: Database, phone: string, name?: string, email?: string) {
  const digits = phone.replace(/\D/g, ""); // stored as typed; matched with samePhone()
  let user = db.users.find((u) => samePhone(u.phone, digits));
  if (!user) {
    user = { id: code("u-", 8), phone: digits, name: name || "Traveler", email, role: "traveler", points: 0, createdAt: nowIso() };
    db.users.push(user);
  } else if (name && user.name === "Traveler") {
    user.name = name;
  }
  return user;
}

export async function upsertTraveler(phone: string, name?: string, email?: string) {
  const existing = await findUserByPhone(phone);
  if (existing && !(name && existing.name === "Traveler")) return existing;
  return mutateDb((db) => upsertTravelerIn(db, phone, name, email));
}
