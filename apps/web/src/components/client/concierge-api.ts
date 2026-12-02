/**
 * Thin browser-side wrappers around the guest `/api/v1` endpoints (see docs/pm/CONTRACTS.md).
 * No business rules here: price, cutoff, eligibility and quota are decided by the API.
 */
import type { ConciergeBooking, CUTOFF_CONFIG, Eligibility } from "@seatoo/domain/concierge";
import type { GuaranteeStatus } from "@seatoo/domain/guarantee";
import type { Flight, LText, PassengerManifestEntry } from "@seatoo/domain/types";

export interface FlightAvailability {
  date: string;
  eligibility: Eligibility;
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
export type GuestBooking = Omit<ConciergeBooking, "quote" | "payment"> & {
  quote: Omit<ConciergeBooking["quote"], "estimatedCost" | "estimatedContribution" | "resortCommission">;
  payment?: { method: "card" | "promptpay"; paidAt?: string };
};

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
  resortSlug?: string;
  contact: { name: string; phone: string; email?: string; whatsapp?: string };
  passengers: PassengerManifestEntry[];
  pdpaAccepted: boolean;
}

export interface PayResult {
  status: "successful" | "pending" | "failed";
  authorizeUri?: string | null;
  qrImageUrl?: string | null;
  failureMessage?: string | null;
}

export class ApiError extends Error {
  constructor(public code: string, public status: number) {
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
  booking: (code: string) => call<{ booking: GuestBooking; guarantee: GuestGuarantee | null }>(`/api/v1/bookings/${encodeURIComponent(code)}`),
  pay: (code: string, body: { method: "card"; cardToken?: string } | { method: "promptpay" }) =>
    call<PayResult>(`/api/v1/bookings/${encodeURIComponent(code)}/pay`, { method: "POST", body: JSON.stringify(body) }),
};

/** Guest-facing text for API error codes. */
export function errorText(code: string, t: (th: string, en: string) => string): string {
  switch (code) {
    case "pdpa_required":
      return t("กรุณายอมรับนโยบายความเป็นส่วนตัวก่อนจอง", "Please accept the privacy policy to continue.");
    case "invalid_date":
      return t("วันที่ไม่ถูกต้อง", "Please enter a valid date.");
    case "date_in_past":
      return t("วันเดินทางต้องไม่เป็นวันที่ผ่านมาแล้ว", "The travel date can't be in the past.");
    case "return_before_outbound":
      return t("วันกลับต้องอยู่หลังวันเดินทางไป", "The return date must be after your arrival date.");
    case "invalid_contact":
      return t("กรุณากรอกชื่อและเบอร์โทรผู้ติดต่อให้ครบ", "Please enter a contact name and a valid phone number.");
    case "invalid_passengers":
      return t("กรุณากรอกชื่อ เลขพาสปอร์ต/บัตรประชาชน และสัญชาติของผู้เดินทางทุกคน", "Please fill in every traveller's name, passport/ID number and nationality.");
    case "unknown_flight":
      return t("ไม่พบเที่ยวบินนี้ในตารางเที่ยวบินเช้าที่ลงหาดใหญ่", "We couldn't find this flight among the morning arrivals at Hat Yai.");
    case "lands_after_cutoff":
    case "not_eligible":
      return t("เที่ยวบินนี้ลงจอดหลังเวลาตัดรับของเรือรอบสุดท้ายที่เรารับประกัน", "This flight lands after the cutoff for the last guaranteed boat.");
    case "unknown_resort":
      return t("ไม่พบรีสอร์ตนี้", "We don't recognise this resort link.");
    case "flight_quota_full":
      return t("เที่ยวบินนี้เต็มแล้วสำหรับวันที่เลือก", "This flight is full for that date.");
    case "not_payable":
      return t("การจองนี้ชำระเงินแล้วหรือไม่สามารถชำระได้", "This booking is already paid or can no longer be paid.");
    case "invalid_card_token":
      return t("ข้อมูลบัตรไม่ถูกต้อง กรุณาลองใหม่", "We couldn't read the card details. Please try again.");
    case "payments_unavailable":
      return t("ระบบชำระเงินยังไม่พร้อมใช้งาน กรุณาติดต่อเรา", "Payments are not available right now. Please contact us.");
    case "not_found":
      return t("ไม่พบการจองนี้", "We couldn't find this booking.");
    case "network_error":
      return t("เชื่อมต่อไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่", "Connection problem. Check your internet and try again.");
    default:
      return t("เกิดข้อผิดพลาด กรุณาลองใหม่", "Something went wrong. Please try again.");
  }
}
