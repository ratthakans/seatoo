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
Future<AppState> pumpApp(WidgetTester tester, FakeApi fake, {bool thai = false}) async {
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
