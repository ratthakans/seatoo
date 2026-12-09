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

/** Error text from `@seatoo/design-tokens` (`network_error` → `network`). */
export function errorText(code: string, lang: Lang): string {
  return tokenErrorText(code === "network_error" ? "network" : code, lang);
}
