import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_partner/host_cache.dart';

Map<String, dynamic> _page(String date) => {
  'rows': [
    {
      'booking': {
        'code': 'ST-1',
        'status': 'confirmed',
        'contact': {'name': 'Alice', 'phone': '0899999999', 'whatsapp': '+66899999999'},
        'passengers': [
          {'fullName': 'Alice A', 'idNumber': '••••1234', 'nationality': 'TH'},
        ],
        'date': date,
        'flight': {'code': 'FD3102', 'scheduledArrival': '08:05'},
        'boat': '13:30',
        'cutoff': '09:15',
        'returnDate': '2026-12-12',
        'quote': {'pax': 1, 'total': 3400},
        'checkIn': {
          'pier': {'at': '2026-12-09T05:00:00Z', 'by': 'Host'},
        },
        'dispatch': {
          'driverName': 'D',
          'vanPlate': 'X 1',
          'vanTime': '08:45',
          'pickupPoint': 'Gate 4',
          'status': 'picked_up',
        },
      },
      'trip': {
        'boat': '13:30',
        'date': date,
        'guarantee': {'id': 'g1', 'status': 'at_risk', 'cause': 'flight_delay'},
      },
    },
  ],
  'summary': {'bookings': 1, 'pax': 1, 'lateRefunds': 0},
};

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('round-trips the Host list without ID numbers or prices', () async {
    final cache = HostCache(const FlutterSecureStorage(), today: () => '2026-12-09');
    await cache.save('2026-12-09', OpsBookingsPage.fromJson(_page('2026-12-09')), at: DateTime.utc(2026, 12, 9, 1));
    final raw = await const FlutterSecureStorage().read(key: 'host_days_cache');
    expect(raw, isNot(contains('1234')));
    expect(raw, isNot(contains('3400')));

    final day = (await cache.load('2026-12-09'))!;
    final b = day.page.rows.single.booking;
    expect(b.contactName, 'Alice');
    expect(b.whatsapp, '+66899999999');
    expect(b.passengers.single.fullName, 'Alice A');
    expect(b.checkIn[CheckInPoint.pier]?.by, 'Host');
    expect(b.dispatch?.status, 'picked_up');
    expect(day.page.rows.single.trip.guarantee?.status, 'at_risk');
    expect(day.savedAt.toUtc(), DateTime.utc(2026, 12, 9, 1));
  });

  test('keeps only today and tomorrow', () async {
    var today = '2026-12-09';
    final cache = HostCache(const FlutterSecureStorage(), today: () => today);
    await cache.save('2026-12-09', OpsBookingsPage.fromJson(_page('2026-12-09')));
    await cache.save('2026-12-10', OpsBookingsPage.fromJson(_page('2026-12-10')));
    await cache.save('2026-12-12', OpsBookingsPage.fromJson(_page('2026-12-12'))); // not kept
    expect(await cache.load('2026-12-10'), isNotNull);
    expect(await cache.load('2026-12-12'), isNull);

    today = '2026-12-10';
    await cache.save('2026-12-11', OpsBookingsPage.fromJson(_page('2026-12-11')));
    expect(await cache.load('2026-12-09'), isNull);
    final raw = await const FlutterSecureStorage().read(key: 'host_days_cache');
    expect(raw, isNot(contains('2026-12-09"')));
  });
}
