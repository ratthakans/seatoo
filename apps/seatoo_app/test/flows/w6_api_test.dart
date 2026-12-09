import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_app/ui.dart';

import 'fake_api.dart';

/// W6-API: the island facts (airport names, best season, price, van/boat times, park, room cap) come from
/// `GET /routes`; the trip pay button starts Stripe Checkout through `pay` with the guest key; "Can't find
/// driver" shows the website's three answers.
void main() {
  Future<void> findCode(WidgetTester tester, String code) async {
    if (find.byKey(const Key('find-code')).evaluate().isEmpty) {
      await tester.tap(find.text('My Trips'));
      await tester.pumpAndSettle();
    }
    await tester.enterText(find.byKey(const Key('find-code')), code);
    await tester.pump();
    await tester.tap(find.byKey(const Key('find-btn')));
    await tester.pumpAndSettle();
  }

  String bestSeasonText(WidgetTester tester) =>
      tester.widget<Text>(find.byKey(const Key('island-best-season'))).textSpan!.toPlainText();

  group('island facts come from the API', () {
    testWidgets('price, van / boat times, park name and room cap follow route.offer', (tester) async {
      final fake = FakeApi({
        'GET /routes': {
          'routes': routesJson(
            lipeOffer: lipeOfferJson(
              priceThb: 4100,
              vanMin: 50,
              boatMin: 130,
              overnightCapThb: 2200,
              parkName: const {'en': 'Test Marine Park', 'th': 'อุทยานทดสอบ'},
            ),
          ),
        },
        'GET /catalog': {
          'items': [coreTransferJson()],
        },
      });
      final app = await pumpApp(tester, fake);

      expect(tester.widget<Text>(find.byKey(const Key('island-price'))).data, '฿4,100');
      expect(find.text('Fly into Hat Yai (HDY)'), findsOneWidget);
      expect(find.text('Van, ~50 min'), findsOneWidget);
      expect(find.text('Speedboat, ~2 h 10 min'), findsOneWidget);
      expect(find.textContaining('Test Marine Park, paid on site'), findsOneWidget);
      expect(find.textContaining('Tarutao'), findsNothing);
      final g = find.byKey(const Key('guarantee-summary'));
      await tester.ensureVisible(g);
      expect(find.descendant(of: g, matching: find.textContaining('up to ฿2,200 per room')), findsOneWidget);
      expect(find.textContaining('฿1,500'), findsNothing);
      expect(find.textContaining('1 h 45'), findsNothing);

      // Thai: the same API numbers and names.
      await app.setThai(true);
      await tester.pumpAndSettle();
      expect(find.text('บินลงหาดใหญ่ (HDY)'), findsOneWidget);
      expect(find.text('รถตู้ ~50 นาที'), findsOneWidget);
      expect(find.text('สปีดโบ๊ท ~2 ชม. 10 นาที'), findsOneWidget);
      expect(find.textContaining('อุทยานทดสอบ จ่ายเองที่เกาะ'), findsOneWidget);
      expect(find.textContaining('ไม่เกิน ฿2,200 ต่อห้อง'), findsOneWidget);
    });

    testWidgets('live island without an offer → Book, but no price, no times, no guarantee cap', (tester) async {
      final routes = routesJson();
      routes[0] = {...routes[0], 'offer': null};
      final fake = FakeApi({
        'GET /routes': {'routes': routes},
        'GET /catalog': {
          'items': [coreTransferJson()],
        },
      });
      await pumpApp(tester, fake);

      expect(find.byKey(const Key('pkg-flagship')), findsOneWidget);
      expect(find.byKey(const Key('book-cta')), findsOneWidget);
      expect(find.byKey(const Key('island-price')), findsNothing);
      expect(find.textContaining('Van, ~'), findsNothing);
      expect(find.textContaining('Speedboat, ~'), findsNothing);
      expect(find.textContaining('paid on site (not in the price)'), findsNothing);
      expect(find.textContaining('Boat times and operators are not confirmed yet'), findsOneWidget);
      expect(find.byKey(const Key('guarantee-summary')), findsNothing);
    });

    testWidgets('best season is formatted from highSeasonMonths (EN + TH)', (tester) async {
      const months = <int>[5, 6, 7];
      final fake = FakeApi({
        'GET /routes': (dynamic _) {
          final routes = routesJson();
          routes[0] = {...routes[0], 'highSeasonMonths': months};
          return {'routes': routes};
        },
      });
      final app = await pumpApp(tester, fake);
      expect(bestSeasonText(tester), 'Best season: May–Jul');
      await app.setThai(true);
      await tester.pumpAndSettle();
      expect(bestSeasonText(tester), 'ช่วงทะเลดี: พ.ค.–ก.ค.');
    });

    for (final (months, en, th) in [
      (const [1, 2, 10, 11, 12], 'Oct–Feb', 'ต.ค.–ก.พ.'),
      (const [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'All year', 'ทั้งปี'),
    ]) {
      testWidgets('best season $months → $en / $th', (tester) async {
        final routes = routesJson();
        routes[0] = {...routes[0], 'highSeasonMonths': months};
        final app = await pumpApp(
          tester,
          FakeApi({
            'GET /routes': {'routes': routes},
          }),
        );
        expect(bestSeasonText(tester), 'Best season: $en');
        await app.setThai(true);
        await tester.pumpAndSettle();
        expect(bestSeasonText(tester), 'ช่วงทะเลดี: $th');
      });
    }
  });

  group("Can't find driver: the website's three answers", () {
    for (final thai in [false, true]) {
      testWidgets('alerted · already alerted · not delivered (${thai ? 'TH' : 'EN'})', (tester) async {
        final booking = {
          ...bookingJson('ST-HELP0000002'),
          'date': bangkokToday(),
          'dispatch': {
            'driverName': 'Somchai',
            'vanPlate': 'AB 1234',
            'vanTime': '08:30',
            'pickupPoint': 'Gate 4',
            'status': 'assigned',
          },
        };
        final answers = [
          {'booking': booking, 'opsNotified': true, 'alreadyAlerted': false},
          {'booking': booking, 'opsNotified': true, 'alreadyAlerted': true},
          {'booking': booking, 'opsNotified': false, 'alreadyAlerted': false},
        ];
        var n = 0;
        final fake = FakeApi({
          'GET /bookings/ST-HELP0000002': {'booking': booking, 'access': 'public'},
          'POST /bookings/ST-HELP0000002/gate-feedback': (dynamic _) => answers[n++],
        });
        final app = await pumpApp(tester, fake);
        await findCode(tester, 'ST-HELP0000002');
        if (thai) {
          await app.setThai(true);
          await tester.pumpAndSettle();
        }

        Future<String> tapHelp() async {
          await tester.ensureVisible(find.byKey(const Key('cant-find-driver')));
          await tester.tap(find.byKey(const Key('cant-find-driver')));
          await tester.pumpAndSettle();
          final note = find.byKey(const Key('gate-help-note'));
          expect(note, findsOneWidget);
          return tester.widget<Text>(find.descendant(of: note, matching: find.byType(Text)).first).data!;
        }

        expect(
          await tapHelp(),
          thai
              ? 'แจ้งทีมปฏิบัติการด่วนแล้ว ทีมจะติดต่อกลับทาง WhatsApp ทันที'
              : 'Ops alerted — our team is reaching out on WhatsApp right now.',
        );
        expect(find.byKey(const Key('gate-help-whatsapp')), findsNothing);

        expect(
          await tapHelp(),
          thai
              ? 'เราส่งแจ้งทีมปฏิบัติการไปแล้วเมื่อสักครู่ ทีมกำลังติดต่อกลับ หากด่วนโทรหรือทัก WhatsApp ได้ทันที'
              : 'Ops was already alerted moments ago and is reaching out. For urgent help, call or message WhatsApp.',
        );
        expect(find.byKey(const Key('gate-help-whatsapp')), findsOneWidget);

        expect(
          await tapHelp(),
          thai ? 'บันทึกคำขอแล้ว แต่ยังส่งแจ้งทีมอัตโนมัติไม่สำเร็จ กรุณาโทรหรือทัก WhatsApp ทันที' : 'Request recorded, but instant Ops alert could not be delivered — please call or message our WhatsApp desk right away.',
        );
        expect(find.byKey(const Key('gate-help-whatsapp')), findsOneWidget);
        expect(n, 3);
      });
    }
  });

  group('pay sends the guest key and opens Stripe Checkout', () {
    const code = 'ST-PAY0000001';
    const key = 'gk_pay_secret';

    Map<String, Object?> view(dynamic req) {
      final owner = req.headers['x-booking-key'] == key;
      return {
        'booking': bookingJson(code, status: 'pending_payment'),
        'access': owner ? 'owner' : 'public',
        if (owner) 'guestKey': key,
      };
    }

    testWidgets('with the key: pay(card / promptpay, key) → checkoutUrl; shared words for the two pay errors', (
      tester,
    ) async {
      Object? payAnswer = {'status': 'pending', 'checkoutUrl': 'https://checkout.stripe.com/c/pay/cs_test_1'};
      final fake = FakeApi({'GET /bookings/$code': view, 'POST /bookings/$code/pay': (dynamic _) => payAnswer});
      final app = await pumpApp(tester, fake);
      final opened = <Uri>[];
      app.openExternal = (u) async {
        opened.add(u);
        return true;
      };
      await app.rememberGuestKey(code, key);
      await findCode(tester, code);

      // Card (default).
      await tester.ensureVisible(find.byKey(const Key('pay')));
      expect(find.byKey(const Key('pay-method')), findsOneWidget);
      await tester.tap(find.byKey(const Key('pay')));
      await tester.pumpAndSettle();
      expect(jsonDecode(fake.last('POST', '/bookings/$code/pay')!.body), {'method': 'card', 'key': key});
      expect(opened.single.toString(), 'https://checkout.stripe.com/c/pay/cs_test_1');

      // Switch to PromptPay: the key goes along, so the server lets the method change.
      await tester.tap(find.byKey(const Key('pay-method-promptpay')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('pay')));
      await tester.pumpAndSettle();
      expect(jsonDecode(fake.last('POST', '/bookings/$code/pay')!.body), {'method': 'promptpay', 'key': key});
      expect(opened, hasLength(2));

      // pay_in_progress / owner_only: shared words, no page opened.
      for (final (status, err) in [(409, 'pay_in_progress'), (403, 'owner_only')]) {
        payAnswer = (status, {'error': err});
        await tester.tap(find.byKey(const Key('pay')));
        await tester.pumpAndSettle();
        expect(find.widgetWithText(SnackBar, seaErrorText(err, thai: false)), findsOneWidget, reason: err);
        expect(opened, hasLength(2), reason: err);
        ScaffoldMessenger.of(tester.element(find.byKey(const Key('pay')))).removeCurrentSnackBar();
        await tester.pumpAndSettle();
      }

      // Any other failure: fall back to the web pay page with ?k=.
      payAnswer = (500, {'error': 'server_error'});
      await tester.tap(find.byKey(const Key('pay')));
      await tester.pumpAndSettle();
      expect(opened, hasLength(3));
      expect(opened.last.path, '/booking/$code');
      expect(opened.last.queryParameters['k'], key);
    });

    testWidgets('sandbox: pay succeeds at once → the trip reloads', (tester) async {
      var paid = false;
      final fake = FakeApi({
        'GET /bookings/$code': (dynamic req) => {
          ...view(req),
          'booking': bookingJson(code, status: paid ? 'confirmed' : 'pending_payment'),
        },
        'POST /bookings/$code/pay': (dynamic _) {
          paid = true;
          return {'status': 'successful'};
        },
      });
      final app = await pumpApp(tester, fake);
      final opened = <Uri>[];
      app.openExternal = (u) async {
        opened.add(u);
        return true;
      };
      await app.rememberGuestKey(code, key);
      await findCode(tester, code);
      await tester.ensureVisible(find.byKey(const Key('pay')));
      await tester.tap(find.byKey(const Key('pay')));
      await tester.pumpAndSettle();
      expect(opened, isEmpty);
      expect(find.byKey(const Key('pay')), findsNothing);
    });

    testWidgets('no key and not the owner: no pay call, the web pay page opens (it asks for the method)', (
      tester,
    ) async {
      final fake = FakeApi({'GET /bookings/$code': view});
      final app = await pumpApp(tester, fake);
      final opened = <Uri>[];
      app.openExternal = (u) async {
        opened.add(u);
        return true;
      };
      await findCode(tester, code);
      await tester.ensureVisible(find.byKey(const Key('pay')));
      expect(find.byKey(const Key('pay-method')), findsNothing);
      await tester.tap(find.byKey(const Key('pay')));
      await tester.pumpAndSettle();
      expect(fake.last('POST', '/bookings/$code/pay'), isNull);
      expect(opened.single.path, '/booking/$code');
      expect(opened.single.queryParameters.containsKey('k'), isFalse);
    });
  });
}
