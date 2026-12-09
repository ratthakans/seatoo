/**
 * Browser-side wrappers for the partner magic links (driver Gate 4 run, boat/dive operator run).
 * No login: the token in the URL is the only key. No business rules here — the API decides.
 */
import type { Lang } from "@seatoo/domain/types";
import { errorText as tokenErrorText } from "@seatoo/design-tokens";

export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
  } catch {
    throw new ApiError("network_error", 0);
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(data?.error || "server_error", res.status);
  return data;
}

export const partnerLinksApi = {
  driverMagicRun: (token: string) =>
    call<{
      code: string;
      date: string;
      boat: string;
      leadName: string;
      pax: number;
      flight: { code: string; scheduledArrival: string };
      dispatch: { driverName: string; vanPlate: string; vanTime: string; pickupPoint: string; status: string };
      telemetry: Record<string, string | undefined>;
      guaranteeStatus: string | null;
    }>(`/api/v1/driver/magic/${encodeURIComponent(token)}`),
  driverMagicEvent: (body: { magicToken: string; event: "at_gate_4" | "picked_up" | "arrived_pier"; at?: string }) =>
    call<{ ok: boolean; bookingCode: string; status: string; pierWelcomeSent: boolean }>("/api/v1/driver/events", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

/**
 * R-20: 410 = this link is gone for good (`link_replaced` when ops gave the van to another driver,
 * `booking_cancelled`, `link_expired`). Stop: never retry, never keep queued steps.
 */
export function isLinkGone(e: unknown): e is ApiError {
  return e instanceof ApiError && e.status === 410;
}

/**
 * Send steps saved offline, oldest first (R-14).
 * - no signal → stop, keep the rest for later
 * - 410 → drop everything left and report the code (R-20)
 * - any other refusal → drop that step and carry on
 * `onProgress` gets what is still left after each step so the caller can save it.
 */
export async function sendQueuedSteps<T>(
  items: T[],
  send: (item: T) => Promise<unknown>,
  onProgress: (left: T[]) => void = () => {},
): Promise<{ left: T[]; gone: string | null }> {
  let left = items;
  while (left.length) {
    try {
      await send(left[0]);
    } catch (e) {
      if (e instanceof ApiError && e.code === "network_error") return { left, gone: null };
      if (isLinkGone(e)) {
        onProgress([]);
        return { left: [], gone: e.code };
      }
    }
    left = left.slice(1);
    onProgress(left);
  }
  return { left, gone: null };
}

/** Error text from `@seatoo/design-tokens` (`network_error` → `network`). */
export function errorText(code: string, lang: Lang): string {
  return tokenErrorText(code === "network_error" ? "network" : code, lang);
}
