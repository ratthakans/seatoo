import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_app/app_state.dart';
import 'package:seatoo_app/enquire.dart';
import 'package:seatoo_app/screens/book_screen.dart';
import 'package:seatoo_app/screens/cart_screen.dart';
import 'package:seatoo_app/screens/item_detail_screen.dart';
import 'package:seatoo_app/ui.dart';

import 'fake_api.dart';

/// GL-1 (verified ratings only), GL-2 (only `bookable` items can be paid for), GL-3 (no points redemption,
/// no bundle upsell the cart can't get).
void main() {
  Future<AppState> pumpScreen(WidgetTester tester, FakeApi fake, Widget screen, {User? user}) async {
    FlutterSecureStorage.setMockInitialValues({});
    tester.view.physicalSize = const Size(1080, 4800);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    final state =
        AppState(
            api: SeatooApi(baseUrl: 'http://fake', httpClient: fake.client),
          )
          ..thai = false
          ..user = user;
    await tester.pumpWidget(
      AppScope(
        state: state,
        child: MaterialApp(theme: seaTheme(), scaffoldMessengerKey: seaMessenger, home: screen),
      ),
    );
    await tester.pumpAndSettle();
    return state;
  }

  CartLineDraft line(String slug, {String kind = 'transfer', int total = 6800}) => CartLineDraft(
    id: 'line-$slug',
    itemSlug: slug,
    optionId: 'std',
    kind: kind,
    title: const LText('หาดใหญ่ → หลีเป๊ะ', 'Hat Yai → Koh Lipe'),
    optionName: const LText('มาตรฐาน', 'Standard'),
    image: '/images/transfer-van-hdy.jpg',
    date: '2026-12-20',
    pax: 2,
    unit: 'person',
    lineTotalThb: total,
    perPersonThb: total ~/ 2,
    usesParkPass: false,
  );

  Future<void> fillContactAndPay(WidgetTester tester) async {
    await tester.enterText(find.widgetWithText(TextField, 'Lead traveller name *'), 'Alex Guest');
    await tester.enterText(find.widgetWithText(TextField, 'Phone / WhatsApp *'), '+66800000000');
    await tester.ensureVisible(find.byKey(const Key('cart-checkout-btn')));
    await tester.tap(find.byKey(const Key('cart-checkout-btn')));
    await tester.pumpAndSettle();
  }

  FilledButton payBtn(WidgetTester tester) => tester.widget<FilledButton>(find.byKey(const Key('cart-checkout-btn')));

  testWidgets('GL-1: catalog item with null rating shows no stars; verified rating shows', (tester) async {
    final fake = FakeApi({
      'GET /catalog': {
        'items': [
          catalogItemJson('reef-snorkel'),
          catalogItemJson('sunset-longtail', titleEn: 'Sunset Longtail', rating: 4.7, reviews: 12),
        ],
      },
    });
    await pumpApp(tester, fake);
    await tester.ensureVisible(find.byKey(const Key('catalog-reef-snorkel')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('catalog-reef-snorkel')), findsOneWidget);
    expect(find.byKey(const Key('rating-reef-snorkel')), findsNothing);
    expect(find.text('★ 4.7 (12)'), findsOneWidget);
    // No other stars anywhere (no local resort ratings, no "★ 4.9" review strip).
    expect(find.textContaining('★'), findsOneWidget);
    expect(find.textContaining('4.9'), findsNothing);
  });

  testWidgets('GL-1: item detail with null rating shows no stars', (tester) async {
    await pumpScreen(
      tester,
      FakeApi({}),
      ItemDetailScreen(item: CatalogItem.fromJson(catalogItemJson('reef-snorkel'))),
    );
    expect(find.byKey(const Key('pdp-rating')), findsNothing);
    expect(find.textContaining('★'), findsNothing);
  });

  testWidgets('GL-2: non-bookable item shows info + WhatsApp + "Booking opens soon", no add-to-cart', (tester) async {
    final app = await pumpScreen(
      tester,
      FakeApi({}),
      ItemDetailScreen(item: CatalogItem.fromJson(catalogItemJson('reef-snorkel'))),
    );
    expect(find.text('Reef Snorkel Trip'), findsOneWidget);
    expect(find.byKey(const Key('enquire-whatsapp')), findsOneWidget);
    expect(find.text(seaLabel('action.ask_whatsapp', thai: false)), findsOneWidget);
    expect(find.text('Booking opens soon'), findsOneWidget);
    expect(find.text('Guide price'), findsOneWidget);
    expect(find.byKey(const Key('pdp-book-btn')), findsNothing);
    expect(find.text('Add to Cart'), findsNothing);
    expect(app.cart, isEmpty);

    // WhatsApp link: SEATOO support with the item title prefilled.
    final uri = seatooWhatsAppUri('Hi SEATOO, I’d like to ask about "Reef Snorkel Trip".');
    expect(uri.host, 'wa.me');
    expect(uri.path, '/66923905464');
    expect(uri.queryParameters['text'], contains('Reef Snorkel Trip'));

    await app.setThai(true);
    await tester.pumpAndSettle();
    expect(find.text('สอบถามทาง WhatsApp'), findsOneWidget);
    expect(find.text('เปิดจองเร็วๆ นี้'), findsOneWidget);
  });

  testWidgets('R-1: the core transfer\'s primary CTA opens BookScreen and never adds to the cart', (tester) async {
    final app = await pumpScreen(tester, FakeApi({}), ItemDetailScreen(item: CatalogItem.fromJson(coreTransferJson())));
    expect(find.byKey(const Key('enquire-whatsapp')), findsNothing);
    expect(find.text('Add to Cart'), findsNothing);
    expect(find.text(seaLabel('action.book_now', thai: false)), findsOneWidget);
    await tester.tap(find.byKey(const Key('pdp-book-btn')));
    await tester.pumpAndSettle();
    expect(find.byType(BookScreen), findsOneWidget);
    expect(app.cart, isEmpty);
  });

  testWidgets('R-1: another transfer (not the core route) is enquire-only, no cart', (tester) async {
    final app = await pumpScreen(
      tester,
      FakeApi({}),
      ItemDetailScreen(
        item: CatalogItem.fromJson(
          catalogItemJson('lipe-langkawi-ferry', kind: 'transfer', titleEn: 'Ferry to Langkawi', bookable: true),
        ),
      ),
    );
    expect(find.byKey(const Key('enquire-whatsapp')), findsOneWidget);
    expect(find.byKey(const Key('pdp-book-btn')), findsNothing);
    expect(app.cart, isEmpty);
  });

  test('R-1: addToCart refuses transfer lines', () {
    final app = AppState()
      ..noteCatalog([CatalogItem.fromJson(coreTransferJson())])
      ..addToCart(line('hdy-lipe-roundtrip'));
    expect(app.cart, isEmpty);
  });

  testWidgets('R-1: an old transfer line shows "book on the booking screen" and is never sent to createOrder', (
    tester,
  ) async {
    final fake = FakeApi({
      'POST /orders': (dynamic _) => (500, {'error': 'server_error'}),
    });
    final app = await pumpScreen(tester, fake, const CartScreen());
    app
      ..noteCatalog([
        CatalogItem.fromJson(coreTransferJson()),
        CatalogItem.fromJson(catalogItemJson('reef-snorkel', bookable: true)),
      ])
      // An old cart from before R-1 (set directly — addToCart refuses transfers now).
      ..cart = [line('hdy-lipe-roundtrip'), line('reef-snorkel', kind: 'activity', total: 1900)]
      ..notifyListeners();
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('cart-booking-flow-line-hdy-lipe-roundtrip')), findsOneWidget);
    expect(find.text(seaErrorText('use_booking_flow', thai: false)), findsOneWidget);
    expect(find.byKey(const Key('cart-open-book-line-hdy-lipe-roundtrip')), findsOneWidget);
    // The transfer is neither paid here nor counted; the activity alone can be paid for.
    expect(find.byKey(const Key('cart-not-bookable')), findsNothing);
    expect(payBtn(tester).onPressed, isNotNull);
    expect(find.textContaining('Pay ฿1,900'), findsOneWidget);

    await fillContactAndPay(tester);
    final body = jsonDecode(fake.last('POST', '/orders')!.body) as Map<String, dynamic>;
    final slugs = [for (final i in body['items'] as List) (i as Map)['itemSlug']];
    expect(slugs, ['reef-snorkel']);

    // "Open the booking screen" goes to the flight-based BookScreen.
    await tester.ensureVisible(find.byKey(const Key('cart-open-book-line-hdy-lipe-roundtrip')));
    await tester.tap(find.byKey(const Key('cart-open-book-line-hdy-lipe-roundtrip')));
    await tester.pumpAndSettle();
    expect(find.byType(BookScreen), findsOneWidget);
  });

  testWidgets('R-1: a cart with only an old transfer line has no pay button', (tester) async {
    final fake = FakeApi({});
    final app = await pumpScreen(tester, fake, const CartScreen());
    app
      ..noteCatalog([CatalogItem.fromJson(coreTransferJson())])
      ..cart = [line('hdy-lipe-roundtrip')]
      ..notifyListeners();
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('cart-open-book-line-hdy-lipe-roundtrip')), findsOneWidget);
    expect(find.byKey(const Key('cart-checkout-btn')), findsNothing);
    expect(find.byKey(const Key('cart-not-bookable')), findsNothing);
    expect(fake.last('POST', '/orders'), isNull);
  });

  testWidgets('R-1: 409 use_booking_flow shows the shared error and moves the named line to the booking screen', (
    tester,
  ) async {
    final fake = FakeApi({
      'POST /orders': (dynamic _) => (
        409,
        {
          'error': 'use_booking_flow',
          'notBookable': ['lipe-pier-van'],
        },
      ),
    });
    final app = await pumpScreen(tester, fake, const CartScreen());
    app
      // Stale local view: the server now treats this line as a transfer.
      ..noteCatalog([CatalogItem.fromJson(catalogItemJson('lipe-pier-van', bookable: true))])
      ..addToCart(line('lipe-pier-van', kind: 'activity', total: 1200));
    await tester.pumpAndSettle();

    await fillContactAndPay(tester);

    expect(find.widgetWithText(SnackBar, seaErrorText('use_booking_flow', thai: false)), findsOneWidget);
    expect(find.byKey(const Key('cart-open-book-line-lipe-pier-van')), findsOneWidget);
    expect(app.cartOrderLines, isEmpty);
    expect(find.byKey(const Key('cart-checkout-btn')), findsNothing);
  });

  testWidgets('GL-2: a non-bookable cart line can\'t be paid for', (tester) async {
    final fake = FakeApi({});
    final app = await pumpScreen(tester, fake, const CartScreen());
    app
      ..noteCatalog([CatalogItem.fromJson(catalogItemJson('reef-snorkel'))])
      ..addToCart(line('reef-snorkel', kind: 'activity', total: 1900));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('cart-not-bookable')), findsOneWidget);
    expect(find.byKey(const Key('cart-ask-whatsapp')), findsOneWidget);
    expect(find.textContaining('Booking opens soon'), findsOneWidget);
    final pay = tester.widget<FilledButton>(find.byKey(const Key('cart-checkout-btn')));
    expect(pay.onPressed, isNull);

    // Removing it clears the cart; nothing was ever sent.
    await tester.tap(find.byKey(const Key('cart-remove-line-reef-snorkel')));
    await tester.pumpAndSettle();
    expect(app.cart, isEmpty);
    expect(fake.last('POST', '/orders'), isNull);
  });

  testWidgets('GL-2: 409 item_not_bookable marks exactly the lines the server names', (tester) async {
    final fake = FakeApi({
      'POST /orders': (dynamic _) => (
        409,
        {
          'error': 'item_not_bookable',
          'notBookable': ['reef-snorkel'],
        },
      ),
    });
    final app = await pumpScreen(tester, fake, const CartScreen());
    app
      // Stale local view: the app thinks both can be paid for; the server disagrees about one.
      ..noteCatalog([
        CatalogItem.fromJson(catalogItemJson('sunset-longtail', bookable: true)),
        CatalogItem.fromJson(catalogItemJson('reef-snorkel', bookable: true)),
      ])
      ..addToCart(line('sunset-longtail', kind: 'activity', total: 2400))
      ..addToCart(line('reef-snorkel', kind: 'activity', total: 1900));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('cart-not-bookable')), findsNothing);

    await fillContactAndPay(tester);

    final body = jsonDecode(fake.last('POST', '/orders')!.body) as Map<String, dynamic>;
    expect(body.containsKey('redeemPoints'), isFalse);
    expect(find.widgetWithText(SnackBar, seaErrorText('item_not_bookable', thai: false)), findsOneWidget);
    expect(find.byKey(const Key('cart-not-bookable')), findsOneWidget);
    expect(find.text(seaLabel('action.ask_whatsapp', thai: false)), findsOneWidget);
    // Only the named line is marked.
    expect(
      find.descendant(
        of: find.byKey(const Key('cart-line-line-reef-snorkel')),
        matching: find.textContaining('Booking opens soon'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: find.byKey(const Key('cart-line-line-sunset-longtail')),
        matching: find.textContaining('Booking opens soon'),
      ),
      findsNothing,
    );
    expect(payBtn(tester).onPressed, isNull);

    // Remove the named line → the other activity alone can be paid for again.
    await tester.tap(find.byKey(const Key('cart-remove-line-reef-snorkel')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('cart-not-bookable')), findsNothing);
    expect(payBtn(tester).onPressed, isNotNull);
  });

  testWidgets('GL-2: 409 item_not_bookable without slugs blocks the whole cart', (tester) async {
    final fake = FakeApi({
      'POST /orders': (dynamic _) => (409, {'error': 'item_not_bookable'}),
    });
    final app = await pumpScreen(tester, fake, const CartScreen());
    app
      ..noteCatalog([CatalogItem.fromJson(catalogItemJson('reef-snorkel', bookable: true))])
      ..addToCart(line('reef-snorkel', kind: 'activity', total: 1900));
    await tester.pumpAndSettle();

    await fillContactAndPay(tester);

    expect(find.widgetWithText(SnackBar, notBookableText(app)), findsOneWidget);
    expect(find.byKey(const Key('cart-not-bookable')), findsOneWidget);
    expect(payBtn(tester).onPressed, isNull);
  });

  testWidgets('GL-3: no points redemption control; balance still shown; no bundle line or upsell', (tester) async {
    final user = User.fromJson({'id': 'u1', 'phone': '+66800000000', 'name': 'Alex Guest', 'points': 800});
    final app = await pumpScreen(tester, FakeApi({}), const CartScreen(), user: user);

    // Empty cart: no "unlock up to 8%" upsell.
    expect(find.textContaining('8%'), findsNothing);
    expect(find.textContaining('Bundle'), findsNothing);

    app
      ..noteCatalog([CatalogItem.fromJson(catalogItemJson('reef-snorkel', bookable: true))])
      ..addToCart(line('reef-snorkel', kind: 'activity', total: 1900));
    await tester.pumpAndSettle();

    expect(find.byType(CheckboxListTile), findsNothing);
    expect(find.byType(Checkbox), findsNothing);
    expect(find.textContaining('Redeem'), findsNothing);
    expect(find.byKey(const Key('cart-points-balance')), findsOneWidget);
    expect(find.textContaining('800 pts'), findsOneWidget);
    expect(find.textContaining('Points earned'), findsOneWidget);
    // One-kind cart: the bundle discount can't apply, so there is no bundle line.
    expect(app.cartBundleDiscount, 0);
    expect(find.textContaining('Bundle'), findsNothing);
    expect(find.textContaining('Pay ฿1,900'), findsOneWidget);
  });

  test('GL-3 / R-1: an old transfer line is not part of the order total or the bundle estimate', () {
    final app = AppState()..cart = [line('hdy-lipe-roundtrip'), line('beach-stay', kind: 'stay', total: 9600)];
    expect(app.cartOrderLines.map((l) => l.itemSlug), ['beach-stay']);
    expect(app.cartBundleRate, 0);
    expect(app.cartTotal, 9600);

    app.addToCart(line('reef-snorkel', kind: 'activity', total: 1900));
    expect(app.cartBundleRate, 0.05);
    expect(app.cartBundleDiscount, 580); // 5% of ฿11,500, rounded to ฿10
    expect(app.cartTotal, 9600 + 1900 - 580);
  });
}
