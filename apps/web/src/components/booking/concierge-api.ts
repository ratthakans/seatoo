/**
 * Thin browser-side wrappers around the guest `/api/v1` endpoints (see docs/pm/CONTRACTS.md).
 * No business rules here: price, cutoff, eligibility and quota are decided by the API.
 */
import type { CUTOFF_CONFIG, Eligibility, PublicBooking } from "@seatoo/domain/concierge";
import type { GuaranteeStatus } from "@seatoo/domain/guarantee";
import type { Flight, Lang, LText, PassengerManifestEntry } from "@seatoo/domain/types";
import { errorText as tokenErrorText } from "@seatoo/design-tokens";

export interface FlightAvailability {
  date: string;
  eligibility: Eligibility;
  /** Latest boat the guarantee is sold against (from CUTOFF_CONFIG on the server). */
  lastGuaranteedBoat: string;
  quota: number;
  booked: number;
  seatsLeft: number;
}

export interface EligibilityList {
  config: typeof CUTOFF_CONFIG;
  flights: { flight: Flight; eligibility: Eligibility }[];
}

export interface GuestQuote {
  product: { id: string; name: LText; included: LText[]; priceUsdDisplay: number };
  pax: number;
  pricePerPerson: number;
  total: number;
  parkFeeDueOnSite: number;
}

/** Booking as the API returns it to guests (no internal cost fields, ID numbers masked). */
export type GuestBooking = PublicBooking;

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
  eligibleFlights: () => call<EligibilityList>("/api/v1/eligibility"),
  availability: (flight: string, date: string) =>
    call<FlightAvailability>(`/api/v1/eligibility?flight=${encodeURIComponent(flight)}&date=${encodeURIComponent(date)}`),
  quote: (pax: number, resort?: string) =>
    call<GuestQuote>(`/api/v1/quote?pax=${pax}${resort ? `&resort=${encodeURIComponent(resort)}` : ""}`),
  createBooking: (body: CreateBookingBody) =>
    call<{ booking: GuestBooking }>("/api/v1/bookings", { method: "POST", body: JSON.stringify(body) }),
  booking: (code: string) =>
    call<{ booking: GuestBooking; guarantee: GuestGuarantee | null }>(`/api/v1/bookings/${encodeURIComponent(code)}`),
  setReturnBoat: (code: string, body: { returnBoat: string; phone?: string }) =>
    call<{ booking: GuestBooking }>(`/api/v1/bookings/${encodeURIComponent(code)}/return-boat`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  pay: (code: string, body: { method: PayMethod }) =>
    call<PayResult>(`/api/v1/bookings/${encodeURIComponent(code)}/pay`, { method: "POST", body: JSON.stringify(body) }),
};

/** Old or client-side codes → the design-token key that has the same meaning. */
const ERROR_ALIASES: Record<string, string> = { network_error: "network", not_eligible: "lands_after_cutoff" };

/** Guest-facing text for an API error code; every word comes from `@seatoo/design-tokens`. */
export function errorText(code: string, lang: Lang): string {
  return tokenErrorText(ERROR_ALIASES[code] ?? code, lang);
}
