/**
 * Thin browser-side wrappers around the guest `/api/v1` endpoints (see docs/pm/CONTRACTS.md).
 * No business rules here: price, cutoff, eligibility and quota are decided by the API.
 */
import type { PublicBooking } from "@seatoo/domain/concierge";
import type { GuaranteeStatus } from "@seatoo/domain/guarantee";
import type { Lang, LText, PassengerManifestEntry } from "@seatoo/domain/types";
import { errorText as tokenErrorText } from "@seatoo/design-tokens";
import type { components } from "@/lib/api-types";

type Schemas = components["schemas"];

/** `GET /api/v1/eligibility?flight=&date=` — one flight's eligibility + seats left on `date`. */
export type FlightAvailability = Schemas["FlightAvailability"];

/**
 * `GET /api/v1/eligibility?date=` — every known HDY arrival with eligibility, SEATOO seats left on `date`
 * and the airline's own booking site (V-12), plus return-flight suggestions. SEATOO doesn't sell air tickets.
 */
export type EligibilityList = Schemas["EligibilityList"];
export type EligibleFlight = Schemas["EligibleFlight"];
export type ReturnFlight = Schemas["ReturnFlight"];

/** `GET /api/v1/sea` — season + wave forecast (V-8). Guidance only; `days` is empty when the source is down. */
export type SeaReport = Schemas["SeaReport"];
export type SeaDay = Schemas["SeaDay"];

export interface GuestQuote {
  product: { id: string; name: LText; included: LText[]; priceUsdDisplay: number };
  pax: number;
  pricePerPerson: number;
  total: number;
  parkFeeDueOnSite: number;
}

/** Booking as the API returns it to guests (no internal cost fields, ID numbers masked). */
export type GuestBooking = PublicBooking;

/** R-18: proof for guest actions — the guest key, or the contact phone the guest types. */
export interface GuestProof {
  key?: string;
  phone?: string;
}

/** `GET /api/v1/bookings/{code}`: `access: "public"` = masked names / phone / email, no room number (R-18). */
export interface GuestBookingView {
  booking: GuestBooking;
  guarantee: GuestGuarantee | null;
  access?: "owner" | "public";
  guestKey?: string;
}

export interface GuestGuarantee {
  status: GuaranteeStatus;
  newBoat?: string;
  newBoatDate?: string;
  overnight?: string;
}

export interface CreateBookingBody {
  flightCode: string;
  date: string;
  returnDate: string;
  /** B-2: boat leaving Koh Lipe; omitted = choose later on the ticket page. */
  returnBoat?: string;
  resortSlug?: string;
  /** Optional room / villa number or stay name for resort LINE Arrival Sync (v8.0). */
  roomNumber?: string;
  contact: { name: string; phone: string; email?: string; whatsapp?: string };
  passengers: PassengerManifestEntry[];
  pdpaAccepted: boolean;
}

export type PayMethod = "card" | "promptpay";

/** `POST /api/v1/bookings/{code}/pay` — live: Stripe Checkout `checkoutUrl`; sandbox: `provider: "sandbox"`. */
export interface PayResult {
  status: "successful" | "pending" | "failed";
  provider?: "sandbox";
  checkoutUrl?: string | null;
  failureMessage?: string | null;
}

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

export const conciergeApi = {
  eligibleFlights: (date?: string) => call<EligibilityList>(`/api/v1/eligibility${date ? `?date=${encodeURIComponent(date)}` : ""}`),
  availability: (flight: string, date: string) =>
    call<FlightAvailability>(`/api/v1/eligibility?flight=${encodeURIComponent(flight)}&date=${encodeURIComponent(date)}`),
  sea: () => call<SeaReport>("/api/v1/sea"),
  quote: (pax: number, resort?: string) =>
    call<GuestQuote>(`/api/v1/quote?pax=${pax}${resort ? `&resort=${encodeURIComponent(resort)}` : ""}`),
  /** R-23: `idempotencyKey` = one per booking form (see `./idempotency`). R-18: keep the returned `guestKey`. */
  createBooking: (body: CreateBookingBody, idempotencyKey?: string) =>
    call<{ booking: GuestBooking; guestKey?: string }>("/api/v1/bookings", {
      method: "POST",
      body: JSON.stringify(body),
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
    }),
  /** R-18: send the guest key (if this browser has one) as `X-Booking-Key` → `access: "owner"`. */
  booking: (code: string, key?: string) =>
    call<GuestBookingView>(`/api/v1/bookings/${encodeURIComponent(code)}`, {
      headers: key ? { "X-Booking-Key": key } : undefined,
    }),
  /** R-18 proof: `key` (guest key) or `phone` typed by the guest — never the phone from the GET (it is masked). */
  setReturnBoat: (code: string, body: { returnBoat: string } & GuestProof) =>
    call<{ booking: GuestBooking }>(`/api/v1/bookings/${encodeURIComponent(code)}/return-boat`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  /** A2: the guest key goes in `X-Booking-Key` (switching card ↔ PromptPay needs it → else 403 `owner_only`). */
  pay: (code: string, body: { method: PayMethod }, key?: string) =>
    call<PayResult>(`/api/v1/bookings/${encodeURIComponent(code)}/pay`, {
      method: "POST",
      body: JSON.stringify(body),
      headers: key ? { "X-Booking-Key": key } : undefined,
    }),
  gateFeedback: (code: string, body: { feedback: "met_driver" | "needs_help" } & GuestProof) =>
    call<{ booking: GuestBooking; opsNotified?: boolean; alreadyAlerted?: boolean }>(
      `/api/v1/bookings/${encodeURIComponent(code)}/gate-feedback`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),
};

/** Old or client-side codes → the design-token key that has the same meaning. */
const ERROR_ALIASES: Record<string, string> = { network_error: "network", not_eligible: "lands_after_cutoff" };

/** Guest-facing text for an API error code; every word comes from `@seatoo/design-tokens`. */
export function errorText(code: string, lang: Lang): string {
  return tokenErrorText(ERROR_ALIASES[code] ?? code, lang);
}
