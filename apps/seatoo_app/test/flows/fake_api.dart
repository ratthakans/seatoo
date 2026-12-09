import 'dart:convert';
import 'dart:ui' show Size;

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_app/app_state.dart';
import 'package:seatoo_app/main.dart';

/// A booking as `GET /api/v1/bookings/{code}` returns it (PublicBooking).
Map<String, Object?> bookingJson(String code, {String status = 'confirmed', String? cancelReason}) => {
  'code': code,
  'status': status,
  'cancelReason': ?cancelReason,
  'contact': {'name': 'Alex Guest', 'phone': '+66800000000'},
  'passengers': [
    {'fullName': 'Alex Guest', 'idNumber': '••••1234', 'nationality': 'INTL'},
  ],
  'date': '2026-12-12',
  'flight': {'code': 'FD3102', 'scheduledArrival': '08:05'},
  'boat': '11:30',
  'cutoff': '09:15',
  'returnDate': '2026-12-15',
  'quote': {'pax': 1, 'pricePerPerson': 3400, 'total': 3400, 'parkFeeDueOnSite': 200},
  'checkIn': <String, Object?>{},
  if (status == 'pending_payment') 'holdExpiresAt': '2026-12-03T10:30:00Z',
};

Map<String, Object?> eligibilityJson(String flight, {bool eligible = true, String? reason, String arrive = '08:05'}) =>
    {
      'flightCode': flight,
      'scheduledArrival': arrive,
      'eligible': eligible,
      if (eligible) 'boat': '11:30',
      if (eligible) 'cutoff': '09:15',
      'reason': ?reason,
      'latestCutoff': '12:15',
    };

/// Fake SEATOO API: answers by "METHOD /path" (path without `/api/v1`), records every request.
class FakeApi {
  FakeApi(this.routes);

  /// Value: a JSON body (200), or `(status, body)`, or a `Function(http.Request)` returning either.
  final Map<String, Object?> routes;
  final List<http.Request> requests = [];

  late final client = MockClient((req) async {
    requests.add(req);
    final key = '${req.method} ${req.url.path.replaceFirst('/api/v1', '')}';
    Object? r = routes[key];
    if (r is Function) r = r(req);
    if (r == 'NETWORK') throw http.ClientException('offline');
    if (r == null) return http.Response(jsonEncode({'error': 'not_found'}), 404);
    final (status, body) = r is (int, Object?) ? r : (200, r);
    return http.Response.bytes(utf8.encode(jsonEncode(body)), status, headers: {'content-type': 'application/json'});
  });

  http.Request? last(String method, String path) {
    for (final r in requests.reversed) {
      if (r.method == method && r.url.path == '/api/v1$path') return r;
    }
    return null;
  }
}

/// Starts the real app with [fake] behind `SeatooApi` (English, nobody signed in, empty storage).
/// `GET /routes` answers [routesJson] unless the test sets its own.
Future<AppState> pumpApp(WidgetTester tester, FakeApi fake, {bool thai = false}) async {
  fake.routes.putIfAbsent('GET /routes', () => {'routes': routesJson()});
  await initializeDateFormatting('en');
  await initializeDateFormatting('th');
  FlutterSecureStorage.setMockInitialValues({});
  tester.view.physicalSize = const Size(1080, 4800);
  tester.view.devicePixelRatio = 2;
  addTearDown(tester.view.reset);
  final state = AppState(
    api: SeatooApi(baseUrl: 'http://fake', httpClient: fake.client),
  );
  await state.restore();
  state.thai = thai;
  await tester.pumpWidget(SeatooApp(state: state));
  await tester.pumpAndSettle();
  return state;
}

/// `GET /api/v1/sea` (SeaReport, V-8).
Map<String, Object?> seaJson({String season = 'high', bool withDays = true}) => {
  'season': season,
  'days': withDays
      ? [
          {'date': '2026-12-12', 'waveHeightMaxM': 0.4, 'level': 'calm'},
          {'date': '2026-12-13', 'waveHeightMaxM': 1.2, 'level': 'moderate'},
        ]
      : [],
  'source': 'open-meteo',
  'updatedAt': '2026-12-04T00:00:00Z',
};

