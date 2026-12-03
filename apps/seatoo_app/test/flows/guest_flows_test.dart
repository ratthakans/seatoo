import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_tokens/seatoo_tokens.dart';

import 'fake_api.dart';

/// Main guest flows against a fake API: find a booking, book, ineligible flight, API error text.
void main() {
  testWidgets('find a booking by code → trip screen shows Confirmed + QR ticket', (tester) async {
    final fake = FakeApi({
      'GET /bookings/ST-ABC123': {'booking': bookingJson('ST-ABC123')},
    });
    final app = await pumpApp(tester, fake);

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

    await tester.tap(find.byKey(const Key('book-cta')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('flight')), findsOneWidget);
    expect(find.byType(SnackBar), findsNothing);
  });
}
