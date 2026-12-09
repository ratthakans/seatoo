import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_partner/ui.dart';

import 'fake_api.dart';

void main() {
  testWidgets('Host signs in with OTP and sees today grouped by boat', (tester) async {
    resetDevice();
    // Tall phone screen so both boats fit without scrolling.
    tester.view.physicalSize = const Size(1170, 3000);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    final today = bangkokToday();
    final server = FakeServer({
      'POST /auth/otp': (_, _) => {'mode': 'sandbox'},
      'POST /auth/verify': (_, body) => body['otp'] == '123456'
          ? {'token': 'tok-host', 'expiresAt': '2027-01-01T00:00:00Z', 'user': userJson('pier', name: 'Host Ann')}
          : FakeServer.error('invalid_otp', 400),
      'GET /ops/bookings': (req, _) {
        final date = req.url.queryParameters['date']!;
        return {
          'rows': [
            opsRow(bookingJson('ST-A1', date: date, boat: '13:30', name: 'Alice', pax: 2)),
            opsRow(bookingJson('ST-B1', date: date, boat: '09:30', name: 'Bob')),
            opsRow(bookingJson('ST-C1', date: date, boat: '13:30', name: 'Chai')),
            // Unpaid bookings are not on the Host's list.
            opsRow(bookingJson('ST-D1', date: date, boat: '09:30', name: 'Dana', status: 'pending_payment')),
          ],
          'summary': {'bookings': 4, 'pax': 5, 'lateRefunds': 0},
        };
      },
    });
    final state = await launchApp(tester, server);

    // Sign-in screen uses token words for the buttons.
    expect(find.text(actionLabel('send_code')), findsOneWidget);
    await tester.enterText(find.byKey(const Key('phone')), '0812345678');
    await tester.tap(find.byKey(const Key('submit')));
    await tester.pumpAndSettle();

    // Wrong code → token error text.
    await tester.enterText(find.byKey(const Key('otp')), '000000');
    await tester.tap(find.byKey(const Key('submit')));
    await tester.pumpAndSettle();
    expect(find.text(seaErrorText('invalid_otp', thai: true)), findsOneWidget);

    await tester.enterText(find.byKey(const Key('otp')), '123456');
    await tester.tap(find.byKey(const Key('submit')));
    await tester.pumpAndSettle();

    expect(state.user?.name, 'Host Ann');
    expect(server.calls('GET', '/ops/bookings').single.url.queryParameters['date'], today);
    expect(server.calls('GET', '/ops/bookings').single.headers['Authorization'], 'Bearer tok-host');

    // Boats in time order, each with its own travellers.
    final boat0930 = tester.getTopLeft(find.text('เรือ 09:30')).dy;
    final boat1330 = tester.getTopLeft(find.text('เรือ 13:30')).dy;
    expect(boat0930, lessThan(boat1330));
    final bob = tester.getTopLeft(find.byKey(const Key('booking-ST-B1'))).dy;
    final alice = tester.getTopLeft(find.byKey(const Key('booking-ST-A1'))).dy;
    final chai = tester.getTopLeft(find.byKey(const Key('booking-ST-C1'))).dy;
    expect(boat0930 < bob && bob < boat1330, isTrue);
    expect(boat1330 < alice && boat1330 < chai, isTrue);
    expect(find.byKey(const Key('booking-ST-D1')), findsNothing);
    expect(find.text('3 ท่าน'), findsOneWidget); // 13:30 boat pax
    expect(find.text('วันนี้ · 4 ท่าน'), findsOneWidget);

    // Check-in buttons use the token words for each point.
    expect(find.text(seaLabel('checkin.pier', thai: true)), findsNWidgets(3));
    // Pier Host sees only the pier and beach steps (Gate 4 is the driver's link), and no Vouchers tab.
    expect(find.text(seaLabel('checkin.airport', thai: true)), findsNothing);
    expect(find.byKey(const Key('checkin-airport')), findsNothing);
    expect(find.text('ตั๋ว QR'), findsNothing);

    await closeApp(tester, state);
  });
}
