import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_app/app_state.dart';
import 'package:seatoo_app/screens/home_screen.dart';
import 'package:seatoo_app/ui.dart';

GuestBooking _b(String status, {String? reason}) => GuestBooking.fromJson({
  'code': 'ST-1',
  'status': status,
  'cancelReason': ?reason,
  'contact': {'name': 'A', 'phone': '08'},
  'passengers': [],
  'date': '2026-12-04',
  'flight': {'code': 'FD3102', 'scheduledArrival': '08:05'},
  'boat': '13:30',
  'cutoff': '09:15',
  'returnDate': '2026-12-07',
  'quote': {'pax': 1, 'total': 3400},
});

void main() {
  testWidgets('theme uses the brand font family (D-5)', (tester) async {
    final theme = seaTheme();
    expect(theme.textTheme.bodyMedium?.fontFamily, SeaFonts.themeFamily);
    expect(theme.textTheme.bodyMedium?.fontFamilyFallback, SeaFonts.themeFallback);
    await tester.pumpWidget(
      MaterialApp(
        theme: theme,
        home: const Scaffold(body: Text('Hi')),
      ),
    );
    expect(DefaultTextStyle.of(tester.element(find.text('Hi'))).style.fontFamily, SeaFonts.themeFamily);
    expect(SeaType.style(SeaType.body).fontSize, 16);
  });

  test('bangkokToday is UTC+7', () {
    expect(bangkokToday(DateTime.utc(2026, 12, 3, 18, 0)), '2026-12-04');
  });

  test('isoOf pads month/day', () {
    expect(isoOf(DateTime(2027, 1, 5)), '2027-01-05');
  });

  test('status labels: expired hold vs cancelled', () {
    final s = AppState()..thai = false;
    expect(statusOf(_b('pending_payment'), s).$1, 'Pay to confirm');
    expect(statusOf(_b('cancelled', reason: 'payment_timeout'), s).$1, 'Expired');
    expect(statusOf(_b('cancelled', reason: 'ops'), s).$1, 'Cancelled');
  });

  test('every booking error code uses the shared token text (EN and TH)', () {
    const codes = [
      'lands_after_cutoff',
      'unknown_flight',
      'flight_quota_full',
      'date_in_past',
      'return_before_outbound',
      'invalid_contact',
      'invalid_passengers',
      'pdpa_required',
      'not_payable',
    ];
    for (final thai in [false, true]) {
      final s = AppState()..thai = thai;
      for (final code in codes) {
        final text = errorText(ApiException(400, code), s);
        expect(text, seaErrorText(code, thai: thai), reason: code);
        expect(text, isNot(seaErrorText('unknown', thai: thai)), reason: '$code has its own token');
      }
      expect(errorText(const ApiException(0, 'network'), s), seaLabel('error.network', thai: thai));
    }
  });
}
