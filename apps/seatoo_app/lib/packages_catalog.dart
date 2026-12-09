import 'package:seatoo_api/seatoo_api.dart';

/// W6: what the app adds to `GET /api/v1/routes` — photos and list helpers only.
///
/// Island name, province, sea (`region`), status (`live` | `soon` | `info`), pier, summary and zones all come
/// from [IslandRoute], and so do airport names, high-season months and the live offer (W6-API).
/// Nothing here decides whether an island can be booked.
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

/// "Name (CODE)" joined with " / " — names from the API (`IslandRoute.airportInfo`), never a local list.
String airportNames(IslandRoute route, {required bool thai}) =>
    route.airportInfo.map((a) => '${a.name.of(thai ? 'th' : 'en')} (${a.code})').join(' / ');

/// Sea name for `IslandRoute.region` (same words as the website island page).
String regionName(String region, {required bool thai}) => switch (region) {
  'gulf' => thai ? 'อ่าวไทย' : 'Gulf of Thailand',
  'east' => thai ? 'ตะวันออก' : 'Eastern Gulf',
  _ => thai ? 'อันดามัน' : 'Andaman',
};

const _monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const _monthsTh = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

/// "Nov–Apr" / "พ.ย.–เม.ย." from the API's `highSeasonMonths` (1–12), one range that may wrap over the
/// new year — the same logic as the website's `bestSeason()`. All 12 months → "All year"; none → "".
String bestSeason(List<int> months, {required bool thai}) {
  if (months.isEmpty) return '';
  if (months.length >= 12) return thai ? 'ทั้งปี' : 'All year';
  bool isHigh(int m) => months.contains(((m + 11) % 12) + 1);
  final start = months.firstWhere((m) => !isHigh(m - 1), orElse: () => months.first);
  var end = start;
  while (isHigh(end + 1) && (end % 12) + 1 != start) {
    end = (end % 12) + 1;
  }
  String name(int m) => (thai ? _monthsTh : _monthsEn)[((m - 1) % 12 + 12) % 12];
  return start == end ? name(start) : '${name(start)}–${name(end)}';
}

/// What a `live` island sells (price, park, van/boat times, overnight cap) — straight from the API.
/// Null for `soon` / `info` islands, and for a live island the API sends no offer for (Book, no price, no times).
LiveOffer? liveOfferOf(IslandRoute route) => route.isLive ? route.offer : null;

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
