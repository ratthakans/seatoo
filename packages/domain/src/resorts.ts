/**
 * Partner resorts as a guest may see them: name, beach, photo, rack rate, drop point.
 * No star ratings here: we only show ratings from SEATOO's own verified reviews (GL-1).
 * Cost, commission and partner ids live in catalog.ts (server side only) — S-8.
 */
import type { Stay } from "./types";

export type PublicResort = Omit<Stay, "costPerNight" | "commissionRate" | "partnerId">;

export const RESORTS: PublicResort[] = [
  {
    slug: "idyllic-concept",
    destination: "koh-lipe",
    name: "Idyllic Concept Resort",
    beach: { th: "หาดซันไรส์", en: "Sunrise Beach" },
    summary: { th: "พูลวิลล่าโมเดิร์นติดหาด สระอินฟินิตี้หันหน้าทะเล", en: "Modern beachfront villas with a sea-facing infinity pool" },
    image: "/images/stay-idyllic.jpg",
    pricePerNight: 4500,
    amenities: [
      { th: "สระอินฟินิตี้", en: "Infinity pool" },
      { th: "ติดหาด", en: "Beachfront" },
      { th: "อาหารเช้า", en: "Breakfast" },
      { th: "Wi-Fi", en: "Wi-Fi" },
    ],
    dropPoint: { th: "เรือหางยาวจอดหน้าบีชบาร์ เดิน 20 เมตรถึงล็อบบี้", en: "Longtail lands at the beach bar, 20 m to the lobby" },
    pontoonProtocol: "resort_boat",
  },
  {
    slug: "irene-resort",
    destination: "koh-lipe",
    name: "Irene Resort Koh Lipe",
    beach: { th: "หาดซันไรส์", en: "Sunrise Beach" },
    summary: { th: "ลักชัวรีพูลวิลล่าสุดเอ็กซ์คลูซีฟ 16 หลัง วิวเกาะอาดังเต็มตา", en: "Ultra-private 16-villa luxury sanctuary facing Koh Adang" },
    image: "/images/stay-irene.jpg",
    pricePerNight: 8900,
    amenities: [
      { th: "สระส่วนตัวทุกหลัง", en: "Private pool villas" },
      { th: "บัตเลอร์ส่วนตัว", en: "Personal host" },
      { th: "ติดหาดซันไรส์", en: "Sunrise beachfront" },
    ],
    dropPoint: { th: "เรือหางยาวเทียบส่งหน้าวิลล่าฝั่งเหนือของหาดซันไรส์", en: "Private landing on northern Sunrise Beach" },
    pontoonProtocol: "resort_boat",
  },
  {
    slug: "castaway",
    destination: "koh-lipe",
    name: "Castaway Resort",
    beach: { th: "หาดซันไรส์", en: "Sunrise Beach" },
    summary: { th: "บังกะโลไม้ริมทะเล บรรยากาศสบายสไตล์สายดำน้ำ", en: "Wooden seafront bungalows with a relaxed diver vibe" },
    image: "/images/stay-castaway.jpg",
    pricePerNight: 4200,
    amenities: [
      { th: "ติดหาด", en: "Beachfront" },
      { th: "ร้านดำน้ำในรีสอร์ท", en: "On-site dive shop" },
      { th: "บาร์ริมหาด", en: "Beach bar" },
    ],
    dropPoint: { th: "ส่งหน้าหาดโซน Breezy Bar", en: "Drop-off at Breezy Bar beachfront" },
    pontoonProtocol: "longtail_taxi",
  },
  {
    slug: "ten-moons",
    destination: "koh-lipe",
    name: "Ten Moons Lipe Resort",
    beach: { th: "หาดซันไรส์", en: "Sunrise Beach" },
    summary: {
      th: "วิลล่าสไตล์สเปนริมอ่าวส่วนตัว ปลายสุดหาดซันไรส์เงียบสงบ",
      en: "Intimate whitewashed villas tucked into the quiet southern tip of Sunrise Beach",
    },
    image: "/images/stay-ten-moons.jpg",
    pricePerNight: 5600,
    amenities: [
      { th: "อ่าวส่วนตัวเงียบสงบ", en: "Quiet private cove" },
      { th: "ดำน้ำตื้นหน้าหาด", en: "House reef snorkeling" },
      { th: "อาหารเช้าวิวทะเล", en: "Sea-view breakfast" },
    ],
    dropPoint: { th: "เรือหางยาวเทียบส่งหน้าหาด Ten Moons โดยตรง", en: "Direct landing on Ten Moons beach cove" },
    pontoonProtocol: "resort_boat",
  },
  {
    slug: "akira-lipe",
    destination: "koh-lipe",
    name: "Akira Lipe Resort",
    beach: { th: "หาดพัทยา", en: "Pattaya Beach" },
    summary: { th: "บูทีครีสอร์ทใกล้ถนนคนเดิน สระยาวติดทะเล", en: "Boutique resort by Walking Street with a long seaside pool" },
    image: "/images/stay-akira.jpg",
    pricePerNight: 4800,
    amenities: [
      { th: "สระว่ายน้ำ", en: "Pool" },
      { th: "สปา", en: "Spa" },
      { th: "ใกล้ถนนคนเดิน", en: "Near Walking Street" },
    ],
    dropPoint: { th: "ท่าจอดเรือหน้ารีสอร์ท หาดพัทยา", en: "Resort landing, Pattaya Beach" },
    pontoonProtocol: "longtail_taxi",
  },
  {
    slug: "mali-resort",
    destination: "koh-lipe",
    name: "Mali Resort",
    beach: { th: "หาดพัทยา", en: "Pattaya Beach" },
    summary: { th: "วิลล่าสไตล์บาหลี เดินลงทรายได้ทันที", en: "Bali-style villas that open straight onto the sand" },
    image: "/images/stay-mali.jpg",
    pricePerNight: 4500,
    amenities: [
      { th: "ติดหาด", en: "Beachfront" },
      { th: "ร้านอาหาร", en: "Restaurant" },
      { th: "อาหารเช้า", en: "Breakfast" },
    ],
    dropPoint: { th: "เทียบส่งหน้าหาดมาลีโดยตรง", en: "Direct landing at Mali's beach" },
    pontoonProtocol: "longtail_taxi",
  },
  {
    slug: "serendipity-lipe",
    destination: "koh-lipe",
    name: "Serendipity Beach Resort",
    beach: { th: "หาดซันไรส์", en: "Sunrise Beach" },
    summary: { th: "พูลวิลล่าลดหลั่นบนเนินผา วิวทะเลสีเทอร์ควอยซ์ 180 องศา", en: "Hillside pool villas cascading down to a secluded turquoise bay" },
    image: "/images/stay-serendipity.jpg",
    pricePerNight: 6200,
    amenities: [
      { th: "วิวพาโนรามา 180°", en: "180° sea panorama" },
      { th: "ร้านอาหาร On The Rocks", en: "On The Rocks dining" },
      { th: "คายัคฟรี", en: "Complimentary kayaks" },
    ],
    dropPoint: { th: "ส่งหน้าหาดโซนใต้ ซันไรส์ พร้อมพนักงานรับกระเป๋า", en: "South Sunrise Beach drop with porter service" },
    pontoonProtocol: "resort_boat",
  },
  {
    slug: "bulow-casa",
    destination: "koh-lipe",
    name: "Bulow Casa Grand View",
    beach: { th: "หาดพัทยา", en: "Pattaya Beach" },
    summary: {
      th: "รีสอร์ทติดหาดพัทยาฝั่งทรายละเอียด ใกล้จุดชมพระอาทิตย์ตก",
      en: "Expansive beachfront retreat on the quiet white-sand stretch of Pattaya Beach",
    },
    image: "/images/stay-bulow-casa.jpg",
    pricePerNight: 4900,
    amenities: [
      { th: "ติดหาดทรายขาว", en: "Powder-sand beachfront" },
      { th: "ห้องแฟมิลี่สวีท", en: "Family suites" },
      { th: "บีชคลับ", en: "Beach club" },
    ],
    dropPoint: { th: "เทียบส่งหน้าหาด Bulow หาดพัทยาฝั่งตะวันตก", en: "Direct west Pattaya Beach landing" },
    pontoonProtocol: "longtail_taxi",
  },
];

export function findResort(slug: string): PublicResort | undefined {
  return RESORTS.find((r) => r.slug === slug);
}
