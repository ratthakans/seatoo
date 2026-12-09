import { NextRequest, NextResponse } from "next/server";
import { parseRoute, type IslandRoute } from "@seatoo/domain/routes";
import { SESSION_COOKIE, tokenFrom, userFromToken } from "@seatoo/server/auth";
import { BookingError } from "@seatoo/server/bookings";
import type { User, UserRole } from "@seatoo/domain/types";

/** User from `Authorization: Bearer <token>` (SEATOO App) or the `sid` cookie (web). */
export async function requestUser(req: NextRequest): Promise<User | null> {
  return userFromToken(tokenFrom(req.headers.get("authorization"), req.cookies.get(SESSION_COOKIE)?.value));
}

export function requestToken(req: NextRequest) {
  return tokenFrom(req.headers.get("authorization"), req.cookies.get(SESSION_COOKIE)?.value);
}

export async function requireRole(req: NextRequest, roles: UserRole[]): Promise<User | NextResponse> {
  const user = await requestUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!roles.includes(user.role)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return user;
}

export async function readJson<T = Record<string, unknown>>(req: NextRequest): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export function apiError(e: unknown) {
  if (e instanceof BookingError) return NextResponse.json({ error: e.code }, { status: e.status });
  console.error(e);
  return NextResponse.json({ error: "server_error" }, { status: 500 });
}

export function appUrl(req: NextRequest) {
  return process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
}

/**
 * Cron routes: Vercel Cron sends `Authorization: Bearer $CRON_SECRET`; an admin may also trigger them.
 * Without CRON_SECRET outside production (dev/CI) anyone may call them.
 */
export async function cronAllowed(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && req.headers.get("authorization") === `Bearer ${cronSecret}`) return true;
  if ((await requestUser(req))?.role === "admin") return true;
  return !cronSecret && process.env.NODE_ENV !== "production";
}

/** `?route=` (I-1): missing → Koh Lipe; unknown → a 400 `unknown_route` response to return as is. */
export function routeParam(req: NextRequest): IslandRoute | NextResponse {
  return parseRoute(req.nextUrl.searchParams.get("route")) ?? NextResponse.json({ error: "unknown_route" }, { status: 400 });
}

/** Caller IP for per-IP limits (first X-Forwarded-For hop on Vercel). */
export function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/** R-18: the guest key from `?k=`, the `X-Booking-Key` header, or a JSON body field. */
export function guestKeyFrom(req: NextRequest, body?: { key?: unknown } | null) {
  const k = req.nextUrl.searchParams.get("k") || req.headers.get("x-booking-key") || (typeof body?.key === "string" ? body.key : "");
  return k.trim() || undefined;
}
