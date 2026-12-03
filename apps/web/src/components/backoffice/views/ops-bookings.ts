"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CheckInPoint, ConciergeBooking } from "@seatoo/domain/concierge";
import type { GuaranteeStatus } from "@seatoo/domain/guarantee";

/** One row of GET /api/v1/ops/bookings (docs/pm/CONTRACTS.md). `booking` has IDs masked. */
export interface OpsRow {
  booking: ConciergeBooking;
  /** Where the guest actually travels after any rebooking. */
  trip: { boat: string; date: string; guarantee: { id: string; status: GuaranteeStatus; cause: string } | null };
}

export interface OpsSummary {
  bookings: number;
  pax: number;
  lateRefunds: number;
}

/** Query of GET /api/v1/ops/bookings (docs/pm/CONTRACTS.md). Empty values are left out. */
export interface OpsBookingsQuery {
  date?: string;
  status?: string;
  /** YYYY-MM-DD: only trips not finished before that day. */
  from?: string;
  /** Support search (code, contact/passenger name, 4+ phone digits). Server caps at 50 rows. */
  q?: string;
  /** Default and max 500, newest trips kept. */
  limit?: number;
}

/** The querystring sent for a query (stable key order as given, empty values dropped). */
export function opsBookingsQs(query: OpsBookingsQuery): string {
  return new URLSearchParams(
    Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(([k, v]) => [k, String(v)]),
  ).toString();
}

/**
 * Loads GET /api/v1/ops/bookings (admin / pier) and refetches when the query changes.
 * `error: "offline"` on network failure. A late answer for an older query is dropped.
 */
export function useOpsBookings(query: OpsBookingsQuery, enabled = true) {
  const [rows, setRows] = useState<OpsRow[] | null>(null);
  const [summary, setSummary] = useState<OpsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const qs = opsBookingsQs(query);
  const latest = useRef(qs);
  /** The querystring `rows` answer (so a caller can tell stale rows from fresh ones). */
  const [loadedQs, setLoadedQs] = useState<string | null>(null);

  const reload = useCallback(async () => {
    latest.current = qs;
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/ops/bookings${qs ? `?${qs}` : ""}`, { cache: "no-store" });
      const d = await res.json().catch(() => ({}));
      if (latest.current !== qs) return;
      if (!res.ok) {
        setError(d.error ?? "server_error");
        return;
      }
      setError(null);
      setRows(d.rows ?? []);
      setLoadedQs(qs);
      setSummary(d.summary ?? null);
    } catch {
      if (latest.current === qs) setError("offline");
    } finally {
      if (latest.current === qs) setLoading(false);
    }
  }, [qs, enabled]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { rows, summary, error, loading, reload, setRows, loadedQs };
}

export type CheckInResult = { ok: true; booking: ConciergeBooking; alreadyCheckedIn: boolean } | { ok: false; error: string };

/** POST /api/v1/ops/bookings/:code/check-in — idempotent, so retrying after a dropped connection is safe. */
export async function postCheckIn(code: string, point: CheckInPoint): Promise<CheckInResult> {
  try {
    const res = await fetch(`/api/v1/ops/bookings/${encodeURIComponent(code)}/check-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ point }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: d.error ?? "server_error" };
    return { ok: true, booking: d.booking, alreadyCheckedIn: Boolean(d.alreadyCheckedIn) };
  } catch {
    return { ok: false, error: "offline" };
  }
}
