import 'package:flutter_test/flutter_test.dart';
import 'package:seatoo_partner/ui.dart';

import 'fake_api.dart';

void main() {
  testWidgets('resort front desk sees upcoming arrivals and commission', (tester) async {
    resetDevice(token: 'tok-resort');
    final today = bangkokToday();
    final tomorrow = addDaysIso(today, 1);
    Map<String, dynamic> arrival(
      String code,
      String guest,
      String boatDate, {
      int pax = 1,
      String status = 'confirmed',
      String? guarantee,
    }) => {
      'code': code,
      'status': status,
      'guest': guest,
      'pax': pax,
      'date': boatDate,
      'flight': {'code': 'FD3102', 'scheduledArrival': '08:05'},
      'boat': '13:30',
      'boatDate': boatDate,
      'returnDate': addDaysIso(boatDate, 3),
      'guarantee': ?guarantee,
      'commission': 340 * pax,
    };
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('resort', name: 'Idyllic Front Desk')},
      'GET /resort/arrivals': (_, _) => {
        'resort': 'idyllic-concept',
        'arrivals': [
          arrival('ST-A1', 'Alice', today, pax: 2),
          arrival('ST-B1', 'Bob', tomorrow, guarantee: 'rebooked'),
          arrival('ST-C1', 'Chai', tomorrow, status: 'pending_payment'),
          arrival('ST-OLD', 'Past Guest', addDaysIso(today, -2)),
        ],
        'commissionTotal': 1360,
      },
    });
    final state = await launchApp(tester, server);

    // Resort users only get the arrivals tab, for their own resort.
    expect(find.text('แขกที่กำลังมา'), findsWidgets);
    expect(find.text('เคส Guarantee'), findsNothing);
    final req = server.calls('GET', '/resort/arrivals').single;
    expect(req.url.queryParameters.containsKey('resort'), isFalse);

    expect(find.text('4 ท่าน'), findsOneWidget); // upcoming pax, past guests excluded
    expect(find.text('฿1,360'), findsOneWidget);
    expect(find.text('วันนี้ · ${thaiDate(today)}'), findsOneWidget);
    expect(find.text('Alice · 2 ท่าน'), findsOneWidget);
    expect(find.text('Bob · 1 ท่าน'), findsOneWidget);
    expect(find.text('Past Guest · 1 ท่าน'), findsNothing);

    // Status words come from design tokens.
    expect(find.text(guaranteeLabel('rebooked')), findsOneWidget);
    expect(find.text(bookingLabel('pending_payment')), findsOneWidget);
    expect(find.text('฿680'), findsOneWidget);

    await closeApp(tester, state);
  });

  testWidgets('empty resort arrivals renders cleanly without ListView crash and translates to EN', (tester) async {
    resetDevice(token: 'tok-resort-empty');
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('resort', name: 'New Resort Front Desk')},
      'GET /resort/arrivals': (_, _) => {'resort': 'new-resort', 'arrivals': <Object>[], 'commissionTotal': 0},
    });
    final state = await launchApp(tester, server);

    expect(find.text('ยังไม่มีแขกที่จองผ่านลิงก์ของรีสอร์ต'), findsOneWidget);
    expect(find.text('0 ท่าน'), findsOneWidget);

    await tester.tap(find.text('EN'));
    await tester.pumpAndSettle();
    expect(find.text('No guests booked through your link yet'), findsOneWidget);

    await closeApp(tester, state);
  });
}
