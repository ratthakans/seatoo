/// Curated Thai island destinations, Koh Lipe resort + transfer bundles, experiences & reviews.
/// Matches `packages/domain/src/routes.ts` and `packages/domain/src/resorts.ts`.
/// Only `live` routes show pricing & booking; `soon` routes show route info, live sea forecast & waitlist;
/// `info` routes (Koh Chang) are travel information only — no booking and no waitlist.
class ResortBundle {
  const ResortBundle({
    required this.slug,
    required this.routeId,
    required this.beachKey,
    required this.name,
    required this.beachEn,
    required this.beachTh,
    required this.summaryEn,
    required this.summaryTh,
    required this.dropPointEn,
    required this.dropPointTh,
    required this.asset,
    required this.pricePerNight,
    required this.rating,
    required this.reviews,
    required this.amenitiesEn,
    required this.amenitiesTh,
  });

  final String slug;
  final String routeId;
  final String beachKey; // 'sunrise' | 'pattaya'
  final String name;
  final String beachEn;
  final String beachTh;
  final String summaryEn;
  final String summaryTh;
  final String dropPointEn;
  final String dropPointTh;
  final String asset;
  final int pricePerNight;
  final double rating;
  final int reviews;
  final List<String> amenitiesEn;
  final List<String> amenitiesTh;
}

class ExperiencePackage {
  const ExperiencePackage({
    required this.id,
    required this.routeId,
    required this.titleEn,
    required this.titleTh,
    required this.subtitleEn,
    required this.subtitleTh,
    required this.durationEn,
    required this.durationTh,
    required this.priceFrom,
    required this.unitEn,
    required this.unitTh,
    required this.asset,
    required this.highlightsEn,
    required this.highlightsTh,
  });

  final String id;
  final String routeId;
  final String titleEn;
  final String titleTh;
  final String subtitleEn;
  final String subtitleTh;
  final String durationEn;
  final String durationTh;
  final int priceFrom;
  final String unitEn;
  final String unitTh;
  final String asset;
  final List<String> highlightsEn;
  final List<String> highlightsTh;
}

class IslandZoneInfo {
  const IslandZoneInfo({
    required this.id,
    required this.nameEn,
    required this.nameTh,
    required this.vibeEn,
    required this.vibeTh,
  });

  final String id;
  final String nameEn;
  final String nameTh;
  final String vibeEn;
  final String vibeTh;
}

class IslandDestination {
  const IslandDestination({
    required this.routeId,
    required this.nameEn,
    required this.nameTh,
    required this.provinceEn,
    required this.provinceTh,
    required this.airportEn,
    required this.airportTh,
    required this.pierEn,
    required this.pierTh,
    required this.bestSeasonEn,
    required this.bestSeasonTh,
    required this.summaryEn,
    required this.summaryTh,
    required this.heroAsset,
    required this.cardAsset,
    required this.status,
    this.zones = const [],
  });

  final String routeId;
  final String nameEn;
  final String nameTh;
  final String provinceEn;
  final String provinceTh;
  final String airportEn;
  final String airportTh;
  final String pierEn;
  final String pierTh;
  final String bestSeasonEn;
  final String bestSeasonTh;
  final String summaryEn;
  final String summaryTh;

  /// Null when we have no honest photo of the island — the UI draws a neutral SeaColors block instead.
  final String? heroAsset;
  final String? cardAsset;

  /// Same values as the API `IslandRoute.status`: `live` | `soon` | `info`.
  final String status;
  final List<IslandZoneInfo> zones;

  /// Bookable now.
  bool get live => status == 'live';

  /// On the launch plan: guests can join the waitlist (`IslandRoute.takesWaitlist`).
  bool get takesWaitlist => status == 'soon';

  /// Travel information only — no booking, no waitlist (`IslandRoute.isInfoOnly`).
  bool get isInfoOnly => status == 'info';
}

