import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_app/app_state.dart';
import 'package:seatoo_app/screens/trip_info.dart';
import 'package:seatoo_app/ui.dart';

import 'flows/fake_api.dart';

/// Pumps [child] alone with an [AppState] backed by [fake].
Future<void> _pump(WidgetTester tester, FakeApi fake, Widget child, {bool thai = false}) async {
  await initializeDateFormatting('en');
  await initializeDateFormatting('th');
  FlutterSecureStorage.setMockInitialValues({});
  final state = AppState(
    api: SeatooApi(baseUrl: 'http://fake', httpClient: fake.client),
  )..thai = thai;
  await tester.pumpWidget(
    AppScope(
      state: state,
      child: MaterialApp(
        theme: seaTheme(),
        home: Scaffold(body: SingleChildScrollView(child: child)),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('SeaCard: season badge + wave levels use shared words and tones', (tester) async {
    final fake = FakeApi({
      'GET /sea': {
        'season': 'shoulder',
        'days': [
          {'date': '2026-12-12', 'waveHeightMaxM': 2.3, 'level': 'rough'},
        ],
      },
    });
    await _pump(tester, fake, const SeaCard());

    final season = tester.widget<Pill>(find.byKey(const Key('season')));
    expect(season.text, seaLabel('season.shoulder', thai: false));
    expect(season.color, seaTone('season', 'shoulder'));
    final day = find.byKey(const Key('sea-2026-12-12'));
    final pill = tester.widget<Pill>(find.descendant(of: day, matching: find.byType(Pill)));
    expect(pill.text, seaLabel('sea.rough', thai: false));
    expect(pill.color, seaTone('sea', 'rough'));
    expect(find.text('2.3 m'), findsOneWidget);
    expect(find.byKey(const Key('sea-disclaimer')), findsOneWidget);
  });

  testWidgets('SeaCard: hidden when the call fails', (tester) async {
    await _pump(tester, FakeApi({'GET /sea': 'NETWORK'}), const SeaCard());
    expect(find.byKey(const Key('sea-card')), findsNothing);
  });

  testWidgets('IslandGuide: 4 topics with articles in EN; nothing when sections are empty', (tester) async {
    await _pump(tester, FakeApi({'GET /island-guide': guideJson()}), const IslandGuide());
    expect(find.byKey(const Key('island-guide')), findsOneWidget);
    expect(find.byType(ListTile), findsNWidgets(8)); // 4 headers + 4 articles
    expect(find.text('Food guide'), findsOneWidget);

    await _pump(
      tester,
      FakeApi({
        'GET /island-guide': {'sections': []},
      }),
      const IslandGuide(key: Key('again')),
    );
    expect(find.byKey(const Key('island-guide')), findsNothing);
  });

  testWidgets('IslandGuide: Thai titles', (tester) async {
    await _pump(tester, FakeApi({'GET /island-guide': guideJson()}), const IslandGuide(), thai: true);
    expect(find.text('อาหาร'), findsOneWidget);
    expect(find.text('คู่มืออาหาร'), findsOneWidget);
  });
}
