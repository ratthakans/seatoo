import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_partner/ui.dart';

import 'fake_api.dart';

void main() {
  testWidgets('Pier Host: pier then beach, and beach asks to confirm first', (tester) async {
    resetDevice(token: 'tok-host', user: userJson('pier'));
    final checkIns = <String>[];
    final marks = <String, dynamic>{};
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('pier')},
      'GET /ops/bookings': (req, _) => {
        'rows': [opsRow(bookingJson('ST-A1', date: req.url.queryParameters['date']!, name: 'Alice', checkIn: marks))],
        'summary': {'bookings': 1, 'pax': 1, 'lateRefunds': 0},
      },
      'POST /ops/bookings/ST-A1/check-in': (_, body) {
        final point = body['point'] as String;
        checkIns.add(point);
        marks[point] = {'at': DateTime.now().toUtc().toIso8601String(), 'by': 'Host'};
        return {
          'booking': bookingJson('ST-A1', date: bangkokToday(), name: 'Alice', checkIn: Map.of(marks)),
          'alreadyCheckedIn': false,
        };
      },
    });
    final state = await launchApp(tester, server);

    // Only pier + beach, in that order.
    expect(find.byKey(const Key('checkin-airport')), findsNothing);
    final pierX = tester.getTopLeft(find.byKey(const Key('checkin-pier'))).dx;
    final beachX = tester.getTopLeft(find.byKey(const Key('checkin-beach'))).dx;
    expect(pierX, lessThan(beachX));

    // Beach is locked until the pier step is done.
    await tester.tap(find.byKey(const Key('checkin-beach')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('beach-confirm')), findsNothing);
    expect(checkIns, isEmpty);

    await tester.tap(find.byKey(const Key('checkin-pier')));
    await tester.pumpAndSettle();
    expect(checkIns, ['pier']);

    // Beach: confirm sheet; backing out sends nothing.
    await tester.tap(find.byKey(const Key('checkin-beach')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('beach-confirm')), findsOneWidget);
    await tester.tap(find.byKey(const Key('beach-cancel')));
    await tester.pumpAndSettle();
    expect(checkIns, ['pier']);

    await tester.tap(find.byKey(const Key('checkin-beach')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('beach-confirm')));
    await tester.pumpAndSettle();
    expect(checkIns, ['pier', 'beach']);

    await closeApp(tester, state);
  });
}
