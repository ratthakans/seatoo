import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_partner/app_state.dart';
import 'package:seatoo_partner/screens/login_screen.dart';
import 'package:seatoo_partner/ui.dart';

import 'fake_api.dart';

Future<AppState> _pumpLogin(WidgetTester tester, {required bool showApiUrl}) async {
  final state = AppState(api: FakeServer({}).api);
  await tester.pumpWidget(
    AppScope(
      state: state,
      child: MaterialApp(
        theme: seatooTheme(),
        home: LoginScreen(showApiUrl: showApiUrl),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return state;
}

void main() {
  testWidgets('Release login screen never shows the API base URL', (tester) async {
    resetDevice();
    final state = await _pumpLogin(tester, showApiUrl: false);
    expect(find.byKey(const Key('api-base-url')), findsNothing);
    expect(find.text(apiBaseUrl), findsNothing);
    await closeApp(tester, state);
  });

  testWidgets('Debug login screen shows the API base URL', (tester) async {
    resetDevice();
    final state = await _pumpLogin(tester, showApiUrl: true);
    expect(find.text(apiBaseUrl), findsOneWidget);
    await closeApp(tester, state);
  });

  testWidgets('Navy login and navy app bars use light status-bar icons', (tester) async {
    resetDevice();
    final state = await _pumpLogin(tester, showApiUrl: false);
    final region = tester.widget<AnnotatedRegion<SystemUiOverlayStyle>>(
      find.byWidgetPredicate(
        (w) => w is AnnotatedRegion<SystemUiOverlayStyle> && w.value == SystemUiOverlayStyle.light,
      ),
    );
    expect(region.value.statusBarBrightness, Brightness.dark); // iOS: dark background → light content
    expect(seatooTheme().appBarTheme.systemOverlayStyle, SystemUiOverlayStyle.light);
    await closeApp(tester, state);
  });
}
