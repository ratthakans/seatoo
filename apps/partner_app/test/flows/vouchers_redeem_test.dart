import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:seatoo_partner/ui.dart';

import 'fake_api.dart';

void main() {
  testWidgets('admin (support) redeems a voucher only after confirming (R-11)', (tester) async {
    resetDevice(token: 'tok-admin');
    var redeemed = false;

    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('admin', name: 'Ops Admin')},
      'GET /ops/bookings': (_, _) => {
        'rows': <Object>[],
        'total': 0,
        'summary': {'lateRefunds': 0},
      },
      'GET /ops/returns': (_, _) => {'rows': <Object>[]},
      'GET /ops/guarantee-cases': (_, _) => {'cases': <Object>[]},
      'GET /ops/vouchers': (_, _) => {
        'vouchers': [
          {
            'orderCode': 'SO-TEST99',
            'voucherCode': 'SO-TEST99-AC1',
            'kind': 'activity',
            'color': 'teal',
            'status': redeemed ? 'redeemed' : 'issued',
            'operatorStatus': redeemed ? 'completed' : 'pending_ack',
            'title': {'th': 'ทริปดำน้ำ 4 เกาะโซนใน', 'en': '4-Island Inner Reef Snorkel'},
            'optionName': {'th': 'เหมาเรือหางยาวส่วนตัว', 'en': 'Private Longtail Charter'},
            'date': '2026-12-20',
            'pax': 4,
            'guestName': 'Nattapol Guest',
            'meetingPoint': {'th': 'หน้าหาดรีสอร์ต', 'en': 'Resort Beach'},
            'meetingTime': '09:15',
            'lineTotalThb': 2800,
          },
        ],
      },
      'POST /ops/vouchers/SO-TEST99-AC1/redeem': (_, _) {
        redeemed = true;
        return {
          'redeemed': true,
          'alreadyRedeemed': false,
          'orderCode': 'SO-TEST99',
          'guestName': 'Nattapol Guest',
          'voucher': {
            'voucherCode': 'SO-TEST99-AC1',
            'lineId': 'line-1',
            'kind': 'activity',
            'color': 'teal',
            'status': 'redeemed',
            'itemSlug': 'lipe-4-island-inner-snorkel',
            'title': {'th': 'ทริปดำน้ำ 4 เกาะโซนใน', 'en': '4-Island Inner Reef Snorkel'},
            'optionName': {'th': 'เหมาเรือหางยาวส่วนตัว', 'en': 'Private Longtail Charter'},
            'date': '2026-12-20',
            'pax': 4,
            'unit': 'boat',
            'lineTotalThb': 2800,
            'image': '/images/exp-snorkel.jpg',
            'meetingPoint': {'th': 'หน้าหาดรีสอร์ต', 'en': 'Resort Beach'},
            'weatherPromise': {'th': 'รับประกันอากาศ', 'en': 'Weather Promise'},
            'briefing': {
              'meetingTime': '09:15',
              'pickupSpot': {'th': 'หน้าหาด', 'en': 'Beach'},
              'checklist': <Object>[],
              'conciergePhone': '0619645369',
              'conciergeWhatsapp': 'https://wa.me/66923905464',
              'operatorNote': {'th': 'OK', 'en': 'OK'},
            },
          },
        };
      },
    });

    final state = await launchApp(tester, server);

    // Switch to the Vouchers tab
    await tester.tap(find.text('ตั๋ว QR'));
    await tester.pumpAndSettle();

    expect(find.text('SO-TEST99-AC1'), findsOneWidget);
    expect(find.text('ทริปดำน้ำ 4 เกาะโซนใน'), findsOneWidget);

    // Redeem asks first; backing out sends nothing.
    await tester.tap(find.byKey(const Key('redeem-SO-TEST99-AC1')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('voucher-confirm')), findsOneWidget);
    await tester.tap(find.text(seaLabel('action.back', thai: true)));
    await tester.pumpAndSettle();
    expect(server.calls('POST', '/ops/vouchers/SO-TEST99-AC1/redeem'), isEmpty);
    expect(redeemed, isFalse);

    // Confirm → redeemed.
    await tester.tap(find.byKey(const Key('redeem-SO-TEST99-AC1')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('voucher-confirm')));
    await tester.pumpAndSettle();

    expect(redeemed, isTrue);
    expect(find.text('REDEEMED'), findsOneWidget);

    await closeApp(tester, state);
  });
}
