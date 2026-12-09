import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart' show CheckInPoint, OpsBookingsPage;
import 'package:seatoo_partner/host_cache.dart';
import 'package:seatoo_partner/screens/login_screen.dart';
import 'package:seatoo_partner/ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fake_api.dart';

/// Host list for [date] as `GET /ops/bookings` returns it.
Map<String, dynamic> _day(String date, {String name = 'Alice'}) => {
  'rows': [opsRow(bookingJson('ST-A1', date: date, name: name))],
  'summary': {'bookings': 1, 'pax': 1, 'lateRefunds': 0},
};

/// What the phone has saved from an earlier online session today at 07:45.
Future<Map<String, String>> _savedToday() async {
  FlutterSecureStorage.setMockInitialValues({});
  final cache = HostCache(const FlutterSecureStorage());
  final savedAt = DateTime(2026, 12, 9, 7, 45);
  await cache.save(bangkokToday(), OpsBookingsPage.fromJson(_day(bangkokToday())), at: savedAt);
  return {'host_days_cache': (await const FlutterSecureStorage().read(key: 'host_days_cache'))!};
}

void main() {
  testWidgets('launch offline: opens Home from the saved user + shows the saved list (R-4, R-14)', (tester) async {
    final cached = await _savedToday();
    resetDevice(
      token: 'tok-host',
      user: userJson('pier', name: 'Host Ann'),
      secure: cached,
    );
    final checkIns = <String>[];
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('pier', name: 'Host Ann')},
      'GET /ops/bookings': (req, _) => _day(req.url.queryParameters['date']!),
      'POST /ops/bookings/ST-A1/check-in': (_, body) {
        checkIns.add(body['point'] as String);
        return {'booking': bookingJson('ST-A1', date: bangkokToday(), name: 'Alice'), 'alreadyCheckedIn': false};
      },
    })..online = false;

    final state = await launchApp(tester, server);

    // Not the login screen: Home from the saved user, with the list saved at 07:45.
    expect(find.byType(LoginScreen), findsNothing);
    expect(state.user?.name, 'Host Ann');
    expect(state.api.token, 'tok-host');
    expect(find.byKey(const Key('booking-ST-A1')), findsOneWidget);
    expect(find.byKey(const Key('cached-banner')), findsOneWidget);
    expect(find.text('ไม่มีสัญญาณ · ข้อมูลเมื่อ 07:45 น.'), findsOneWidget);

    // Pier check-in on the saved list: saved (green), not an error.
    await tester.tap(find.byKey(const Key('checkin-pier')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    expect(state.queue.isPending('ST-A1', CheckInPoint.pier), isTrue);
    expect(find.text('บันทึกแล้ว · รอส่ง'), findsOneWidget);
    await tester.pump(const Duration(seconds: 5));

    // Signal back: the queue sends it, the session stays.
    server.online = true;
    await tester.pump(const Duration(seconds: 21));
    await tester.pump();
    expect(checkIns, ['pier']);
    expect(state.user, isNotNull);

    await closeApp(tester, state);
  });

  testWidgets('launch offline without a saved user: waits for signal, never the login screen', (tester) async {
    resetDevice(token: 'tok-old'); // session saved by a version before R-4
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('pier', name: 'Host Ann')},
      'GET /ops/bookings': (req, _) => _day(req.url.queryParameters['date']!),
    })..online = false;
    final state = await launchApp(tester, server);

    expect(find.byType(LoginScreen), findsNothing);
    expect(find.byKey(const Key('waiting-for-signal')), findsOneWidget);
    expect(state.api.token, 'tok-old');

    server.online = true;
    await tester.tap(find.byKey(const Key('waiting-retry')));
    await tester.pumpAndSettle();
    expect(state.user?.name, 'Host Ann');
    expect(find.byKey(const Key('booking-ST-A1')), findsOneWidget);
    // The user is now saved for the next offline launch.
    expect(jsonDecode((await const FlutterSecureStorage().read(key: 'seatoo_user'))!)['role'], 'pier');

    await closeApp(tester, state);
  });

  testWidgets('saved session that the server rejects (401) goes to login and forgets the saved list', (tester) async {
    final cached = await _savedToday();
    resetDevice(token: 'tok-expired', user: userJson('pier'), secure: cached);
    final server = FakeServer({
      'GET /me': (_, _) => FakeServer.error('unauthorized', 401),
      'GET /ops/bookings': (_, _) => FakeServer.error('unauthorized', 401),
    });
    final state = await launchApp(tester, server);

    expect(find.byType(LoginScreen), findsOneWidget);
    expect(state.api.token, isNull);
    expect(await const FlutterSecureStorage().read(key: 'seatoo_user'), isNull);
    expect(await const FlutterSecureStorage().read(key: 'host_days_cache'), isNull);

    await closeApp(tester, state);
  });

  testWidgets('sign-out clears queued check-ins; another user never sends them', (tester) async {
    resetDevice(
      token: 'tok-host',
      user: userJson('pier'),
      prefs: {
        'pending_checkins': [
          jsonEncode({'code': 'ST-OLD', 'point': 'pier', 'at': '2026-12-09T01:00:00Z', 'user': 'someone-else'}),
          jsonEncode({'code': 'ST-A1', 'point': 'pier', 'at': '2026-12-09T01:00:00Z', 'user': 'u-pier'}),
        ],
      },
    );
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('pier')},
      'GET /ops/bookings': (req, _) => _day(req.url.queryParameters['date']!),
    })..online = false;
    final state = await launchApp(tester, server);

    // Only this Host's own item is kept.
    expect(state.queue.items.map((p) => p.bookingCode), ['ST-A1']);

    await tester.tap(find.byIcon(Icons.account_circle));
    await tester.pumpAndSettle();
    await tester.tap(find.text(seaLabel('action.sign_out', thai: true)));
    await tester.pumpAndSettle();

    expect(find.byType(LoginScreen), findsOneWidget);
    expect(state.queue.items, isEmpty);
    expect((await SharedPreferences.getInstance()).getStringList('pending_checkins'), isEmpty);

    await closeApp(tester, state);
  });
}
