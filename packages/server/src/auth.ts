/**
 * Opaque session tokens (C-7). Web sends the token in the `sid` cookie,
 * the SEATOO App sends `Authorization: Bearer <token>`.
 */
import { randomBytes } from "crypto";
import type { AuthSession, User } from "@seatoo/domain/types";
import { nowIso, readDb, writeDb } from "./db";

export const SESSION_DAYS = 30;
export const SESSION_COOKIE = "sid";

export function createSession(userId: string, client: AuthSession["client"] = "web"): AuthSession {
  const db = readDb();
  const now = Date.now();
  const session: AuthSession = {
    token: randomBytes(32).toString("base64url"),
    userId,
    createdAt: nowIso(),
    expiresAt: new Date(now + SESSION_DAYS * 86400000).toISOString(),
    client,
  };
  // drop expired sessions while we're here
  db.sessions = db.sessions.filter((s) => Date.parse(s.expiresAt) > now);
  db.sessions.push(session);
  writeDb(db);
  return session;
}

export function userFromToken(token: string | undefined | null): User | null {
  if (!token) return null;
  const db = readDb();
  const s = db.sessions.find((x) => x.token === token);
  if (!s || Date.parse(s.expiresAt) <= Date.now()) return null;
  return db.users.find((u) => u.id === s.userId) ?? null;
}

export function revokeSession(token: string | undefined | null) {
  if (!token) return;
  const db = readDb();
  const before = db.sessions.length;
  db.sessions = db.sessions.filter((s) => s.token !== token);
  if (db.sessions.length !== before) writeDb(db);
}

/** Token from `Authorization: Bearer …` first, then the `sid` cookie value. */
export function tokenFrom(authorizationHeader: string | null, cookieValue: string | undefined): string | null {
  const m = authorizationHeader?.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  return cookieValue || null;
}

export const sessionCookieOptions = {
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: SESSION_DAYS * 86400,
};
