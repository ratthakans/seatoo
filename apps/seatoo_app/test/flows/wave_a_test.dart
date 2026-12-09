import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_app/app_state.dart';
import 'package:seatoo_app/screens/item_detail_screen.dart';
import 'package:seatoo_app/ui.dart';

import 'fake_api.dart';

/// Wave A (R-18 guest key, R-21 too late today, R-22 refund due, R-23 idempotency, R-24 unsigned catalog).
void main() {
  Future<void> openMyTripsTab(WidgetTester tester) async {
    if (find.byKey(const Key('find-code')).evaluate().isNotEmpty) return;
    await tester.tap(find.text('My Trips'));
    await tester.pumpAndSettle();
  }

  Future<void> findCode(WidgetTester tester, String code) async {
    await openMyTripsTab(tester);
    await tester.enterText(find.byKey(const Key('find-code')), code);
    await tester.pump();
    await tester.tap(find.byKey(const Key('find-btn')));
    await tester.pumpAndSettle();
  }

  Map<String, Object?> eligibilityRoute(dynamic req, {bool tooLate = false}) =>
      req.url.queryParameters['flight'] == null
      ? {'flights': []}
      : {
          'date': req.url.queryParameters['date'],
          'eligibility': eligibilityJson('FD3102'),
          'lastGuaranteedBoat': '13:30',
          'quota': 20,
          'seatsLeft': 8,
          if (tooLate) 'tooLateToday': true,
        };

  Map<String, Object?> quoteRoute(dynamic req) {
    final pax = int.parse(req.url.queryParameters['pax'] as String);
    return {'pax': pax, 'pricePerPerson': 3400, 'total': 3400 * pax, 'parkFeeDueOnSite': 200 * pax};
  }

  Future<void> fillAndSubmit(WidgetTester tester, {int pax = 2}) async {
    for (var i = 0; i < pax; i++) {
      await tester.enterText(find.byKey(Key('name-$i')), 'Traveller $i');
      await tester.enterText(find.byKey(Key('id-$i')), 'P00$i');
    }
    await tester.enterText(find.byKey(const Key('contact-name')), 'Alex Guest');
    await tester.enterText(find.byKey(const Key('contact-phone')), '+66800000000');
    await tester.ensureVisible(find.byKey(const Key('pdpa')));
    final pdpa = tester.widget<CheckboxListTile>(find.byKey(const Key('pdpa')));
    if (pdpa.value != true) {
      await tester.tap(find.byKey(const Key('pdpa')));
      await tester.pump();
    }
    await tester.ensureVisible(find.byKey(const Key('submit')));
    await tester.tap(find.byKey(const Key('submit')));
    await tester.pumpAndSettle();
  }

  testWidgets('R-23 + R-18: one Idempotency-Key per form, reused on retry, new when pax changes; guestKey saved', (
    tester,
  ) async {
    var posts = 0;
    final fake = FakeApi({
      'GET /eligibility': (dynamic req) => eligibilityRoute(req),
      'GET /quote': quoteRoute,
      'POST /bookings': (dynamic _) => ++posts < 3
          ? 'NETWORK'
          : (201, {'booking': bookingJson('ST-NEW0000001', status: 'pending_payment'), 'guestKey': 'gk_new_secret'}),
      'GET /bookings/ST-NEW0000001': (dynamic req) => {
        'booking': bookingJson('ST-NEW0000001', status: 'pending_payment'),
        'access': req.headers['x-booking-key'] == 'gk_new_secret' ? 'owner' : 'public',
        if (req.headers['x-booking-key'] == 'gk_new_secret') 'guestKey': 'gk_new_secret',
      },
    });
    final app = await pumpApp(tester, fake);

    await tester.tap(find.byKey(const Key('book-cta')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('flight')), 'FD3102');
    await tester.tap(find.byKey(const Key('check')));
    await tester.pumpAndSettle();

    // Attempt 1 and its retry: network lost → same key both times.
    await fillAndSubmit(tester);
    await fillAndSubmit(tester);
    final keys = fake.requests
        .where((r) => r.method == 'POST' && r.url.path == '/api/v1/bookings')
        .map((r) => r.headers['Idempotency-Key'])
        .toList();
    expect(keys, hasLength(2));
    expect(keys[0], isNotNull);
    expect(keys[0]!.length, greaterThanOrEqualTo(16));
    expect(keys[1], keys[0]);

    // Fewer travellers → a different booking → a new key.
    await tester.ensureVisible(find.byIcon(Icons.remove));
    await tester.tap(find.byIcon(Icons.remove));
    await tester.pumpAndSettle();
    await fillAndSubmit(tester, pax: 1);
    final third = fake.last('POST', '/bookings')!;
    expect(third.headers['Idempotency-Key'], isNotNull);
    expect(third.headers['Idempotency-Key'], isNot(keys[0]));
    expect((jsonDecode(third.body) as Map)['passengers'], hasLength(1));

    // Booking opened as the owner with the saved key; pay page link carries ?k=.
    expect(app.savedCodes, contains('ST-NEW0000001'));
    expect(app.guestKeyFor('ST-NEW0000001'), 'gk_new_secret');
    expect(fake.last('GET', '/bookings/ST-NEW0000001')!.headers['X-Booking-Key'], 'gk_new_secret');
    expect(find.byKey(const Key('public-view-hint')), findsNothing);
    final url = app.bookingPageUrl('ST-NEW0000001');
    expect(url.path, '/booking/ST-NEW0000001');
    expect(url.queryParameters['k'], 'gk_new_secret');
  });

  testWidgets('R-21: tooLateToday blocks the flight with the shared reason; no quote, no reserve', (tester) async {
    final fake = FakeApi({
      'GET /eligibility': (dynamic req) => eligibilityRoute(req, tooLate: true),
      'GET /quote': quoteRoute,
    });
    await pumpApp(tester, fake);
    await tester.tap(find.byKey(const Key('book-cta')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('flight')), 'FD3102');
    await tester.tap(find.byKey(const Key('check')));
    await tester.pumpAndSettle();

    final card = find.byKey(const Key('too-late-today'));
    expect(card, findsOneWidget);
    expect(find.descendant(of: card, matching: find.text(seaErrorText('too_late_today', thai: false))), findsOneWidget);
    expect(find.byKey(const Key('eligible')), findsNothing);
    expect(find.byKey(const Key('submit')), findsNothing);
    expect(fake.last('GET', '/quote'), isNull);
  });

  testWidgets('R-21: suggested flights that are too late today are greyed out with the shared reason', (tester) async {
    final fake = FakeApi({
      'GET /eligibility': (dynamic req) => {
        'date': req.url.queryParameters['date'],
        'flights': [
          {
            'flight': {'code': 'FD3102', 'airline': 'Thai AirAsia', 'from': 'DMK', 'arrive': '08:05'},
            'eligibility': eligibilityJson('FD3102'),
            'seatsLeft': 5,
            'tooLateToday': true,
          },
          {
            'flight': {'code': 'SL700', 'airline': 'Thai Lion Air', 'from': 'DMK', 'arrive': '07:40'},
            'eligibility': eligibilityJson('SL700', arrive: '07:40'),
            'seatsLeft': 5,
          },
        ],
      },
    });
    final app = await pumpApp(tester, fake);
    await tester.tap(find.byKey(const Key('book-cta')));
    await tester.pumpAndSettle();

    final late = tester.widget<ActionChip>(find.byKey(const Key('known-FD3102')));
    final open = tester.widget<ActionChip>(find.byKey(const Key('known-SL700')));
    expect(late.onPressed, isNull);
    expect(late.tooltip, seaErrorText('too_late_today', thai: false));
    expect(open.onPressed, isNotNull);
    expect(find.textContaining('Too late today'), findsOneWidget);
    expect(
      tester.widget<Text>(find.byKey(const Key('known-too-late-reason'))).data,
      seaErrorText('too_late_today', thai: false),
    );

    await app.setThai(true);
    await tester.pumpAndSettle();
    expect(
      tester.widget<Text>(find.byKey(const Key('known-too-late-reason'))).data,
      seaErrorText('too_late_today', thai: true),
    );
    expect(find.textContaining('วันนี้ไม่ทันแล้ว'), findsOneWidget);
  });

  testWidgets('R-21: 409 too_late_today on reserve shows the shared text and blocks the form', (tester) async {
    final fake = FakeApi({
      'GET /eligibility': (dynamic req) => eligibilityRoute(req),
      'GET /quote': quoteRoute,
      'POST /bookings': (dynamic _) => (409, {'error': 'too_late_today'}),
    });
    final app = await pumpApp(tester, fake);
    await tester.tap(find.byKey(const Key('book-cta')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('flight')), 'FD3102');
    await tester.tap(find.byKey(const Key('check')));
    await tester.pumpAndSettle();
    await fillAndSubmit(tester);

    expect(find.widgetWithText(SnackBar, seaErrorText('too_late_today', thai: false)), findsOneWidget);
    expect(find.byKey(const Key('too-late-today')), findsOneWidget);
    expect(find.byKey(const Key('submit')), findsNothing);
    expect(app.savedCodes, isEmpty);
  });

  testWidgets('R-18: with a saved key the trip loads as owner and the return boat sends the key, not a phone', (
    tester,
  ) async {
    final fake = FakeApi({
      'GET /bookings/ST-KEY0000001': (dynamic req) => {
        'booking': bookingJson('ST-KEY0000001'),
        'access': 'owner',
        'guestKey': 'gk_saved',
      },
      'PUT /bookings/ST-KEY0000001/return-boat': (dynamic _) => {'booking': bookingJson('ST-KEY0000001')},
    });
    final app = await pumpApp(tester, fake);
    await app.rememberCode('ST-KEY0000001', guestKey: 'gk_saved');
    await findCode(tester, 'ST-KEY0000001');

    expect(fake.last('GET', '/bookings/ST-KEY0000001')!.headers['X-Booking-Key'], 'gk_saved');
    expect(find.byKey(const Key('public-view-hint')), findsNothing);
    // No resort on this booking → no "resort alerted 15 min" promise.
    expect(find.textContaining('15 min'), findsNothing);

    await tester.ensureVisible(find.textContaining('09:30 ('));
    await tester.tap(find.textContaining('09:30 ('));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('proof-phone-dialog')), findsNothing);
    final body = jsonDecode(fake.last('PUT', '/bookings/ST-KEY0000001/return-boat')!.body) as Map;
    expect(body['returnBoat'], '09:30');
    expect(body['key'], 'gk_saved');
    expect(body.containsKey('phone'), isFalse);
  });

  testWidgets('R-18: find by code without key → masked view + hint; actions ask for the phone (EN + TH)', (
    tester,
  ) async {
    final masked = {
      ...bookingJson('ST-PUB0000001'),
      'contact': {'name': 'Alex G.', 'phone': '•••• 0000'},
      'passengers': [
        {'fullName': 'Alex G.', 'idNumber': '••••1234', 'nationality': 'INTL'},
      ],
    };
    final fake = FakeApi({
      'GET /bookings/ST-PUB0000001': {'booking': masked, 'access': 'public'},
      'PUT /bookings/ST-PUB0000001/return-boat': (dynamic _) => (403, {'error': 'phone_mismatch'}),
    });
    final app = await pumpApp(tester, fake);
    await findCode(tester, 'st-pub0000001');

    expect(find.widgetWithText(AppBar, 'ST-PUB0000001'), findsOneWidget);
    expect(find.byKey(const Key('public-view-hint')), findsOneWidget);
    expect(find.byKey(const Key('ticket-qr')), findsOneWidget);
    expect(find.textContaining('Alex G.'), findsOneWidget);
    expect(fake.last('GET', '/bookings/ST-PUB0000001')!.headers.containsKey('X-Booking-Key'), isFalse);
    expect(app.guestKeyFor('ST-PUB0000001'), isNull);

    await tester.ensureVisible(find.textContaining('11:30 ('));
    await tester.tap(find.textContaining('11:30 ('));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('proof-phone-dialog')), findsOneWidget);
    await tester.enterText(find.byKey(const Key('proof-phone')), '+66 81 111 2222');
    await tester.tap(find.byKey(const Key('proof-phone-ok')));
    await tester.pumpAndSettle();

    final body = jsonDecode(fake.last('PUT', '/bookings/ST-PUB0000001/return-boat')!.body) as Map;
    expect(body['phone'], '+66 81 111 2222');
    expect(body.containsKey('key'), isFalse);
    // Never the masked phone from the GET.
    expect(body['phone'], isNot(contains('•')));
    expect(find.widgetWithText(SnackBar, seaErrorText('phone_mismatch', thai: false)), findsOneWidget);

    // Cancel the phone prompt → nothing is sent.
    final before = fake.requests.length;
    await tester.tap(find.textContaining('13:30 ('));
    await tester.pumpAndSettle();
    await tester.tap(find.text(seaLabel('action.back', thai: false)));
    await tester.pumpAndSettle();
    expect(fake.requests.where((r) => r.method == 'PUT').length, 1);
    expect(fake.requests.length, before);

    await app.setThai(true);
    await tester.pumpAndSettle();
    expect(find.textContaining('เราซ่อนรายละเอียดบางส่วนไว้'), findsOneWidget);
  });

  testWidgets('R-22: refundDue shows the refund note', (tester) async {
    final fake = FakeApi({
      'GET /bookings/ST-REF0000001': {
        'booking': {
          ...bookingJson('ST-REF0000001'),
          'payment': {'paidAt': '2026-12-03T10:00:00Z', 'refundDue': true},
        },
        'access': 'owner',
      },
      'GET /bookings/ST-OK00000001': {'booking': bookingJson('ST-OK00000001'), 'access': 'owner'},
    });
    final app = await pumpApp(tester, fake);
    await findCode(tester, 'ST-REF0000001');
    expect(find.byKey(const Key('refund-due')), findsOneWidget);
    expect(find.text('A refund is on its way'), findsOneWidget);
    await app.setThai(true);
    await tester.pumpAndSettle();
    expect(find.text('เรากำลังคืนเงินให้คุณ'), findsOneWidget);

    await app.setThai(false);
    await tester.pageBack();
    await tester.pumpAndSettle();
    await findCode(tester, 'ST-OK00000001');
    expect(find.byKey(const Key('refund-due')), findsNothing);
  });

  test('R-18: sign out removes saved codes, guest keys and cached tickets / orders', () async {
    FlutterSecureStorage.setMockInitialValues({});
    const storage = FlutterSecureStorage();
    final fake = FakeApi({
      'POST /auth/logout': {'ok': true},
    });
    final app = AppState(
      api: SeatooApi(baseUrl: 'http://fake', httpClient: fake.client),
      storage: storage,
    );
    await app.restore();
    await app.rememberCode('ST-AAA0000001', guestKey: 'gk_a');
    await app.cacheBookingView(
      BookingView.fromJson({'booking': bookingJson('ST-AAA0000001'), 'access': 'owner', 'guestKey': 'gk_a'}),
    );
    await app.rememberOrderCode('SO-1');
    app.user = const User(id: 'u1', phone: '+66800000000', name: 'Alex', role: UserRole.traveler);
    expect((await storage.readAll()).keys.where((k) => k.contains('ticket_cache')), isNotEmpty);

    await app.signOut();

    expect(app.user, isNull);
    expect(app.savedCodes, isEmpty);
    expect(app.savedOrderCodes, isEmpty);
    expect(app.guestKeyFor('ST-AAA0000001'), isNull);
    expect(await app.loadCachedBookingView('ST-AAA0000001'), isNull);
    final left = (await storage.readAll()).keys.toList();
    expect(left.where((k) => k.contains('cache') || k.contains('codes') || k.contains('keys')), isEmpty);

    // A fresh start on the same phone finds nothing either.
    final again = AppState(
      api: SeatooApi(baseUrl: 'http://fake', httpClient: fake.client),
      storage: storage,
    );
    await again.restore();
    expect(again.savedCodes, isEmpty);
    expect(again.guestKeyFor('ST-AAA0000001'), isNull);
  });

  testWidgets('R-24: catalog loads with an unsigned item → no ฿ price, no partner stay, "Ask on WhatsApp"', (
    tester,
  ) async {
    final unsigned = {
      ...catalogItemJson('reef-snorkel', priceFrom: 0),
      'priceOnRequest': true,
      'confirmation': 'request',
      'options': [
        {
          'id': 'std',
          'name': {'en': 'Standard', 'th': 'มาตรฐาน'},
          'description': {'en': 'Join-in', 'th': 'แบบจอย'},
          'priceThb': 0,
          'unit': 'person',
        },
      ],
    };
    final fake = FakeApi({
      // The API no longer sends unsigned stays (R-24): only the unsigned activity comes back.
      'GET /catalog': {
        'items': [unsigned],
      },
    });
    await pumpApp(tester, fake);
    final card = find.byKey(const Key('catalog-reef-snorkel'));
    await tester.ensureVisible(card);
    await tester.pumpAndSettle();

    expect(card, findsOneWidget);
    expect(find.descendant(of: card, matching: find.textContaining('฿')), findsNothing);
    expect(find.descendant(of: card, matching: find.textContaining('From')), findsNothing);
    expect(
      find.descendant(of: card, matching: find.text(seaLabel('action.ask_whatsapp', thai: false))),
      findsOneWidget,
    );
    expect(find.descendant(of: card, matching: find.text('2 h confirm')), findsNothing);
    expect(find.descendant(of: card, matching: find.text('Instant')), findsNothing);
    // No stay section, no stay price line, no removed claims.
    expect(find.textContaining('Curated coastal stays'), findsNothing);
    expect(find.textContaining('Stay ฿'), findsNothing);
    expect(find.textContaining('Guide price'), findsNothing);
    for (final claim in ['we work with', 'vetted', 'No cash needed', 'Cashless']) {
      expect(find.textContaining(claim), findsNothing, reason: claim);
    }
  });

  testWidgets('R-24: item detail for a price-on-request item shows no price, only Ask on WhatsApp', (tester) async {
    FlutterSecureStorage.setMockInitialValues({});
    tester.view.physicalSize = const Size(1080, 4800);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    final state = AppState(
      api: SeatooApi(baseUrl: 'http://fake', httpClient: FakeApi({}).client),
    )..thai = false;
    final item = CatalogItem.fromJson({
      ...catalogItemJson('reef-snorkel', priceFrom: 0),
      'priceOnRequest': true,
      'confirmation': 'request',
    });
    await tester.pumpWidget(
      AppScope(
        state: state,
        child: MaterialApp(
          theme: seaTheme(),
          home: ItemDetailScreen(item: item),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.textContaining('฿'), findsNothing);
    expect(find.text('Guide price'), findsNothing);
    expect(find.text('CONFIRM IN 2 H'), findsNothing);
    expect(find.text('INSTANT CONFIRM'), findsNothing);
    expect(find.byKey(const Key('enquire-whatsapp')), findsOneWidget);
    expect(find.byKey(const Key('pdp-book-btn')), findsNothing);
  });

  testWidgets('A2: paid too late for today → cancelled + refund card with the amount (EN + TH), no ticket', (
    tester,
  ) async {
    final fake = FakeApi({
      'GET /bookings/ST-LATE0000001': {
        'booking': {
          ...bookingJson('ST-LATE0000001', status: 'cancelled', cancelReason: 'too_late_today'),
          'payment': {
            'paidAt': '2026-12-12T09:00:00Z',
            'refundDue': true,
            'refundReason': 'too_late_today',
            'refundDueThb': 3400,
          },
        },
        'access': 'owner',
      },
    });
    final app = await pumpApp(tester, fake);
    await findCode(tester, 'ST-LATE0000001');

    final card = find.byKey(const Key('refund-due'));
    expect(card, findsOneWidget);
    expect(find.byKey(const Key('refund-reason-too_late_today')), findsOneWidget);
    expect(find.descendant(of: card, matching: find.text('This booking was cancelled')), findsOneWidget);
    expect(
      find.descendant(
        of: card,
        matching: find.text(
          'This booking was cancelled (too late to arrange today\'s van). We\'ll refund ฿3,400 in full.',
        ),
      ),
      findsOneWidget,
    );
    expect(find.byKey(const Key('ticket-qr')), findsNothing);
    expect(find.byKey(const Key('pay')), findsNothing);

    await app.setThai(true);
    await tester.pumpAndSettle();
    expect(
      find.text(
        'การจองนี้ถูกยกเลิก (ชำระเงินช้าเกินกว่าจะจัดรถตู้ของวันนี้ได้ทัน) เราจะคืนเงิน ฿3,400 ให้คุณเต็มจำนวน',
      ),
      findsOneWidget,
    );
  });

  testWidgets('A2: pay countdown comes from holdSecondsLeft, not holdExpiresAt or the phone clock; refetch at zero', (
    tester,
  ) async {
    var gets = 0;
    var seconds = 754;
    final fake = FakeApi({
      'GET /bookings/ST-HOLD0000001': (dynamic _) {
        gets++;
        // holdExpiresAt in the fixture is days in the past: a clock-based countdown would say "ended".
        return {
          'booking': {...bookingJson('ST-HOLD0000001', status: 'pending_payment'), 'holdSecondsLeft': seconds},
          'access': 'owner',
        };
      },
    });
    await pumpApp(tester, fake);
    await openMyTripsTab(tester);
    await tester.enterText(find.byKey(const Key('find-code')), 'ST-HOLD0000001');
    await tester.pump();
    await tester.tap(find.byKey(const Key('find-btn')));
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.byKey(const Key('hold-countdown')), findsOneWidget);
    expect(find.text('Pay within 12:34 to keep your seats'), findsOneWidget);
    expect(find.textContaining('Seats held until'), findsNothing);
    expect(find.textContaining('hold has ended'), findsNothing);

    // The server says the hold is over → expired line, and one refetch to get the new status.
    seconds = 0;
    final before = gets;
    await tester.tap(find.textContaining("I've paid"));
    await tester.pump(const Duration(seconds: 1));
    await tester.pump(const Duration(seconds: 1));
    await tester.pump(const Duration(seconds: 1));
    expect(find.textContaining('Your seat hold has ended'), findsOneWidget);
    expect(gets, greaterThan(before));
    final afterExpiry = gets;
    await tester.pump(const Duration(seconds: 3));
    expect(gets, lessThanOrEqualTo(afterExpiry + 1), reason: 'refetches once per server answer, not every second');
    await tester.pageBack();
    await tester.pumpAndSettle();
  });

  testWidgets('A2: "Can\'t find driver" on the trip day sends the code alone — no phone prompt (masked view)', (
    tester,
  ) async {
    final masked = {
      ...bookingJson('ST-HELP0000001'),
      'date': bangkokToday(),
      'contact': {'name': 'Alex G.', 'phone': '•••• 00'},
      'dispatch': {'driverName': '', 'vanPlate': '', 'vanTime': '08:30', 'pickupPoint': 'Gate 4', 'status': 'assigned'},
    };
    final fake = FakeApi({
      'GET /bookings/ST-HELP0000001': {'booking': masked, 'access': 'public'},
      'POST /bookings/ST-HELP0000001/gate-feedback': (dynamic _) => {'booking': masked, 'opsNotified': true},
      'POST /bookings/ST-NODRV000001/gate-feedback': (dynamic _) => {'booking': masked, 'opsNotified': true},
      'GET /bookings/ST-NODRV000001': {
        'booking': {...masked, 'code': 'ST-NODRV000001', 'dispatch': null},
        'access': 'public',
      },
    });
    final app = await pumpApp(tester, fake);
    await findCode(tester, 'ST-HELP0000001');

    // Masked view: no driver name / plate, but the van time and meeting point are shown.
    final card = find.byKey(const Key('dispatch-card'));
    expect(find.descendant(of: card, matching: find.textContaining('Van: 08:30')), findsOneWidget);
    expect(find.descendant(of: card, matching: find.textContaining('Plate')), findsNothing);
    await tester.ensureVisible(find.byKey(const Key('cant-find-driver')));
    await tester.tap(find.byKey(const Key('cant-find-driver')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('proof-phone-dialog')), findsNothing);
    final body = jsonDecode(fake.last('POST', '/bookings/ST-HELP0000001/gate-feedback')!.body) as Map;
    expect(body, {'feedback': 'needs_help'});
    expect(
      find.widgetWithText(SnackBar, 'Our team has been alerted and will contact you on WhatsApp now.'),
      findsOneWidget,
    );

    // "Met driver" still needs proof → the phone prompt.
    await tester.tap(find.byKey(const Key('met-driver')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('proof-phone-dialog')), findsOneWidget);
    await tester.tap(find.text(seaLabel('action.back', thai: false)));
    await tester.pumpAndSettle();

    // No driver assigned yet, but it's the trip day: the help button is still there.
    await tester.pageBack();
    await tester.pumpAndSettle();
    await findCode(tester, 'ST-NODRV000001');
    await tester.ensureVisible(find.byKey(const Key('cant-find-driver')));
    await tester.tap(find.byKey(const Key('cant-find-driver')));
    await tester.pumpAndSettle();
    expect(jsonDecode(fake.last('POST', '/bookings/ST-NODRV000001/gate-feedback')!.body), {'feedback': 'needs_help'});
    expect(app.guestKeyFor('ST-NODRV000001'), isNull);
  });

  testWidgets('A2: masked notice explains how to unlock; a typed phone is used as proof without asking again', (
    tester,
  ) async {
    final masked = {
      ...bookingJson('ST-MASK0000001'),
      'contact': {'name': 'Alex G.', 'phone': '•••• 00'},
    };
    final fake = FakeApi({
      'GET /bookings/ST-MASK0000001': {'booking': masked, 'access': 'public'},
      'PUT /bookings/ST-MASK0000001/return-boat': (dynamic _) => {'booking': masked},
    });
    await pumpApp(tester, fake);
    await findCode(tester, 'ST-MASK0000001');

    final notice = find.byKey(const Key('public-view-hint'));
    expect(
      find.descendant(
        of: notice,
        matching: find.text(
          'Some details are hidden for privacy. Sign in to see everything, or type the phone you booked with to manage your trip.',
        ),
      ),
      findsOneWidget,
    );
    expect(find.byKey(const Key('masked-sign-in')), findsOneWidget);
    await tester.enterText(find.byKey(const Key('masked-phone')), '+66 81 111 2222');
    await tester.tap(find.byKey(const Key('masked-phone-save')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('masked-phone-saved')), findsOneWidget);

    await tester.ensureVisible(find.textContaining('09:30 ('));
    await tester.tap(find.textContaining('09:30 ('));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('proof-phone-dialog')), findsNothing);
    final body = jsonDecode(fake.last('PUT', '/bookings/ST-MASK0000001/return-boat')!.body) as Map;
    expect(body['phone'], '+66 81 111 2222');
    expect(body.containsKey('key'), isFalse);
  });

  testWidgets('A2: cart pay_in_progress / owner_only show the shared words; pay pauses after pay_in_progress', (
    tester,
  ) async {
    var answer = 'pay_in_progress';
    final fake = FakeApi({
      'POST /orders': (dynamic _) => (
        201,
        {
          'order': {'code': 'SO-1', 'status': 'pending_payment', 'items': []},
        },
      ),
      'POST /orders/SO-1/pay': (dynamic _) => (answer == 'owner_only' ? 403 : 409, {'error': answer}),
    });
    final app = await pumpApp(tester, fake);
    final item = CatalogItem.fromJson(catalogItemJson('reef-snorkel', bookable: true));
    app.noteCatalog([item]);
    app.addToCart(
      CartLineDraft(
        id: 'line-reef',
        itemSlug: 'reef-snorkel',
        optionId: 'std',
        kind: 'activity',
        title: item.title,
        optionName: const LText('มาตรฐาน', 'Standard'),
        image: item.image,
        date: '2026-12-20',
        pax: 1,
        unit: 'person',
        lineTotalThb: 950,
        perPersonThb: 950,
        usesParkPass: false,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('floating-cart-pill')));
    await tester.pumpAndSettle();
    await tester.enterText(find.widgetWithText(TextField, 'Lead traveller name *'), 'Alex Guest');
    await tester.enterText(find.widgetWithText(TextField, 'Phone / WhatsApp *'), '+66800000000');
    FilledButton pay() => tester.widget<FilledButton>(find.byKey(const Key('cart-checkout-btn')));
    await tester.ensureVisible(find.byKey(const Key('cart-checkout-btn')));
    await tester.tap(find.byKey(const Key('cart-checkout-btn')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.widgetWithText(SnackBar, seaErrorText('pay_in_progress', thai: false)), findsOneWidget);
    expect(pay().onPressed, isNull);
    await tester.pump(const Duration(seconds: 4));
    expect(pay().onPressed, isNotNull);

    answer = 'owner_only';
    await tester.tap(find.byKey(const Key('cart-checkout-btn')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump(const Duration(milliseconds: 800));
    expect(find.widgetWithText(SnackBar, seaErrorText('owner_only', thai: false)), findsOneWidget);
    expect(pay().onPressed, isNotNull);
  });
}
