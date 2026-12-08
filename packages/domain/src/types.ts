import type { ConciergeBooking } from "./concierge";
import type { GuaranteeCase } from "./guarantee";
import type { VerifiedReview } from "./loyalty";
import type { MarketplaceOrder } from "./orders";

export type Lang = "th" | "en";

export interface LText {
  th: string;
  en: string;
}

export type PontoonProtocol = "resort_boat" | "longtail_taxi";

export interface Stay {
  slug: string;
  destination: string;
  name: string;
  beach: LText;
  summary: LText;
  image: string;
  pricePerNight: number;
  costPerNight: number;
  commissionRate: number;
  rating: number;
  reviews: number;
  amenities: LText[];
  dropPoint: LText;
  /** How guests transfer from the Koh Lipe pontoon to the beach (v8.0 Cashless Pontoon Handover). */
  pontoonProtocol?: PontoonProtocol;
  partnerId: string;
}

/** Van driver for HDY Gate 4 Auto-Dispatch (Master Edition v8.0). */
export interface DriverProfile {
  id: string;
  name: string;
  phone: string;
  vanPlate: string;
  vehicle: string;
  photoUrl?: string;
  active: boolean;
}

export interface Flight {
  code: string;
  airline: string;
  from: string;
  depart: string;
  arrive: string;
}

export interface BoatOperator {
  id: string;
  name: string;
  vessel: LText;
  capacity: number;
}

export type PartnerRole = "driver" | "pier" | "resort";

export interface Partner {
  id: string;
  name: string;
  role: PartnerRole;
  phone: string;
  vehicle: string;
  rating: number;
  handle?: string;
  followers?: string;
  bio?: LText;
  bankAccount: string;
  /** LINE user/group id of the resort front desk for Arrival Sync (C-8). */
  arrivalSyncLineTo?: string;
}

/** v7.1 roles (X-2: captain / shop / brand removed). */
export type UserRole = "traveler" | "driver" | "pier" | "resort" | "admin";

export interface User {
  id: string;
  phone: string;
  name: string;
  email?: string;
  role: UserRole;
  partnerId?: string;
  resortSlug?: string;
  points: number;
  createdAt: string;
}

export interface PassengerManifestEntry {
  fullName: string;
  idNumber: string;
  nationality: "TH" | "INTL";
}

export interface Database {
  users: User[];
  sessions: AuthSession[];
  bookings: ConciergeBooking[];
  orders: MarketplaceOrder[];
  reviews: VerifiedReview[];
  guaranteeCases: GuaranteeCase[];
  delayLog: FlightDelayRecord[];
  partnerLeads: PartnerLead[];
  waitlist: WaitlistEntry[];
  drivers: DriverProfile[];
}

/** "Tell me when this island opens" (I-2, plan v9). One entry per island + contact. */
export interface WaitlistEntry {
  id: string;
  createdAt: string;
  /** Island route id (see ./routes). */
  route: string;
  /** Optional preferred beach / zone id on that island (e.g. "kai-bae", "white-sand"). */
  zone?: string;
  name?: string;
  phone?: string;
  email?: string;
  lang: "th" | "en";
  /** PDPA: agreed to be contacted about this island's launch. */
  consentAt: string;
  /** Where they signed up, e.g. "islands/kood", "planner". */
  source?: string;
  /** Set when we told them the island is open. */
  notifiedAt?: string;
}

/** Resort partnership enquiry from /for-resorts (P-3). */
export interface PartnerLead {
  id: string;
  createdAt: string;
  resort: string;
  contact: string;
  role?: string;
  email: string;
  phone?: string;
  rooms?: number;
  intent: "info" | "call" | "loi";
  message?: string;
  /** approved = ops created the resort account (S-3); rejected = not a fit. */
  status: "new" | "contacted" | "closed" | "approved" | "rejected";
  /** Set when approved: the resort's slug and the user that can now log in. */
  resortSlug?: string;
  userId?: string;
  updatedAt?: string;
}

/** Opaque login session. The token is what the cookie / Bearer header carries. */
export interface AuthSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  client: "web" | "app";
}

/** One row per flight per day: what was scheduled vs what actually happened (C-6). */
export interface FlightDelayRecord {
  key: string;
  date: string;
  flightCode: string;
  airline?: string;
  scheduledArrival: string;
  revisedArrival?: string;
  delayMin: number;
  status: string;
  source: "aerodatabox-live" | "fallback" | "manual";
  firstSeenAt: string;
  updatedAt: string;
}