const seatooIslandsRoadmap = <IslandDestination>[
  IslandDestination(
    routeId: 'lipe',
    nameEn: 'Koh Lipe',
    nameTh: 'เกาะหลีเป๊ะ',
    provinceEn: 'Satun · Andaman',
    provinceTh: 'สตูล · อันดามัน',
    airportEn: 'Hat Yai (HDY)',
    airportTh: 'หาดใหญ่ (HDY)',
    pierEn: 'Pak Bara Pier',
    pierTh: 'ท่าเรือปากบารา',
    bestSeasonEn: 'Best Nov–Apr',
    bestSeasonTh: 'สวย พ.ย.–เม.ย.',
    summaryEn: 'Crystal-clear Andaman water & coral reefs. VIP airport van, speedboat & cashless longtail in one pass.',
    summaryTh: 'ทะเลใสและแนวปะการังปลายสุดอันดามัน รถตู้ VIP สปีดโบ๊ท และเรือหางยาวไร้เงินสดครบในใบเดียว',
    heroAsset: 'assets/images/hero-lipe.jpg',
    cardAsset: 'assets/images/dest-koh-lipe.jpg',
    status: 'live',
    zones: [
      IslandZoneInfo(
        id: 'pattaya',
        nameEn: 'Pattaya Beach',
        nameTh: 'หาดพัทยา',
        vibeEn: 'Lively · Walking Street · Main pontoon',
        vibeTh: 'คึกคัก · ใกล้ถนนคนเดิน · จุดโป๊ะสปีดโบ๊ทหลัก',
      ),
      IslandZoneInfo(
        id: 'sunrise',
        nameEn: 'Sunrise Beach',
        nameTh: 'หาดซันไรส์',
        vibeEn: 'Turquoise water · House-reef snorkeling',
        vibeTh: 'น้ำใสสีเทอร์ควอยซ์ · ดำน้ำตื้นหน้าหาด',
      ),
      IslandZoneInfo(
        id: 'sunset',
        nameEn: 'Sunset Beach',
        nameTh: 'หาดซันเซ็ต',
        vibeEn: 'Quiet cove · Best sunset views',
        vibeTh: 'เงียบสงบ · อ่าวธรรมชาติ · จุดชมพระอาทิตย์ตก',
      ),
      IslandZoneInfo(
        id: 'walking-street',
        nameEn: 'Walking Street',
        nameTh: 'ถนนคนเดิน',
        vibeEn: 'Island center · PADI dive shops & dining',
        vibeTh: 'ใจกลางเกาะ · ศูนย์ดำน้ำ PADI · ร้านอาหาร',
      ),
    ],
  ),
  IslandDestination(
    routeId: 'chang',
    nameEn: 'Koh Chang',
    nameTh: 'เกาะช้าง',
    provinceEn: 'Trat · East Coast',
    provinceTh: 'ตราด · ฝั่งตะวันออก',
    airportEn: 'Trat (TDX)',
    airportTh: 'ตราด (TDX)',
    pierEn: 'Ao Thammachat / Centerpoint ferry pier (Trat)',
    pierTh: 'ท่าเรืออ่าวธรรมชาติ / เซ็นเตอร์พอยท์ (ตราด)',
    bestSeasonEn: 'Best Nov–May',
    bestSeasonTh: 'สวย พ.ย.–พ.ค.',
    summaryEn: 'Flagship east-coast island from White Sand and Klong Prao to Kai Bae, waterfalls and Koh Rang reefs.',
    summaryTh: 'เกาะใหญ่ฝั่งตะวันออก ครบทั้งหาดทรายขาว คลองพร้าว ไก่แบ้ ดำน้ำหมู่เกาะรังและน้ำตก',
    heroAsset: null, // no Koh Chang photo bundled — never show another island's photo
    cardAsset: null,
    status: 'info',
    zones: [
      IslandZoneInfo(
        id: 'white-sand',
        nameEn: 'White Sand Beach',
        nameTh: 'หาดทรายขาว',
        vibeEn: 'Flagship beach near ferry · Dining & beach clubs',
        vibeTh: 'หาดยอดนิยมใกล้ท่าเรือ · คาเฟ่ บีชคลับครบ',
      ),
      IslandZoneInfo(
        id: 'klong-prao',
        nameEn: 'Klong Prao Beach',
        nameTh: 'หาดคลองพร้าว',
        vibeEn: 'Wide tranquil sands · Beachfront resorts',
        vibeTh: 'หาดยาวกว้างเงียบสงบ · รีสอร์ตติดหาด',
      ),
      IslandZoneInfo(
        id: 'kai-bae',
        nameEn: 'Kai Bae Beach',
        nameTh: 'หาดไก่แบ้',
        vibeEn: 'Laid-back vibe · Koh Man Nai kayak & pier',
        vibeTh: 'บรรยากาศชิล · พายคายัคเกาะมันใน · ใกล้ท่าเรือ',
      ),
      IslandZoneInfo(
        id: 'lonely-beach',
        nameEn: 'Lonely Beach',
        nameTh: 'หาดท่าน้ำ (โลนลี่บีช)',
        vibeEn: 'Bohemian cove · Sunset bars',
        vibeTh: 'สายชิล · อ่าวธรรมชาติ · บาร์ริมหาด',
      ),
    ],
  ),
  IslandDestination(
    routeId: 'tao',
    nameEn: 'Koh Tao',
    nameTh: 'เกาะเต่า',
    provinceEn: 'Surat Thani · Gulf',
    provinceTh: 'สุราษฎร์ฯ · อ่าวไทย',
    airportEn: 'Chumphon / Samui (CJM / USM)',
    airportTh: 'ชุมพร / สมุย (CJM / USM)',
    pierEn: 'Chumphon or Samui Pier',
    pierTh: 'ท่าเรือชุมพร / สมุย',
    bestSeasonEn: 'Best Mar–Sep',
    bestSeasonTh: 'สวย มี.ค.–ก.ย.',
    summaryEn: "Thailand's iconic diving & clear-bay island. Join the waitlist to get first access when routes open.",
    summaryTh: 'ศูนย์กลางดำน้ำและอ่าวเล็กน้ำใสแห่งอ่าวไทย ลงชื่อรับแจ้งเตือนก่อนใครเมื่อเปิดเส้นทาง',
    heroAsset: 'assets/images/dest-koh-tao.jpg',
    cardAsset: 'assets/images/dest-koh-tao.jpg',
    status: 'soon',
  ),
  IslandDestination(
    routeId: 'kood',
    nameEn: 'Koh Kood',
    nameTh: 'เกาะกูด',
    provinceEn: 'Trat · East',
    provinceTh: 'ตราด · ตะวันออก',
    airportEn: 'Trat (TDX)',
    airportTh: 'ตราด (TDX)',
    pierEn: 'Laem Sok Pier',
    pierTh: 'ท่าเรือแหลมศอก',
    bestSeasonEn: 'Best Nov–May',
    bestSeasonTh: 'สวย พ.ย.–พ.ค.',
    summaryEn: 'Quiet beaches, jungle waterfalls & boutique resorts. Register below to be notified on launch.',
    summaryTh: 'เกาะเงียบสงบ น้ำตก หาดยาว และรีสอร์ตบูติก ลงชื่อด้านล่างเพื่อรับแจ้งเตือนวันเปิดจอง',
    heroAsset: 'assets/images/dest-koh-kood.jpg',
    cardAsset: 'assets/images/dest-koh-kood.jpg',
    status: 'soon',
  ),
  IslandDestination(
    routeId: 'phiphi',
    nameEn: 'Koh Phi Phi',
    nameTh: 'เกาะพีพี',
    provinceEn: 'Krabi · Andaman',
    provinceTh: 'กระบี่ · อันดามัน',
    airportEn: 'Phuket / Krabi (HKT / KBV)',
    airportTh: 'ภูเก็ต / กระบี่ (HKT / KBV)',
    pierEn: 'Rassada or Klong Jilad Pier',
    pierTh: 'ท่าเรือรัษฎา / คลองจิหลาด',
    bestSeasonEn: 'Best Nov–Apr',
    bestSeasonTh: 'สวย พ.ย.–เม.ย.',
    summaryEn: 'Dramatic limestone cliffs & emerald lagoons. Join the waitlist for seamless airport-to-beach launches.',
    summaryTh: 'ผาหินปูนและลากูนสีมรกตระดับโลก ลงชื่อรอรับสิทธิ์จองล่วงหน้าก่อนเปิดเส้นทาง',
    heroAsset: 'assets/images/dest-phi-phi.jpg',
    cardAsset: 'assets/images/dest-phi-phi.jpg',
    status: 'soon',
  ),
  IslandDestination(
    routeId: 'phangan',
    nameEn: 'Koh Phangan',
    nameTh: 'เกาะพะงัน',
    provinceEn: 'Surat Thani · Gulf',
    provinceTh: 'สุราษฎร์ฯ · อ่าวไทย',
    airportEn: 'Samui / Surat Thani (USM / URT)',
    airportTh: 'สมุย / สุราษฎร์ฯ (USM / URT)',
    pierEn: 'Samui or Don Sak Pier',
    pierTh: 'เรือจากสมุย / ท่าเรือดอนสัก',
    bestSeasonEn: 'Best Mar–Sep',
    bestSeasonTh: 'สวย มี.ค.–ก.ย.',
    summaryEn: 'Quiet northern bays, wellness retreats & long stays in the Gulf of Thailand.',
    summaryTh: 'หาดเงียบฝั่งเหนือ สายพักผ่อน โยคะ และทำงานริมทะเลในอ่าวไทย',
    heroAsset: null, // no Koh Phangan photo bundled — never show another island's photo
    cardAsset: null,
    status: 'soon',
  ),
];