/// `GET /api/v1/island-guide` (V-4). Partners only when [withPartner].
Map<String, Object?> guideJson({bool withPartner = false}) => {
  'sections': [
    for (final (kind, en, th) in [
      ('islands', 'Islands & viewpoints', 'เกาะและจุดชมวิว'),
      ('diving', 'Diving & snorkelling', 'ดำน้ำ'),
      ('water', 'On the water', 'กิจกรรมทางน้ำ'),
      ('food', 'Food', 'อาหาร'),
    ])
      {
        'kind': kind,
        'title': {'en': en, 'th': th},
        'articles': [
          {
            'slug': '$kind-guide',
            'title': {'en': '$en guide', 'th': 'คู่มือ$th'},
            'image': '/journal/$kind.jpg',
          },
        ],
        'partners': [
          if (withPartner && kind == 'diving')
            {
              'id': 'p1',
              'kind': 'diving',
              'name': 'Lipe Divers',
              'summary': {'en': 'Fun dives', 'th': 'ดำน้ำสนุก'},
              'area': {'en': 'Walking Street', 'th': 'วอล์กกิ้งสตรีท'},
              'priceFrom': 1500,
              'whatsapp': '+66 81 234 5678',
            },
        ],
      },
  ],
};

/// A catalog item as `GET /api/v1/catalog` returns it (GL-1/GL-2): `bookable` is always sent;
/// `rating` / `reviews` only when the item has ≥ 5 verified reviews.
Map<String, Object?> catalogItemJson(
  String slug, {
  String kind = 'activity',
  String titleEn = 'Reef Snorkel Trip',
  String titleTh = 'ทริปดำน้ำตื้น',
  bool bookable = false,
  double? rating,
  int? reviews,
  int priceFrom = 950,
  bool? arrivalGuarantee,
}) => {
  'slug': slug,
  'routeId': 'lipe',
  'kind': kind,
  'category': kind,
  'confirmation': 'instant',
  'title': {'en': titleEn, 'th': titleTh},
  'subtitle': {'en': '$titleEn subtitle', 'th': '$titleTh รายละเอียด'},
  'summary': {'en': '$titleEn summary', 'th': '$titleTh สรุป'},
  'image': '/images/exp-snorkel.jpg',
  'priceFrom': priceFrom,
  'unit': 'person',
  'bookable': bookable,
  'arrivalGuarantee': ?arrivalGuarantee,
  'rating': ?rating,
  'reviews': ?reviews,
  'duration': {'en': 'Full day', 'th': 'เต็มวัน'},
  'options': [
    {
      'id': 'std',
      'name': {'en': 'Standard', 'th': 'มาตรฐาน'},
      'description': {'en': 'Join-in', 'th': 'แบบจอย'},
      'priceThb': priceFrom,
      'unit': 'person',
    },
  ],
};

/// The one item guests can pay for today (GL-2).
Map<String, Object?> coreTransferJson() => catalogItemJson(
  'hdy-lipe-roundtrip',
  kind: 'transfer',
  titleEn: 'Hat Yai → Koh Lipe round trip',
  titleTh: 'หาดใหญ่ → หลีเป๊ะ ไป–กลับ',
  bookable: true,
  priceFrom: 3400,
  arrivalGuarantee: true,
);

/// One island as `GET /api/v1/routes` sends it (IslandRoute).
Map<String, Object?> routeJson(
  String id, {
  required String en,
  required String th,
  required String status,
  String region = 'andaman',
  List<String> airports = const ['HDY'],
  List<(String, String, String)> zones = const [],
  List<int>? highSeasonMonths,
  Map<String, Object?>? offer,
}) => {
  'id': id,
  'island': {'en': en, 'th': th},
  'province': {'en': '$en province', 'th': 'จังหวัด$th'},
  'region': region,
  if (status != 'info') 'wave': status == 'live' ? 1 : 2,
  'status': status,
  'airports': [
    for (final a in airports)
      {
        'code': a,
        'name': _airportNames[a] ?? {'en': a, 'th': a},
      },
  ],
  'pier': {'en': '$en pier', 'th': 'ท่าเรือ$th'},
  'summary': {'en': '$en summary.', 'th': 'สรุป$th'},
  'zones': [
    for (final (zid, zen, zth) in zones)
      {
        'id': zid,
        'name': {'en': zen, 'th': zth},
        'vibe': {'en': '$zen vibe', 'th': '$zth บรรยากาศ'},
      },
  ],
  'seaCoords': {'latitude': 6.5, 'longitude': 99.3},
  'highSeasonMonths': highSeasonMonths ?? seaHighSeason[region] ?? const <int>[],
  'offer': status == 'live' ? offer : null,
};

