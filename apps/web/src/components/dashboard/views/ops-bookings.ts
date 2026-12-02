"use client";

import { useCallback, useEffect, useState } from "react";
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

/** Loads GET /api/v1/ops/bookings?date=&status= (admin / pier). `error: "offline"` on network failure. */
export function useOpsBookings(query: { date?: string; status?: string }, enabled = true) {
  const [rows, setRows] = useState<OpsRow[] | null>(null);
  const [summary, setSummary] = useState<OpsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => Boolean(v)) as [string, string][]).toString();

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/ops/bookings${qs ? `?${qs}` : ""}`, { cache: "no-store" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error ?? "server_error");
        return;
      }
      setError(null);
      setRows(d.rows ?? []);
      setSummary(d.summary ?? null);
    } catch {
      setError("offline");
    } finally {
      setLoading(false);
    }
  }, [qs, enabled]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { rows, summary, error, loading, reload, setRows };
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
