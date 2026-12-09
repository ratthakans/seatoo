import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart' show CheckInPoint;
import 'package:seatoo_partner/ui.dart';

import 'fake_api.dart';

void main() {
  testWidgets('check-in with no signal is queued, then sent when the API is back', (tester) async {
    resetDevice(token: 'tok-host');
    final checkIns = <String>[];
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('pier')},
      'GET /ops/bookings': (req, _) => {
        'rows': [opsRow(bookingJson('ST-A1', date: req.url.queryParameters['date']!, name: 'Alice'))],
        'summary': {'bookings': 1, 'pax': 1, 'lateRefunds': 0},
      },
      'POST /ops/bookings/ST-A1/check-in': (req, body) {
        checkIns.add(body['point'] as String);
        return {
          'booking': bookingJson(
            'ST-A1',
            date: bangkokToday(),
            name: 'Alice',
            checkIn: {
              body['point'] as String: {'at': DateTime.now().toUtc().toIso8601String(), 'by': 'Host'},
            },
          ),
          'alreadyCheckedIn': false,
        };
      },
    });
    final state = await launchApp(tester, server);
    expect(find.byKey(const Key('booking-ST-A1')), findsOneWidget);

    // Signal drops at the pier.
    server.online = false;
    final pierButton = find.descendant(
      of: find.byKey(const Key('booking-ST-A1')),
      matching: find.byKey(const Key('checkin-pier')),
    );
    await tester.tap(pierButton);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));

    expect(checkIns, isEmpty);
    expect(state.queue.isPending('ST-A1', CheckInPoint.pier), isTrue);
    expect(find.text('รอส่ง 1'), findsOneWidget); // app bar badge
    expect(find.text('บันทึกแล้ว · รอส่ง'), findsOneWidget); // the button shows it as saved, not an error
    await tester.pump(const Duration(seconds: 5)); // let the snack bar go

    // Still offline: the 20 s retry keeps it queued.
    await tester.pump(const Duration(seconds: 21));
    expect(state.queue.items, hasLength(1));

    // Signal back: the next automatic retry sends it.
    server.online = true;
    await tester.pump(const Duration(seconds: 21));
    await tester.pump();

    expect(checkIns, ['pier']);
    expect(state.queue.items, isEmpty);
    expect(find.text('รอส่ง 1'), findsNothing);

    await closeApp(tester, state);
  });
}
