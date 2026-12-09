import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_tokens/seatoo_tokens.dart';

import 'fake_api.dart';

/// Main guest flows against a fake API: find a booking, book, ineligible flight, API error text.
void main() {
  Future<void> openMyTripsTab(WidgetTester tester) async {
    final en = find.text('My Trips');
    await tester.tap(en.evaluate().isNotEmpty ? en : find.text('ทริปของฉัน'));
    await tester.pumpAndSettle();
  }

  testWidgets('find a booking by code → trip screen shows Confirmed + QR ticket', (tester) async {
    final fake = FakeApi({
      'GET /bookings/ST-ABC123': {'booking': bookingJson('ST-ABC123')},
    });
    final app = await pumpApp(tester, fake);
    await openMyTripsTab(tester);

    await tester.enterText(find.byKey(const Key('find-code')), 'st-abc123');
    await tester.pump();
    await tester.tap(find.byKey(const Key('find-btn')));
    await tester.pumpAndSettle();

    expect(find.widgetWithText(AppBar, 'ST-ABC123'), findsOneWidget);
    expect(find.text(seaLabel('booking.confirmed', thai: false)), findsOneWidget);
    expect(find.byKey(const Key('ticket-qr')), findsOneWidget);
    expect(find.byKey(const Key('pay')), findsNothing);
    expect(app.savedCodes, ['ST-ABC123']);
  });

  testWidgets('guarantee status uses the shared guarantee word', (tester) async {
    final fake = FakeApi({
      'GET /bookings/ST-RISK01': {
        'booking': bookingJson('ST-RISK01'),
        'guarantee': {'status': 'at_risk'},
      },
    });
    await pumpApp(tester, fake);
    await openMyTripsTab(tester);
    await tester.enterText(find.byKey(const Key('find-code')), 'ST-RISK01');
    await tester.pump();
    await tester.tap(find.byKey(const Key('find-btn')));
    await tester.pumpAndSettle();

    expect(find.descendant(of: find.byKey(const Key('guarantee')), matching: find.text('At risk')), findsOneWidget);
  });

  testWidgets('book: eligible flight → reserve → opens the new booking code', (tester) async {
    final fake = FakeApi({
      'GET /eligibility': (dynamic req) => req.url.queryParameters['flight'] == null
          ? {'flights': []}
          : {
              'date': req.url.queryParameters['date'],
              'eligibility': eligibilityJson('FD3102'),
              'lastGuaranteedBoat': '13:30',
              'quota': 20,
              'seatsLeft': 8,
            },
      'GET /quote': (dynamic req) {
        final pax = int.parse(req.url.queryParameters['pax'] as String);
        return {'pax': pax, 'pricePerPerson': 3400, 'total': 3400 * pax, 'parkFeeDueOnSite': 200 * pax};
      },
      'POST /bookings': (dynamic _) => (201, {'booking': bookingJson('ST-NEW001', status: 'pending_payment')}),
      'GET /bookings/ST-NEW001': {'booking': bookingJson('ST-NEW001', status: 'pending_payment')},
    });
    final app = await pumpApp(tester, fake);

    await tester.tap(find.byKey(const Key('book-cta')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('flight')), 'fd 3102');
    await tester.tap(find.byKey(const Key('check')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('eligible')), findsOneWidget);
    for (final i in [0, 1]) {
      await tester.enterText(find.byKey(Key('name-$i')), 'Traveller $i');
      await tester.enterText(find.byKey(Key('id-$i')), 'P00$i');
    }
    await tester.enterText(find.byKey(const Key('contact-name')), 'Alex Guest');
    await tester.enterText(find.byKey(const Key('contact-phone')), '+66800000000');
    await tester.ensureVisible(find.byKey(const Key('pdpa')));
    await tester.tap(find.byKey(const Key('pdpa')));
    await tester.pump();
    await tester.ensureVisible(find.byKey(const Key('submit')));
    await tester.tap(find.byKey(const Key('submit')));
    await tester.pumpAndSettle();

    final post = fake.last('POST', '/bookings')!;
    final body = jsonDecode(post.body) as Map<String, dynamic>;
    expect(body['flightCode'], 'FD3102');
    expect(body['pdpaAccepted'], true);
    expect((body['passengers'] as List).length, 2);

    // Back on the trip screen of the code the server returned, waiting for payment.
    expect(find.widgetWithText(AppBar, 'ST-NEW001'), findsOneWidget);
    expect(find.text(seaLabel('booking.pending_payment', thai: false)), findsOneWidget);
    expect(find.byKey(const Key('pay')), findsOneWidget);
    expect(app.savedCodes, contains('ST-NEW001'));
  });

  testWidgets('ineligible flight shows the server\'s reason and no reserve button', (tester) async {
    final fake = FakeApi({
      'GET /eligibility': (dynamic req) => req.url.queryParameters['flight'] == null
          ? {'flights': []}
          : {
              'date': req.url.queryParameters['date'],
              'eligibility': eligibilityJson('DD7104', eligible: false, reason: 'lands_after_cutoff', arrive: '13:40'),
              'lastGuaranteedBoat': '13:30',
              'quota': 20,
              'seatsLeft': 8,
            },
    });
    await pumpApp(tester, fake);

    await tester.tap(find.byKey(const Key('book-cta')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('flight')), 'DD7104');
    await tester.tap(find.byKey(const Key('check')));
    await tester.pumpAndSettle();

    final card = find.byKey(const Key('ineligible'));
    expect(card, findsOneWidget);
    // Arrival, cutoff and last boat all come from the server response.
    expect(find.descendant(of: card, matching: find.textContaining('13:40')), findsOneWidget);
    expect(find.descendant(of: card, matching: find.textContaining('12:15')), findsOneWidget);
    expect(find.byKey(const Key('submit')), findsNothing);
    expect(fake.last('GET', '/quote'), isNull);
  });

  testWidgets('API error code shows the shared seaErrorText (EN and TH)', (tester) async {
    final fake = FakeApi({
      'GET /bookings/ST-NOPE00': (dynamic _) => (404, {'error': 'not_found'}),
      'GET /bookings/ST-SLOW00': (dynamic _) => (429, {'error': 'rate_limited'}),
      'GET /bookings/ST-OFFLINE': 'NETWORK',
    });
    final app = await pumpApp(tester, fake);
    await openMyTripsTab(tester);

    Future<void> find0(String code) async {
      await tester.enterText(find.byKey(const Key('find-code')), code);
      await tester.pump();
      await tester.tap(find.byKey(const Key('find-btn')));
      await tester.pumpAndSettle();
    }

    await find0('ST-NOPE00');
    expect(find.widgetWithText(SnackBar, seaErrorText('not_found', thai: false)), findsOneWidget);

    await find0('ST-OFFLINE');
    expect(find.widgetWithText(SnackBar, seaLabel('error.network', thai: false)), findsOneWidget);

    await app.setThai(true);
    await find0('ST-SLOW00');
    expect(find.widgetWithText(SnackBar, seaErrorText('rate_limited', thai: true)), findsOneWidget);
    expect(app.savedCodes, isEmpty);
  });

  testWidgets('empty code → Find disabled; error snack bar is a floating toast and is gone after opening Book', (
    tester,
  ) async {
    final fake = FakeApi({
      'GET /bookings/ST-NOPE00': (dynamic _) => (404, {'error': 'not_found'}),
      'GET /eligibility': {'flights': []},
    });
    await pumpApp(tester, fake);
    await openMyTripsTab(tester);

    FilledButton findBtn() => tester.widget<FilledButton>(find.byKey(const Key('find-btn')));
    expect(findBtn().onPressed, isNull);
    await tester.enterText(find.byKey(const Key('find-code')), '   ');
    await tester.pump();
    expect(findBtn().onPressed, isNull);
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await tester.pumpAndSettle();
    expect(find.byType(SnackBar), findsNothing);
    expect(fake.requests.where((r) => r.url.path.startsWith('/api/v1/bookings/')), isEmpty);

    await tester.enterText(find.byKey(const Key('find-code')), ' st-nope00 ');
    await tester.pump();
    expect(findBtn().onPressed, isNotNull);
    await tester.tap(find.byKey(const Key('find-btn')));
    await tester.pumpAndSettle();

    final snack = tester.widget<SnackBar>(find.byType(SnackBar));
    expect(snack.behavior, SnackBarBehavior.floating);
    expect(snack.backgroundColor, SeaColors.danger);
    expect(find.widgetWithText(SnackBar, seaErrorText('not_found', thai: false)), findsOneWidget);

    await tester.tap(find.text('Explore'));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('book-cta')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('flight')), findsOneWidget);
    expect(find.byType(SnackBar), findsNothing);
  });

  Future<void> openTrip(WidgetTester tester, String code) async {
    await openMyTripsTab(tester);
    await tester.enterText(find.byKey(const Key('find-code')), code);
    await tester.pump();
    await tester.tap(find.byKey(const Key('find-btn')));
    await tester.pumpAndSettle();
  }

  testWidgets('V-6: ticket screen shows the sea card and "What to do on Koh Lipe"', (tester) async {
    final fake = FakeApi({
      'GET /bookings/ST-ABC123': {'booking': bookingJson('ST-ABC123')},
      'GET /sea': seaJson(),
      'GET /island-guide': guideJson(),
    });
    await pumpApp(tester, fake);
    await openTrip(tester, 'ST-ABC123');

    // Ticket itself still there.
    expect(find.byKey(const Key('ticket-qr')), findsOneWidget);

    final sea = find.byKey(const Key('sea-card'));
    expect(sea, findsOneWidget);
    expect(find.descendant(of: sea, matching: find.text(seaLabel('season.high', thai: false))), findsOneWidget);
    expect(find.descendant(of: sea, matching: find.text(seaLabel('sea.calm', thai: false))), findsOneWidget);
    expect(find.descendant(of: sea, matching: find.text(seaLabel('sea.moderate', thai: false))), findsOneWidget);
    expect(find.textContaining('boat operators decide whether boats run'), findsOneWidget);

    expect(find.byKey(const Key('island-guide')), findsOneWidget);
    expect(find.text('What to do on Koh Lipe'), findsOneWidget);
    for (final kind in ['islands', 'diving', 'water', 'food']) {
      expect(find.byKey(Key('guide-$kind')), findsOneWidget);
      expect(find.byKey(Key('article-$kind-guide')), findsOneWidget);
    }
    expect(find.text('Diving & snorkelling'), findsOneWidget);
    // No partners from the API → no partner cards, no placeholders.
    expect(find.text('WhatsApp'), findsNothing);
  });

  testWidgets('V-6: partner cards appear only when the API sends partners; Thai copy', (tester) async {
    final fake = FakeApi({
      'GET /bookings/ST-ABC123': {'booking': bookingJson('ST-ABC123')},
      'GET /sea': seaJson(season: 'monsoon', withDays: false),
      'GET /island-guide': guideJson(withPartner: true),
    });
    final app = await pumpApp(tester, fake);
    await app.setThai(true);
    await tester.pumpAndSettle();
    await openTrip(tester, 'ST-ABC123');

    final partner = find.byKey(const Key('partner-p1'));
    expect(partner, findsOneWidget);
    expect(find.descendant(of: partner, matching: find.text('Lipe Divers')), findsOneWidget);
    expect(find.descendant(of: partner, matching: find.text('วอล์กกิ้งสตรีท')), findsOneWidget);
    expect(find.descendant(of: partner, matching: find.textContaining('฿1,500')), findsOneWidget);
    expect(find.byKey(const Key('wa-p1')), findsOneWidget);

    expect(find.text('เที่ยวอะไรดีบนเกาะหลีเป๊ะ'), findsOneWidget);
    expect(find.text('ดำน้ำ'), findsOneWidget);
    expect(find.text(seaLabel('season.monsoon', thai: true)), findsOneWidget);
    expect(find.text(seaLabel('sea.unavailable', thai: true)), findsOneWidget);
    expect(find.text('ข้อมูลประกอบเท่านั้น เรือออกหรือไม่ ผู้ให้บริการเรือเป็นคนตัดสิน'), findsOneWidget);
  });

  testWidgets('V-6: sea / island-guide failures hide those sections, ticket still works', (tester) async {
    final fake = FakeApi({
      'GET /bookings/ST-ABC123': {'booking': bookingJson('ST-ABC123')},
      'GET /sea': (dynamic _) => (500, {'error': 'server_error'}),
      'GET /island-guide': 'NETWORK',
    });
    await pumpApp(tester, fake);
    await openTrip(tester, 'ST-ABC123');

    expect(find.byKey(const Key('ticket-qr')), findsOneWidget);
    expect(find.text(seaLabel('booking.confirmed', thai: false)), findsOneWidget);
    expect(find.byKey(const Key('sea-card')), findsNothing);
    expect(find.byKey(const Key('island-guide')), findsNothing);
    expect(find.byType(SnackBar), findsNothing);
    expect(fake.last('GET', '/sea'), isNotNull);
    expect(fake.last('GET', '/island-guide'), isNotNull);
  });

  testWidgets('V-12: flight picker shows seats left, full flights are disabled', (tester) async {
    final fake = FakeApi({
      'GET /eligibility': (dynamic req) => {
        'date': req.url.queryParameters['date'],
        'flights': [
          {
            'flight': {'code': 'FD3102', 'airline': 'Thai AirAsia', 'from': 'DMK', 'arrive': '08:05'},
            'eligibility': eligibilityJson('FD3102'),
            'airlineUrl': 'https://www.airasia.com',
            'seatsLeft': 5,
          },
          {
            'flight': {'code': 'SL700', 'airline': 'Thai Lion Air', 'from': 'DMK', 'arrive': '07:40'},
            'eligibility': eligibilityJson('SL700', arrive: '07:40'),
            'airlineUrl': null,
            'seatsLeft': 0,
          },
        ],
      },
    });
    await pumpApp(tester, fake);
    await tester.tap(find.byKey(const Key('book-cta')));
    await tester.pumpAndSettle();

    expect(fake.last('GET', '/eligibility')!.url.queryParameters['date'], isNotNull);
    final open = tester.widget<ActionChip>(find.byKey(const Key('known-FD3102')));
    final full = tester.widget<ActionChip>(find.byKey(const Key('known-SL700')));
    expect(open.onPressed, isNotNull);
    expect(full.onPressed, isNull);
    expect(find.textContaining(seaLabel('flight.seats_left', thai: false).replaceAll('{n}', '5')), findsOneWidget);
    expect(find.textContaining(seaLabel('flight.full', thai: false)), findsOneWidget);
  });

  testWidgets('Offline Boarding Pass cache shows QR & wayfinding when network drops', (tester) async {
    var online = true;
    final fake = FakeApi({
      'GET /bookings/ST-OFF001': (dynamic _) => online ? {'booking': bookingJson('ST-OFF001')} : 'NETWORK',
    });
    await pumpApp(tester, fake);
    await openTrip(tester, 'ST-OFF001');
    expect(find.byKey(const Key('ticket-qr')), findsOneWidget);
    expect(find.byKey(const Key('wayfinding-card')), findsOneWidget);
    expect(find.byKey(const Key('offline-banner')), findsNothing);

    // Go back, lose signal, reopen the same booking → cached Boarding Pass still renders!
    await tester.pageBack();
    await tester.pumpAndSettle();
    online = false;

    // Tap the saved trip banner or look up via code from memory
    await tester.tap(find.byKey(const Key('trip-ST-OFF001')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('ticket-qr')), findsOneWidget);
    expect(find.byKey(const Key('offline-banner')), findsOneWidget);
    expect(find.byKey(const Key('wayfinding-card')), findsOneWidget);
  });

  testWidgets('Island-first selector switches to Koh Tao and joins real waitlist', (tester) async {
    final fake = FakeApi({
      'POST /waitlist': (dynamic _) => (201, {'ok': true}),
    });
    await pumpApp(tester, fake);

    await tester.ensureVisible(find.byKey(const Key('island-tao')));
    await tester.tap(find.byKey(const Key('island-tao')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('soon-route-tao')), findsOneWidget);
    expect(find.byKey(const Key('pkg-flagship')), findsNothing);

    await tester.ensureVisible(find.byKey(const Key('waitlist-input-tao')));
    await tester.enterText(find.byKey(const Key('waitlist-input-tao')), 'guest@example.com');
    await tester.ensureVisible(find.byKey(const Key('waitlist-submit-tao')));
    await tester.tap(find.byKey(const Key('waitlist-submit-tao')));
    await tester.pumpAndSettle();

    final post = fake.last('POST', '/waitlist')!;
    final body = jsonDecode(post.body) as Map<String, dynamic>;
    expect(body['route'], 'tao');
    expect(body['email'], 'guest@example.com');
    expect(body['consent'], true);
  });
}
