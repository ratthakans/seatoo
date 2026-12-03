import { Partner, Stay } from "./types";
import { RESORTS } from "./resorts";

export { FLIGHTS, RETURN_FLIGHTS, OPERATORS, BOAT_SLOTS } from "./schedule";
export { SUPPORT_PHONE, SUPPORT_WHATSAPP, TAT_LICENSE } from "./contact";

/** v7.1 partners: van drivers, the pier Host desk and the partner resorts. Internal (bank details) — server only. */
export const PARTNERS: Partner[] = [
  {
    id: "drv-ek",
    name: "เอกชัย สุขสม (Hong Move EV)",
    role: "driver",
    phone: "081-990-2145",
    vehicle: "Hong Move 100% EV · BYD Atto 3 · ฮฉ 4821 สงขลา",
    rating: 4.97,
    bankAccount: "KBank •••• 2145",
  },
  {
    id: "drv-boy",
    name: "ธีรพงษ์ แก้วมณี (Hong Move EV)",
    role: "driver",
    phone: "084-512-0933",
    vehicle: "Hong Move EV MPV · BYD M6 VIP · กข 7719 สงขลา",
    rating: 4.94,
    bankAccount: "SCB •••• 0933",
  },
  {
    id: "pier-mind",
    name: "ทีม Seatoo ปากบารา",
    role: "pier",
    phone: "074-882-190",
    vehicle: "Pak Bara Pier Fast-Track Desk",
    rating: 5,
    bankAccount: "-",
  },
  {
    id: "res-idyllic",
    name: "Idyllic Concept Resort",
    role: "resort",
    phone: "074-750-399",
    vehicle: "Sunrise Beach",
    rating: 4.9,
    bankAccount: "SCB •••• 0399",
  },
  {
    id: "res-castaway",
    name: "Castaway Resort",
    role: "resort",
    phone: "074-750-111",
    vehicle: "Sunrise Beach",
    rating: 4.8,
    bankAccount: "KBank •••• 0111",
  },
  {
    id: "res-akira",
    name: "Akira Lipe Resort",
    role: "resort",
    phone: "074-750-222",
    vehicle: "Pattaya Beach",
    rating: 4.8,
    bankAccount: "BBL •••• 0222",
  },
  {
    id: "res-mali",
    name: "Mali Resort",
    role: "resort",
    phone: "074-750-333",
    vehicle: "Pattaya Beach",
    rating: 4.9,
    bankAccount: "KTB •••• 0333",
  },
  {
    id: "res-irene",
    name: "Irene Resort Koh Lipe",
    role: "resort",
    phone: "074-750-444",
    vehicle: "Sunrise Beach",
    rating: 4.95,
    bankAccount: "KBank •••• 0444",
  },
  {
    id: "res-tenmoons",
    name: "Ten Moons Lipe Resort",
    role: "resort",
    phone: "074-750-555",
    vehicle: "Sunrise Beach",
    rating: 4.9,
    bankAccount: "SCB •••• 0555",
  },
  {
    id: "res-serendipity",
    name: "Serendipity Beach Resort",
    role: "resort",
    phone: "074-750-666",
    vehicle: "Sunrise Beach",
    rating: 4.92,
    bankAccount: "BBL •••• 0666",
  },
  {
    id: "res-bulow",
    name: "Bulow Casa Grand View",
    role: "resort",
    phone: "074-750-777",
    vehicle: "Pattaya Beach",
    rating: 4.86,
    bankAccount: "KTB •••• 0777",
  },
];

/** What SEATOO pays and earns per resort. Never import into a client component (S-8). */
const STAY_TERMS: Record<string, Pick<Stay, "costPerNight" | "commissionRate" | "partnerId">> = {
  "idyllic-concept": { costPerNight: 3825, commissionRate: 0.08, partnerId: "res-idyllic" },
  "irene-resort": { costPerNight: 7565, commissionRate: 0.08, partnerId: "res-irene" },
  castaway: { costPerNight: 3570, commissionRate: 0.08, partnerId: "res-castaway" },
  "ten-moons": { costPerNight: 4760, commissionRate: 0.08, partnerId: "res-tenmoons" },
  "akira-lipe": { costPerNight: 4080, commissionRate: 0.08, partnerId: "res-akira" },
  "mali-resort": { costPerNight: 3825, commissionRate: 0.08, partnerId: "res-mali" },
  "serendipity-lipe": { costPerNight: 5270, commissionRate: 0.08, partnerId: "res-serendipity" },
  "bulow-casa": { costPerNight: 4165, commissionRate: 0.08, partnerId: "res-bulow" },
};

export const STAYS: Stay[] = RESORTS.map((r) => ({ ...r, ...STAY_TERMS[r.slug] }));

export function findPartner(id: string) {
  return PARTNERS.find((p) => p.id === id);
}
export function findStay(slug: string) {
  return STAYS.find((s) => s.slug === slug);
}
