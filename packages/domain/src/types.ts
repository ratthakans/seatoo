import type { ConciergeBooking } from "./concierge";
import type { GuaranteeCase } from "./guarantee";

export type Lang = "th" | "en";

export interface LText {
  th: string;
  en: string;
}

export type DestinationStatus = "live" | "soon";

export interface Destination {
  slug: string;
  name: LText;
  province: LText;
  tagline: LText;
  description: LText;
  image: string;
  gateway: LText;
  travelTime: LText;
  startingPrice: number;
  status: DestinationStatus;
  rating: number;
  reviews: number;
  bestSeason: LText;
}

export type ExperienceType = "longtail" | "yacht" | "freedive" | "snorkel";

export interface Experience {
  slug: string;
  destination: string;
  type: ExperienceType;
  title: LText;
  summary: LText;
  description: LText;
  image: string;
  price: number;
  cost: number;
  priceUnit: "boat" | "person";
  maxGuests: number;
  duration: LText;
  slots: string[];
  captainId: string;
  rating: number;
  reviews: number;
  highlights: LText[];
  includes: LText[];
  meetingPoint: LText;
  splittable: boolean;
}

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
  partnerId: string;
}

export interface RentalItem {
  id: string;
  name: LText;
  description: LText;
  image: string;
  pricePerDay: number;
  costPerDay: number;
  partnerId: string;
}

export interface TryOnItem {
  id: string;
  brand: string;
  name: LText;
  price: number;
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

export type PartnerRole = "driver" | "captain" | "operator" | "pier" | "resort" | "dive-shop";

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

export type UserRole = "traveler" | "driver" | "pier" | "captain" | "shop" | "resort" | "brand" | "admin";

export interface User {
  id: string;
  phone: string;
  name: string;
  email?: string;
  role: UserRole;
  partnerId?: string;
  resortSlug?: string;
  brandName?: string;
  points: number;
  createdAt: string;
}

export type LegType = "van" | "pier" | "longtail" | "experience" | "return";
export type LegStatus = "assigned" | "accepted" | "checked_in" | "completed" | "declined";

export interface TripLeg {
  id: string;
  type: LegType;
  title: LText;
  date: string;
  time: string;
  location: LText;
  partnerId: string;
  status: LegStatus;
  payout: number;
  updatedAt?: string;
}

export interface TripEvent {
  at: string;
  text: LText;
  kind: "info" | "success" | "warning";
}

export type TripStatus = "pending_payment" | "confirmed" | "in_progress" | "completed" | "cancelled";

export interface PricingLine {
  key: string;
  label: LText;
  amount: number;
  cost: number;
}

export interface TripPricing {
  lines: PricingLine[];
  subtotal: number;
  discount: number;
  discountCode?: string;
  total: number;
  cost: number;
  grossProfit: number;
  resortCommission: number;
  affiliateCommission: number;
}

export type VanTier = "join" | "hongmove-ev" | "hongmove-mpv" | "private";

export interface CartSearch {
  from: string;
  to: string;
  date: string;
  returnDate: string;
  pax: number;
  flightCode?: string;
  flightTime?: string;
  returnFlightCode?: string;
  returnFlightTime?: string;
}

export interface CartTransfer {
  slotTime: string;
  operatorId: string;
  vanType: VanTier;
}

export interface CartExperience {
  slug: string;
  date: string;
  time: string;
  split: boolean;
  splitSlots: number;
}

export interface CartRental {
  id: string;
  qty: number;
  days: number;
}

export interface PassengerManifestEntry {
  fullName: string;
  idNumber: string;
  nationality: "TH" | "INTL";
}

export interface Cart {
  search: CartSearch;
  transfer?: CartTransfer;
  stay?: { slug: string };
  dropoffResort?: string;
  passengers?: PassengerManifestEntry[];
  experiences: CartExperience[];
  rentals: CartRental[];
  delayProtection: boolean;
  tryOn: string[];
  source?: { type: "resort" | "affiliate"; slug: string };
}

export interface Trip {
  code: string;
  userId: string;
  createdAt: string;
  status: TripStatus;
  contact: { name: string; phone: string; email?: string };
  passengers?: PassengerManifestEntry[];
  pdpaAcceptedAt?: string;
  travelers: number;
  destination: string;
  date: string;
  returnDate: string;
  from: string;
  flight?: { code: string; time: string };
  cart: Cart;
  schedule?: TransferSchedule;
  pricing: TripPricing;
  payment?: { method: "promptpay" | "card"; paidAt: string; ref: string };
  legs: TripLeg[];
  events: TripEvent[];
  splitIds: string[];
  delayReported: boolean;
  purchasedTryOn: string[];
}

export interface TransferSchedule {
  vanPickup: string;
  pierArrive: string;
  boatDepart: string;
  pontoonArrive: string;
  beachArrive: string;
  bufferMin: number;
}

export interface SplitParticipant {
  id: string;
  name: string;
  phone?: string;
  amount: number;
  paid: boolean;
  paidAt?: string;
  organizer?: boolean;
}

export interface Split {
  id: string;
  tripCode: string;
  experienceSlug: string;
  date: string;
  time: string;
  total: number;
  slots: number;
  perPerson: number;
  organizer: string;
  participants: SplitParticipant[];
  createdAt: string;
}

export type SeaLevel = "calm" | "moderate" | "suspended";

export interface Advisory {
  destination: string;
  level: SeaLevel;
  wave: string;
  wind: string;
  note: LText;
  zones: LText;
  reportedBy: string;
  updatedAt: string;
}

export interface Payout {
  id: string;
  partnerId: string;
  tripCode: string;
  legId: string;
  amount: number;
  status: "pending" | "paid";
  createdAt: string;
  paidAt?: string;
}

export interface WaitlistEntry {
  id: string;
  destination: string;
  contact: string;
  createdAt: string;
}

export interface Database {
  users: User[];
  trips: Trip[];
  splits: Split[];
  advisories: Advisory[];
  payouts: Payout[];
  waitlist: WaitlistEntry[];
  rentalOff: string[];
  inventory: Record<string, number>;
  /** v7.1 */
  sessions: AuthSession[];
  bookings: ConciergeBooking[];
  guaranteeCases: GuaranteeCase[];
  delayLog: FlightDelayRecord[];
  partnerLeads: PartnerLead[];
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

export interface TransferOption {
  slotTime: string;
  operator: BoatOperator;
  schedule: TransferSchedule;
  seatsLeft: number;
  pricePerPerson: number;
  status: "recommended" | "ok" | "tight" | "unreachable";
}
