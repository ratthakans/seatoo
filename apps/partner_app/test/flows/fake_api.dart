import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_partner/app_state.dart';
import 'package:seatoo_partner/main.dart';
import 'package:seatoo_partner/ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

typedef Handler = Object? Function(http.Request req, Map<String, dynamic> body);

/// In-memory stand-in for /api/v1, injected into [SeatooApi] through a `MockClient`.
/// Routes are `'METHOD /path'` (path after /api/v1). Set [online] to false to simulate no signal.
class FakeServer {
  FakeServer(this.routes);

  final Map<String, Handler> routes;
  final List<http.Request> requests = [];
  bool online = true;

  late final SeatooApi api = SeatooApi(baseUrl: 'http://fake', httpClient: MockClient(_handle));

  Iterable<http.Request> calls(String method, String path) =>
      requests.where((r) => r.method == method && r.url.path == '/api/v1$path');

  Future<http.Response> _handle(http.Request req) async {
    if (!online) throw http.ClientException('no signal');
    requests.add(req);
    final path = req.url.path.replaceFirst('/api/v1', '');
    final handler = routes['${req.method} $path'];
    if (handler == null) return _json({'error': 'not_found'}, 404);
    final body = req.body.isEmpty ? <String, dynamic>{} : Map<String, dynamic>.from(jsonDecode(req.body) as Map);
    final out = handler(req, body);
    return out is http.Response ? out : _json(out, 200);
  }

  static http.Response _json(Object? body, int status) =>
      http.Response(jsonEncode(body), status, headers: {'content-type': 'application/json; charset=utf-8'});

  static http.Response error(String code, int status) => _json({'error': code}, status);
}

Map<String, dynamic> userJson(String role, {String name = 'Test User'}) => {
  'id': 'u-$role',
  'phone': '0812345678',
  'name': name,
  'role': role,
  if (role == 'resort') 'resortSlug': 'idyllic-concept',
};

Map<String, dynamic> bookingJson(
  String code, {
  required String date,
  String boat = '13:30',
  String status = 'confirmed',
  String name = 'Guest',
  int pax = 1,
  Map<String, dynamic> checkIn = const {},
}) => {
  'code': code,
  'status': status,
  'contact': {'name': name, 'phone': '0899999999'},
  'passengers': [
    for (var i = 0; i < pax; i++) {'fullName': '$name ${i + 1}', 'idNumber': '••••1234', 'nationality': 'INTL'},
  ],
  'date': date,
  'flight': {'code': 'FD3102', 'scheduledArrival': '08:05'},
  'boat': boat,
  'cutoff': '09:15',
  'returnDate': addDaysIso(date, 3),
  'quote': {'pax': pax, 'total': 3400 * pax},
  'checkIn': checkIn,
};

Map<String, dynamic> opsRow(Map<String, dynamic> booking, {String? boat, String? date, Map<String, dynamic>? g}) => {
  'booking': booking,
  'trip': {'boat': boat ?? booking['boat'], 'date': date ?? booking['date'], 'guarantee': ?g},
};

/// Clean device: no saved session (or [token], optionally with the [user] saved next to it — R-4),
/// empty offline queue (or [prefs]), plus any other [secure] values (e.g. the Host list cache).
void resetDevice({
  String? token,
  Map<String, dynamic>? user,
  Map<String, Object> prefs = const {},
  Map<String, String> secure = const {},
}) {
  SharedPreferences.setMockInitialValues(prefs);
  FlutterSecureStorage.setMockInitialValues({
    'seatoo_token': ?token,
    if (user != null) 'seatoo_user': jsonEncode(user),
    ...secure,
  });
}

/// Boots the real app against [server] and waits for the first screen.
Future<AppState> launchApp(WidgetTester tester, FakeServer server) async {
  final state = AppState(api: server.api)..restore();
  await tester.pumpWidget(SeatooPartnerApp(state: state));
  await tester.pumpAndSettle();
  return state;
}

/// Unmounts the app and stops the offline-queue timer so no timers outlive the test.
Future<void> closeApp(WidgetTester tester, AppState state) async {
  await tester.pumpWidget(const SizedBox());
  state.dispose();
}
