/// Curated Thai island destinations (route info only).
/// No ratings or review quotes here — stars come only from verified reviews via the API (GL-1).
/// No resort names, prices or experiences here (R-10): stays & sea trips come only from the API catalog,
/// so guests never see an unsigned partner or a made-up price.
/// Matches `packages/domain/src/routes.ts`.
/// Only `live` routes show pricing & booking; `soon` routes show route info, live sea forecast & waitlist;
/// `info` routes (Koh Chang) are travel information only — no booking and no waitlist.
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
    summaryEn: 'Crystal-clear Andaman water & coral reefs. Airport van, speedboat & longtail in one booking.',
    summaryTh: 'ทะเลใสและแนวปะการังปลายสุดอันดามัน รถตู้สนามบิน สปีดโบ๊ท และเรือหางยาวในการจองเดียว',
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
        vibeEn: 'Island center · Dive shops & dining',
        vibeTh: 'ใจกลางเกาะ · ร้านดำน้ำ · ร้านอาหาร',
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
    heroAsset: null, // no Koh Kood photo bundled — never show another island's photo
    cardAsset: null,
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