const seatooResortBundles = <ResortBundle>[
  ResortBundle(
    slug: 'idyllic-concept',
    routeId: 'lipe',
    beachKey: 'sunrise',
    name: 'Idyllic Concept Resort',
    beachEn: 'Sunrise Beach',
    beachTh: 'หาดซันไรส์',
    summaryEn: 'Modern beachfront villas with a sea-facing infinity pool',
    summaryTh: 'พูลวิลล่าโมเดิร์นติดหาด สระอินฟินิตี้หันหน้าทะเล',
    dropPointEn: 'Longtail lands right at the beach bar, 20 m to lobby',
    dropPointTh: 'เรือหางยาวจอดหน้าบีชบาร์ เดิน 20 เมตรถึงล็อบบี้',
    asset: 'assets/images/stay-idyllic.jpg',
    pricePerNight: 4500,
    rating: 4.9,
    reviews: 1320,
    amenitiesEn: ['Infinity pool', 'Beachfront', 'Breakfast', 'Resort boat'],
    amenitiesTh: ['สระอินฟินิตี้', 'ติดหาด', 'อาหารเช้า', 'เรือรีสอร์ต'],
  ),
  ResortBundle(
    slug: 'akira-lipe',
    routeId: 'lipe',
    beachKey: 'pattaya',
    name: 'Akira Lipe Resort',
    beachEn: 'Pattaya Beach',
    beachTh: 'หาดพัทยา',
    summaryEn: 'Boutique resort by Walking Street with a long seaside pool',
    summaryTh: 'บูทีครีสอร์ตใกล้ถนนคนเดิน สระยาวติดทะเล',
    dropPointEn: 'Direct beachfront landing on Pattaya Beach',
    dropPointTh: 'ท่าจอดเรือหน้ารีสอร์ต หาดพัทยา',
    asset: 'assets/images/stay-akira.jpg',
    pricePerNight: 4800,
    rating: 4.8,
    reviews: 1104,
    amenitiesEn: ['Seaside pool', 'Spa', 'Near Walking Street'],
    amenitiesTh: ['สระริมทะเล', 'สปา', 'ใกล้ถนนคนเดิน'],
  ),
  ResortBundle(
    slug: 'mali-resort',
    routeId: 'lipe',
    beachKey: 'pattaya',
    name: 'Mali Resort',
    beachEn: 'Pattaya Beach',
    beachTh: 'หาดพัทยา',
    summaryEn: 'Bali-style villas opening straight onto soft white sand',
    summaryTh: 'วิลล่าสไตล์บาหลี เดินลงหาดทรายขาวได้ทันที',
    dropPointEn: 'Direct landing at Mali beachfront',
    dropPointTh: 'เทียบส่งหน้าหาดมาลีโดยตรง',
    asset: 'assets/images/stay-mali.jpg',
    pricePerNight: 4500,
    rating: 4.9,
    reviews: 1452,
    amenitiesEn: ['Beachfront', 'Restaurant', 'Breakfast'],
    amenitiesTh: ['ติดหาด', 'ร้านอาหาร', 'อาหารเช้า'],
  ),
  ResortBundle(
    slug: 'castaway',
    routeId: 'lipe',
    beachKey: 'sunrise',
    name: 'Castaway Resort',
    beachEn: 'Sunrise Beach',
    beachTh: 'หาดซันไรส์',
    summaryEn: 'Wooden seafront bungalows with a relaxed island-diver vibe',
    summaryTh: 'บังกะโลไม้ริมทะเล บรรยากาศสบายสไตล์สายดำน้ำ',
    dropPointEn: 'Drop-off at Breezy Bar beachfront',
    dropPointTh: 'ส่งหน้าหาดโซน Breezy Bar',
    asset: 'assets/images/stay-castaway.jpg',
    pricePerNight: 4200,
    rating: 4.8,
    reviews: 986,
    amenitiesEn: ['Beachfront', 'On-site dive shop', 'Beach bar'],
    amenitiesTh: ['ติดหาด', 'ร้านดำน้ำในรีสอร์ต', 'บาร์ริมหาด'],
  ),
];

