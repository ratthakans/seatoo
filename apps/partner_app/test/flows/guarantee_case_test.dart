import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart' show guaranteeStatuses;
import 'package:seatoo_partner/ui.dart';

import 'fake_api.dart';

void main() {
  testWidgets('guarantee case shows only the actions the server allows', (tester) async {
    resetDevice(token: 'tok-host');
    var status = 'at_risk';
    var next = ['rebooked', 'overnight_provided'];
    Map<String, dynamic>? patched;
    Map<String, dynamic> caseJson() => {
      'id': 'GC-1',
      'bookingCode': 'ST-A1',
      'cause': 'flight_delay',
      'status': status,
      'flightCode': 'FD3102',
      'scheduledArrival': '08:05',
      'revisedArrival': '10:40',
      'originalBoat': '13:30',
      'costAbsorbed': 0,
      'updatedAt': '2026-12-04T05:00:00Z',
      'notes': <Object>[],
      'next': next,
      'booking': bookingJson('ST-A1', date: bangkokToday(), name: 'Alice'),
    };
    final server = FakeServer({
      'GET /me': (_, _) => {'user': userJson('pier')},
      'GET /ops/bookings': (_, _) => {'rows': <Object>[], 'summary': <String, Object>{}},
      'GET /ops/guarantee-cases': (_, _) => {
        'cases': [caseJson()],
      },
      'PATCH /ops/guarantee-cases/GC-1': (_, body) {
        patched = body;
        status = body['status'] as String;
        next = ['resolved'];
        final c = caseJson()..remove('next');
        return {'case': c, 'next': next};
      },
    });
    final state = await launchApp(tester, server);

    await tester.tap(find.text('เคส Guarantee').last);
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('case-GC-1')), findsOneWidget);
    expect(find.text(guaranteeLabel('at_risk')), findsOneWidget); // token status word
    expect(find.text(seaLabel('cause.flight_delay', thai: true)), findsOneWidget);
    expect(find.text(seaLabel('case.to.rebooked', thai: true)), findsOneWidget);

    void expectActions(List<String> allowed) {
      for (final s in guaranteeStatuses) {
        expect(
          find.byKey(Key('action-GC-1-$s')),
          allowed.contains(s) ? findsOneWidget : findsNothing,
          reason: 'action $s',
        );
      }
    }

    expectActions(['rebooked', 'overnight_provided']);

    // Rebook onto the next boat.
    await tester.tap(find.byKey(const Key('action-GC-1-rebooked')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('09:30'));
    await tester.pump();
    await tester.ensureVisible(find.byKey(const Key('confirm-action')));
    await tester.tap(find.byKey(const Key('confirm-action')));
    await tester.pumpAndSettle();

    expect(patched?['status'], 'rebooked');
    expect(patched?['newBoat'], '09:30');
    // Missing the last 13:30 boat defaults to tomorrow's 09:30 boat.
    expect(patched?['newBoatDate'], addDaysIso(bangkokToday(), 1));

    // The list reloads and now only offers what the server says comes next.
    expect(find.text(guaranteeLabel('rebooked')), findsWidgets);
    expectActions(['resolved']);

    await closeApp(tester, state);
  });
}
