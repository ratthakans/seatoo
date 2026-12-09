import 'dart:io';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_app/app_state.dart';
import 'package:seatoo_app/screens/item_detail_screen.dart';
import 'package:seatoo_app/ui.dart';

import 'fake_api.dart';

/// R-9 (claims match the terms), R-10 (no unsigned resorts / prices / add-ons, no duplicate or borrowed photos).
void main() {
  testWidgets('R-10: catalog failure shows error + retry + WhatsApp, never bundled resorts or experiences', (
    tester,
  ) async {
    var online = false;
    final fake = FakeApi({
      'GET /catalog': (dynamic _) => online
          ? {
              'items': [catalogItemJson('reef-snorkel', bookable: true)],
            }
          : 'NETWORK',
    });
    await pumpApp(tester, fake);

    expect(find.byKey(const Key('catalog-error')), findsOneWidget);
    expect(find.text(seaErrorText('network', thai: false)), findsOneWidget);
    expect(find.byKey(const Key('catalog-retry')), findsOneWidget);
    expect(find.byKey(const Key('catalog-ask-whatsapp')), findsOneWidget);
    for (final name in ['Idyllic', 'Akira', 'Mali Resort', 'Castaway', '4-Island Snorkel', 'Sunset Longtail']) {
      expect(find.textContaining(name), findsNothing, reason: name);
    }
    // The core transfer is still offered through the booking screen.
    expect(find.byKey(const Key('pkg-flagship')), findsOneWidget);

    online = true;
    await tester.ensureVisible(find.byKey(const Key('catalog-retry')));
    await tester.tap(find.byKey(const Key('catalog-retry')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('catalog-error')), findsNothing);
    expect(find.byKey(const Key('catalog-reef-snorkel')), findsOneWidget);
  });

  testWidgets('R-9: Explore shows no licence, 100%, VIP, Fast-Track or insurance claims', (tester) async {
    await pumpApp(
      tester,
      FakeApi({
        'GET /catalog': {
          'items': [coreTransferJson()],
        },
      }),
    );
    for (final claim in ['TAT', '100%', 'VIP', 'Fast-Track', 'peace of mind', 'covered']) {
      expect(find.textContaining(claim), findsNothing, reason: claim);
    }
    expect(find.textContaining('eligible flights'), findsWidgets);
  });

  testWidgets('R-9: Thai Explore has no ททท. / ประกัน (insurance) / 100%', (tester) async {
    await pumpApp(tester, FakeApi({}), thai: true);
    for (final claim in ['ททท', 'ประกันตก', '100%', 'VIP', 'คุ้มครอง']) {
      expect(find.textContaining(claim), findsNothing, reason: claim);
    }
  });

  test('R-9 / R-10: banned claims and removed stand-ins are gone from the app source', () {
    const banned = [
      'TAT Licensed',
      'ททท',
      'VIP',
      'Fast-Track',
      'skip the ticket line',
      '(Mind)',
      'มายด์',
      'ประกันตกรอบเรือ',
      'Missed-boat hotel',
      'overnight covered',
      'rebooking covered',
      '100%',
      'seatooResortBundles',
      'seatooExperiences',
      'Add-ons',
      // W6 / W5 copy rules (the guarantee name comes only from `seaLabel('guarantee.name')`).
      'Seamless',
      'seamless',
      'Cashless',
      'Pier Host',
      'Concierge',
      'Auto-Dispatch',
      'meets you at arrivals',
      'insurance',
      'ประกันภัย',
      '≥48',
      '฿3,400',
      // W6-API: the room cap and the park name come only from `route.offer`.
      '฿1,500',
      'Tarutao National Park',
    ];
    final files = Directory('lib').listSync(recursive: true).whereType<File>().where((f) => f.path.endsWith('.dart'));
    for (final f in files) {
      final src = f.readAsStringSync();
      for (final b in banned) {
        expect(src.contains(b), isFalse, reason: '${f.path} still contains "$b"');
      }
    }
  });

  test('R-10: no two bundled photos are the same file', () {
    final seen = <String, String>{};
    for (final f in Directory('assets/images').listSync().whereType<File>()) {
      final bytes = f.readAsBytesSync();
      final key = '${bytes.length}:${bytes.take(64).join(',')}:${bytes.skip(bytes.length ~/ 2).take(64).join(',')}';
      expect(seen[key], isNull, reason: '${f.path} duplicates ${seen[key]}');
      seen[key] = f.path;
    }
  });

  test('R-10: unknown or removed catalog photos map to no asset; mapped ones exist', () {
    for (final gone in [
      '/images/dest-koh-kood.jpg',
      '/images/dest-koh-lanta.jpg',
      '/images/stay-mali.jpg',
      // byte copies of the Koh Kood / Koh Lanta photos, not photos of those resorts (R-10, same as the website)
      '/images/stay-akira.jpg',
      '/images/stay-castaway.jpg',
      '/images/gear-snorkel.jpg',
      '/images/nowhere.jpg',
    ]) {
      expect(catalogAssetPath(gone), isNull, reason: gone);
    }
    for (final p in ['/images/dest-koh-lipe.jpg', '/images/exp-snorkel.jpg', '/images/stay-irene.jpg']) {
      final asset = catalogAssetPath(p);
      expect(asset, isNotNull, reason: p);
      expect(File(asset!).existsSync(), isTrue, reason: asset);
    }
  });

  testWidgets('R-10: an unknown photo draws the neutral placeholder, not Koh Lipe', (tester) async {
    FlutterSecureStorage.setMockInitialValues({});
    final state = AppState(
      api: SeatooApi(baseUrl: 'http://fake', httpClient: FakeApi({}).client),
    )..thai = false;
    final json = catalogItemJson('reef-snorkel')..['image'] = '/images/unknown.jpg';
    await tester.pumpWidget(
      AppScope(
        state: state,
        child: MaterialApp(
          theme: seaTheme(),
          home: ItemDetailScreen(item: CatalogItem.fromJson(json)),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('catalog-photo-neutral')), findsOneWidget);
    expect(find.byType(Image), findsNothing);
  });

  group('W6: no banned words in the text guests see (EN + TH)', () {
    const banned = [
      'Seamless',
      'Cashless',
      'ไร้เงินสด',
      'VIP',
      '100%',
      'Pier Host',
      'Concierge',
      'Auto-Dispatch',
      'Host meets you',
      'meets you at arrivals',
      'insurance',
      'ประกันภัย',
      'Best seller',
    ];

    /// Every piece of text on screen, minus the guarantee's official name (a design token).
    List<String> shown(WidgetTester tester) => tester
        .widgetList<RichText>(find.byType(RichText))
        .map((r) => r.text.toPlainText())
        .map(
          (t) => t
              .replaceAll(seaLabel('guarantee.name', thai: false), '')
              .replaceAll(seaLabel('guarantee.name', thai: true), ''),
        )
        .toList();

    void expectClean(WidgetTester tester, String where) {
      for (final text in shown(tester)) {
        for (final b in banned) {
          expect(text.toLowerCase().contains(b.toLowerCase()), isFalse, reason: '$where shows "$b": $text');
        }
      }
    }

    for (final thai in [false, true]) {
      testWidgets('Explore: live, soon and info islands (${thai ? 'TH' : 'EN'})', (tester) async {
        final fake = FakeApi({
          'GET /catalog': {
            'items': [coreTransferJson(), catalogItemJson('reef-snorkel')],
          },
        });
        final app = await pumpApp(tester, fake, thai: thai);
        expectClean(tester, 'Explore Koh Lipe');
        // The guarantee name shown is the token, never typed by hand.
        expect(find.textContaining(seaLabel('guarantee.name', thai: thai)), findsWidgets);
        for (final id in ['tao', 'chang']) {
          await tester.scrollUntilVisible(
            find.byKey(Key('island-$id')),
            200,
            scrollable: find.byType(Scrollable).at(1),
          );
          await tester.tap(find.byKey(Key('island-$id')));
          await tester.pumpAndSettle();
          expectClean(tester, 'Explore $id');
        }
        await tester.tap(find.text(app.t('My Trips', 'ทริปของฉัน')));
        await tester.pumpAndSettle();
        expectClean(tester, 'My Trips');
        await tester.tap(find.text(app.t('Sea Guide', 'คู่มือทะเล')));
        await tester.pumpAndSettle();
        expectClean(tester, 'Sea Guide');
      });

      testWidgets('Trip screen: pending, confirmed with driver + guarantee (${thai ? 'TH' : 'EN'})', (tester) async {
        final fake = FakeApi({
          'GET /bookings/ST-PEND00001': {
            'booking': {...bookingJson('ST-PEND00001', status: 'pending_payment'), 'holdSecondsLeft': 600},
            'access': 'owner',
          },
          'GET /bookings/ST-CONF00001': {
            'booking': {
              ...bookingJson('ST-CONF00001'),
              'dispatch': {
                'driverName': 'Somchai',
                'vanPlate': 'กข 1234',
                'vanTime': '08:30',
                'pickupPoint': 'Gate 4',
                'status': 'assigned',
              },
            },
            'guarantee': {'status': 'overnight_provided', 'newBoat': '09:30', 'newBoatDate': '2026-12-13'},
            'access': 'public',
          },
        });
        final app = await pumpApp(tester, fake, thai: thai);
        await tester.tap(find.text(app.t('My Trips', 'ทริปของฉัน')));
        await tester.pumpAndSettle();
        for (final code in ['ST-PEND00001', 'ST-CONF00001']) {
          await tester.enterText(find.byKey(const Key('find-code')), code);
          await tester.pump();
          await tester.tap(find.byKey(const Key('find-btn')));
          await tester.pump(const Duration(milliseconds: 500));
          await tester.pump(const Duration(milliseconds: 500));
          expect(find.widgetWithText(AppBar, code), findsOneWidget);
          expect(find.byKey(Key(code == 'ST-PEND00001' ? 'hold-countdown' : 'dispatch-card')), findsOneWidget);
          expectClean(tester, code);
          await tester.pageBack();
          await tester.pumpAndSettle();
        }
      });
    }
  });
}
