import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_partner/ui.dart';

import 'fake_api.dart';

void main() {
  testWidgets('Driver is sent to the trip link: no runs list, no step buttons (owner 2026-12-09)', (tester) async {
    resetDevice(token: 'drv-token');
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('driver', name: 'เอกชัย')},
    });
    final state = await launchApp(tester, server);

    expect(find.byKey(const Key('driver-link')), findsOneWidget);
    expect(find.text(seaErrorText('use_driver_link', thai: true)), findsOneWidget);
    expect(find.textContaining('LINE'), findsOneWidget);
    expect(server.calls('GET', '/driver/runs'), isEmpty);
    expect(find.textContaining('Gate 4 รอรับ'), findsNothing);

    // English too.
    await tester.tap(find.text('EN'));
    await tester.pumpAndSettle();
    expect(find.text(seaErrorText('use_driver_link', thai: false)), findsOneWidget);

    await closeApp(tester, state);
  });

  testWidgets('A role the app does not know gets "no access", not the driver screen', (tester) async {
    resetDevice(token: 'op-token');
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('operator', name: 'Dive Shop')},
    });
    final state = await launchApp(tester, server);

    expect(state.user, isNotNull);
    expect(find.byKey(const Key('no-access')), findsOneWidget);
    expect(find.byKey(const Key('driver-link')), findsNothing);
    expect(find.text(seaErrorText('forbidden', thai: true)), findsOneWidget);

    await closeApp(tester, state);
  });

  testWidgets('Login screen no longer advertises Sea Operator or driver tools', (tester) async {
    resetDevice();
    final state = await launchApp(tester, FakeServer({}));
    expect(find.text('ผู้ประกอบการเรือ/ดำน้ำ'), findsNothing);
    expect(find.text('Sea Operator'), findsNothing);
    expect(find.text('คนขับ Gate 4'), findsNothing);
    await closeApp(tester, state);
  });
}