/// Airport names as the API sends them (`airports[].name`).
const _airportNames = <String, Map<String, String>>{
  'HDY': {'en': 'Hat Yai', 'th': 'หาดใหญ่'},
  'TDX': {'en': 'Trat', 'th': 'ตราด'},
  'USM': {'en': 'Samui', 'th': 'สมุย'},
  'URT': {'en': 'Surat Thani', 'th': 'สุราษฎร์ธานี'},
  'CJM': {'en': 'Chumphon', 'th': 'ชุมพร'},
  'HKT': {'en': 'Phuket', 'th': 'ภูเก็ต'},
  'KBV': {'en': 'Krabi', 'th': 'กระบี่'},
};

/// High-season months by sea, as `@seatoo/domain` sends them in `highSeasonMonths`.
const seaHighSeason = <String, List<int>>{
  'andaman': [1, 2, 3, 4, 11, 12],
  'east': [1, 2, 3, 4, 11, 12],
  'gulf': [2, 3, 4, 5, 6, 7, 8, 9],
};

/// The Koh Lipe live offer as `GET /routes` sends it (`LiveOffer`). Override any field per test.
Map<String, Object?> lipeOfferJson({
  int priceThb = 3400,
  int vanMin = 105,
  int boatMin = 75,
  int overnightCapThb = 1500,
  Map<String, String> parkName = const {'en': 'Tarutao National Park', 'th': 'อุทยานแห่งชาติตะรุเตา'},
}) => {
  'priceThb': priceThb,
  'parkName': parkName,
  'parkFeeForeignThb': 200,
  'parkFeeThaiThb': 40,
  'cutoff': '12:15',
  'lastBoat': '13:30',
  'vanMin': vanMin,
  'boatMin': boatMin,
  'overnightCapThb': overnightCapThb,
};

/// The island list the app gets from the API: Koh Lipe live, Koh Chang info only, the rest soon.
/// Order is the API's (not live-first) so the app's own ordering is tested.
/// Live Koh Lipe carries [lipeOffer] (default: the real Koh Lipe numbers); soon / info routes send `offer: null`.
List<Map<String, Object?>> routesJson({String lipeStatus = 'live', Map<String, Object?>? lipeOffer}) => [
  routeJson(
    'lipe',
    en: 'Koh Lipe',
    th: 'เกาะหลีเป๊ะ',
    status: lipeStatus,
    offer: lipeOffer ?? lipeOfferJson(),
    zones: const [('pattaya', 'Pattaya Beach', 'หาดพัทยา'), ('sunrise', 'Sunrise Beach', 'หาดซันไรส์')],
  ),
  routeJson(
    'chang',
    en: 'Koh Chang',
    th: 'เกาะช้าง',
    status: 'info',
    region: 'east',
    airports: const ['TDX'],
    zones: const [('white-sand', 'White Sand Beach', 'หาดทรายขาว')],
  ),
  routeJson('tao', en: 'Koh Tao', th: 'เกาะเต่า', status: 'soon', region: 'gulf', airports: const ['CJM', 'USM']),
  routeJson('kood', en: 'Koh Kood', th: 'เกาะกูด', status: 'soon', region: 'east', airports: const ['TDX']),
  routeJson('phiphi', en: 'Koh Phi Phi', th: 'เกาะพีพี', status: 'soon', airports: const ['HKT', 'KBV']),
];
