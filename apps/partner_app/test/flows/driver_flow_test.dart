import 'package:flutter_test/flutter_test.dart';
import 'package:seatoo_partner/ui.dart';

import 'fake_api.dart';

void main() {
  testWidgets('Driver sees Gate 4 runs and records 1-tap pickup milestone (M-4, v8.0)', (tester) async {
    final today = bangkokToday();
    var status = 'assigned';
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('driver', name: 'เอกชัย')},
      'GET /driver/runs': (_, _) => {
        'date': today,
        'pax': 2,
        'runs': [
          {
            'direction': 'to_pier',
            'date': today,
            'boat': '13:30',
            'pax': 2,
            'bookings': [
              {
                'code': 'ST-DRV1',
                'leadName': 'Alex',
                'pax': 2,
                'flight': {'code': 'FD3102', 'scheduledArrival': '08:05'},
                'checkedIn': status == 'picked_up' || status == 'arrived_pier',
                'guaranteeStatus': null,
                'dispatch': {
                  'driverName': 'เอกชัย',
                  'vanPlate': 'ฮฉ 4821 สงขลา',
                  'vanTime': '08:45',
                  'pickupPoint': 'Gate 4',
                  'status': status,
                },
              },
            ],
          },
        ],
      },
      'POST /driver/events': (_, body) {
        status = body['event'] as String;
        return {'ok': true, 'bookingCode': body['bookingCode'], 'status': status, 'pierWelcomeSent': false};
      },
    });

    resetDevice(token: 'drv-token');
    final state = await launchApp(tester, server);

    expect(find.textContaining('Alex'), findsOneWidget);
    expect(find.text('1. ถึง Gate 4'), findsOneWidget);

    // M-6: Step 2 stays disabled until Step 1 ("1. ถึง Gate 4") is completed
    await tester.tap(find.text('2. รับขึ้นรถแล้ว'));
    await tester.pumpAndSettle();
    expect(server.calls('POST', '/driver/events'), isEmpty);

    await tester.tap(find.text('1. ถึง Gate 4'));
    await tester.pumpAndSettle();

    expect(server.calls('POST', '/driver/events').length, 1);
    expect(status, 'at_gate_4');

    // Step 2 is now unlocked after Step 1 completes
    await tester.tap(find.text('2. รับขึ้นรถแล้ว'));
    await tester.pumpAndSettle();
    expect(server.calls('POST', '/driver/events').length, 2);
    expect(status, 'picked_up');

    await closeApp(tester, state);
  });
}
