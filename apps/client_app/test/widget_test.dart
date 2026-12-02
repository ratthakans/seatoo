import 'package:flutter_test/flutter_test.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_app/app_state.dart';
import 'package:seatoo_app/screens/home_screen.dart';
import 'package:seatoo_app/ui.dart';

GuestBooking _b(String status, {String? reason}) => GuestBooking.fromJson({
      'code': 'ST-1', 'status': status, 'cancelReason': ?reason,
      'contact': {'name': 'A', 'phone': '08'}, 'passengers': [], 'date': '2026-12-04',
      'flight': {'code': 'FD3102', 'scheduledArrival': '08:05'}, 'boat': '13:30', 'cutoff': '09:15',
      'returnDate': '2026-12-07', 'quote': {'pax': 1, 'total': 3400},
    });

void main() {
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

  test('error text covers quota and cutoff in both languages', () {
    final s = AppState()..thai = true;
    expect(errorText(const ApiException(409, 'flight_quota_full'), s), contains('เต็ม'));
    s.thai = false;
    expect(errorText(const ApiException(400, 'lands_after_cutoff'), s), contains('too late'));
  });
}