const seatooExperiences = <ExperiencePackage>[
  ExperiencePackage(
    id: 'inner-snorkel',
    routeId: 'lipe',
    titleEn: '4-Island Snorkel Trip',
    titleTh: 'ทริปดำน้ำ 4 เกาะโซนใน',
    subtitleEn: 'Jabang soft corals, Koh Hin Ngam, Koh Yang & Koh Rawi',
    subtitleTh: 'ร่องน้ำจาบัง เกาะหินงาม เกาะยาง และเกาะราวี',
    durationEn: 'Full day · 09:30–16:00',
    durationTh: 'เต็มวัน · 09:30–16:00',
    priceFrom: 950,
    unitEn: '/ person',
    unitTh: '/ ท่าน',
    asset: 'assets/images/exp-snorkel.jpg',
    highlightsEn: ['Longtail + local captain', 'Mask, snorkel & life vest', 'Lunch box, fruit & drinking water'],
    highlightsTh: ['เรือหางยาวพร้อมกัปตันท้องถิ่น', 'หน้ากาก ท่อหายใจ และชูชีพ', 'ข้าวกล่อง ผลไม้ และน้ำดื่ม'],
  ),
  ExperiencePackage(
    id: 'sunset-longtail',
    routeId: 'lipe',
    titleEn: 'Private Sunset Longtail',
    titleTh: 'เหมาเรือหางยาวชมพระอาทิตย์ตก',
    subtitleEn: 'Golden hour cruise around Koh Adang & Sunset Beach',
    subtitleTh: 'ล่องเรือส่วนตัวรอบเกาะอาดังและหาดซันเซ็ตยามเย็น',
    durationEn: '3 hours · 15:30–18:30',
    durationTh: '3 ชั่วโมง · 15:30–18:30',
    priceFrom: 2400,
    unitEn: '/ boat (up to 4)',
    unitTh: '/ ลำ (สูงสุด 4 ท่าน)',
    asset: 'assets/images/exp-longtail.jpg',
    highlightsEn: ['Private boat for your group', 'Quiet cove swim stop', 'Chilled coconuts & sunset view'],
    highlightsTh: ['เรือส่วนตัวเฉพาะกลุ่มของคุณ', 'แวะว่ายน้ำอ่าวเงียบสงบ', 'มะพร้าวแช่เย็นชมพระอาทิตย์ตก'],
  ),
  ExperiencePackage(
    id: 'adang-freedive',
    routeId: 'lipe',
    titleEn: 'Koh Adang & Reef Dive',
    titleTh: 'ดำน้ำเกาะอาดัง & แนวปะการัง',
    subtitleEn: 'Guided reef discovery for beginners and certified divers',
    subtitleTh: 'ไกด์มืออาชีพนำดำน้ำทั้งมือใหม่และสายดำน้ำลึก',
    durationEn: 'Half day · 09:00–13:00',
    durationTh: 'ครึ่งวัน · 09:00–13:00',
    priceFrom: 1800,
    unitEn: '/ person',
    unitTh: '/ ท่าน',
    asset: 'assets/images/exp-freedive.jpg',
    highlightsEn: ['Small group (max 4 per guide)', 'Underwater photos included', 'Pickup directly from your beach'],
    highlightsTh: ['กลุ่มเล็ก สูงสุด 4 ท่านต่อไกด์', 'รวมภาพถ่ายใต้น้ำ', 'รับส่งตรงจากหน้าหาดที่พัก'],
  ),
];

