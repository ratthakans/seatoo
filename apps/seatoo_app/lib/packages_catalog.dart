import 'package:seatoo_api/seatoo_api.dart';

/// W6: what the app adds to `GET /api/v1/routes` — only things the API (or the Dart client) does not send.
///
/// Island name, province, sea (`region`), status (`live` | `soon` | `info`), pier, summary and zones all come
/// from [IslandRoute]. Nothing here decides whether an island can be booked.
/// No ratings, resort names, prices or experiences here (GL-1, R-10): those come only from the API catalog.

/// Bundled photos. Only a real photo of that island — no entry = no photo yet → sea-gradient card.
/// Never borrow another island's photo (a guest would see the wrong place).
const islandPhotos = <String, ({String hero, String card})>{
  'lipe': (hero: 'assets/images/hero-lipe.jpg', card: 'assets/images/dest-koh-lipe.jpg'),
  'tao': (hero: 'assets/images/dest-koh-tao.jpg', card: 'assets/images/dest-koh-tao.jpg'),
  'phiphi': (hero: 'assets/images/dest-phi-phi.jpg', card: 'assets/images/dest-phi-phi.jpg'),
};

String? islandHeroAsset(String routeId) => islandPhotos[routeId]?.hero;
String? islandCardAsset(String routeId) => islandPhotos[routeId]?.card;

/// Airport names by IATA code. The API sends `{code, name}` but `IslandRoute.airports` keeps only the code.
const _airportNames = <String, LText>{
  'HDY': LText('หาดใหญ่', 'Hat Yai'),
  'TDX': LText('ตราด', 'Trat'),
  'USM': LText('สมุย', 'Samui'),
  'URT': LText('สุราษฎร์ธานี', 'Surat Thani'),
  'CJM': LText('ชุมพร', 'Chumphon'),
  'HKT': LText('ภูเก็ต', 'Phuket'),
  'KBV': LText('กระบี่', 'Krabi'),
};

/// "Hat Yai (HDY)" · "Samui (USM) / Surat Thani (URT)". Unknown code → the code alone.
String airportNames(IslandRoute route, {required bool thai}) => route.airports
    .map((c) => _airportNames[c] == null ? c : '${_airportNames[c]!.of(thai ? 'th' : 'en')} ($c)')
    .join(' / ');

/// Sea name for `IslandRoute.region` (same words as the website island page).
String regionName(String region, {required bool thai}) => switch (region) {
  'gulf' => thai ? 'อ่าวไทย' : 'Gulf of Thailand',
  'east' => thai ? 'ตะวันออก' : 'Eastern Gulf',
  _ => thai ? 'อันดามัน' : 'Andaman',
};

/// High-season months by sea, as the website shows them (`bestSeason()` from `@seatoo/domain/sea`).
/// The API does not send it yet — PM ticket: add `bestSeason` to `GET /routes`.
String bestSeason(String region, {required bool thai}) => switch (region) {
  'gulf' => thai ? 'ก.พ.–ก.ย.' : 'Feb–Sep',
  _ => thai ? 'พ.ย.–เม.ย.' : 'Nov–Apr',
};

/// Travel facts for a `live` island with a signed product (the website's `LIVE_OFFERS`). Price is NOT here:
/// it comes from the catalog item the API marks `bookable`.
class LiveLegs {
  const LiveLegs({required this.vanMin, required this.boatMin, required this.parkName});
  final int vanMin;
  final int boatMin;

  /// National park whose fee guests pay on site.
  final LText parkName;
}

const liveLegs = <String, LiveLegs>{
  'lipe': LiveLegs(vanMin: 105, boatMin: 75, parkName: LText('อุทยานแห่งชาติตะรุเตา', 'Tarutao National Park')),
};

/// Legs for a route the API says is `live`; null for `soon` / `info` (no times, no operators).
LiveLegs? liveLegsOf(IslandRoute route) => route.isLive ? liveLegs[route.id] : null;

/// "~1 h 45 min" / "~1 ชม. 45 นาที".
String durationText(int min, {required bool thai}) {
  final h = min ~/ 60;
  final m = min % 60;
  final hs = h > 0 ? (thai ? '$h ชม.' : '$h h') : '';
  final ms = m > 0 ? (thai ? '$m นาที' : '$m min') : '';
  return '~$hs${hs.isNotEmpty && ms.isNotEmpty ? ' ' : ''}$ms';
}

/// Order for lists: live → soon → info (inside a group, the API order).
List<IslandRoute> orderedRoutes(Iterable<IslandRoute> routes) => [
  ...routes.where((r) => r.isLive),
  ...routes.where((r) => r.takesWaitlist),
  ...routes.where((r) => r.isInfoOnly),
];

/// How many on-request trips an island shows before "See all trips" (website `TRIPS_SHOWN`).
const tripsShown = 3;

/// Bookable items first, then at most [shown] on-request trips; the rest go behind "See all trips".
({List<CatalogItem> bookable, List<CatalogItem> first, List<CatalogItem> more}) splitTrips(
  List<CatalogItem> items, {
  int shown = tripsShown,
}) {
  final bookable = items.where((i) => i.bookable).toList();
  final onRequest = items.where((i) => !i.bookable).toList();
  return (bookable: bookable, first: onRequest.take(shown).toList(), more: onRequest.skip(shown).toList());
}

/// The transfer guests can book on the booking screen (the API marks it `bookable`), or null.
CatalogItem? bookableTransfer(List<CatalogItem> items, String routeId) =>
    items.where((i) => i.routeId == routeId && i.kind == 'transfer' && i.bookable).firstOrNull;