class GuestReview {
  const GuestReview({
    required this.name,
    required this.origin,
    required this.stay,
    required this.quoteEn,
    required this.quoteTh,
  });

  final String name;
  final String origin;
  final String stay;
  final String quoteEn;
  final String quoteTh;
}

const seatooGuestReviews = <GuestReview>[
  GuestReview(
    name: 'Hannah & Tom',
    origin: 'London, UK',
    stay: 'Idyllic Concept · Sunrise Beach',
    quoteEn: 'Our AirAsia flight landed 25 min late — SEATOO WhatsApped our driver plate before we even grabbed bags. Zero stress straight to the sand.',
    quoteTh: 'ไฟลท์ลงช้ากว่ากำหนด 25 นาที แต่ทีม SEATOO ส่งทะเบียนรถตู้มาให้ก่อนรับกระเป๋าเสร็จอีก เดินทางถึงหน้าหาดแบบไร้กังวลเลย',
  ),
  GuestReview(
    name: 'Marcus L.',
    origin: 'Singapore',
    stay: 'Akira Lipe · Pattaya Beach',
    quoteEn: 'No hunting for cash at the pontoon, no guessing which boat. Mind at Pak Bara Counter B checked us in under 2 minutes.',
    quoteTh:
        'ไม่ต้องวุ่นวายหาเงินสดจ่ายค่าเรือหางยาวที่โป๊ะ พี่มายด์ที่ Counter B ปากบาราเช็กอินพาขึ้นเรือเสร็จใน 2 นาที',
  ),
  GuestReview(
    name: 'คุณปริม & ครอบครัว',
    origin: 'Bangkok, TH',
    stay: 'Mali Resort · Pattaya Beach',
    quoteEn: 'Travelled with parents and kids — having one QR ticket for van, speedboat, and longtail right to the resort was worth every baht.',
    quoteTh:
        'พาคุณพ่อคุณแม่กับเด็กๆ ไปด้วย มี QR ใบเดียวจบทั้งรถตู้ สปีดโบ๊ท และหางยาวส่งถึงหน้ารีสอร์ต สะดวกมากคุ้มทุกบาท',
  ),
];
