import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:test/test.dart';

void main() {
  test('verifyOtp stores token and sends Bearer afterwards', () async {
    final seen = <http.Request>[];
    final api = SeatooApi(
      baseUrl: 'http://x',
      httpClient: MockClient((req) async {
        seen.add(req);
        if (req.url.path.endsWith('/auth/verify')) {
          expect(jsonDecode(req.body)['client'], 'app');
          return http.Response(
              jsonEncode({
                'token': 'tok',
                'expiresAt': '2027-01-01T00:00:00Z',
                'user': {'id': 'u', 'phone': '1', 'name': 'H', 'role': 'pier'}
              }),
              200);
        }
        return http.Response(
            jsonEncode({
              'user': {'id': 'u', 'phone': '1', 'name': 'H', 'role': 'pier'}
            }),
            200);
      }),
    );
    final s = await api.verifyOtp('0800', '123456');
    expect(s.user.role, UserRole.pier);
    expect(s.user.isPartner, isTrue);
    await api.me();
    expect(seen.last.headers['Authorization'], 'Bearer tok');
  });

  test('error body becomes ApiException with code', () async {
    final api = SeatooApi(
        baseUrl: 'http://x', httpClient: MockClient((_) async => http.Response('{"error":"forbidden"}', 403)));
    await expectLater(
        api.opsBookings(date: '2026-12-04'), throwsA(isA<ApiException>().having((e) => e.code, 'code', 'forbidden')));
  });

  test('network failure becomes ApiException(network)', () async {
    final api = SeatooApi(baseUrl: 'http://x', httpClient: MockClient((_) async => throw http.ClientException('down')));
    await expectLater(api.me(), throwsA(isA<ApiException>().having((e) => e.isNetwork, 'isNetwork', true)));
  });

  test('parses ops booking row with check-ins and guarantee', () {
    final row = OpsBookingRow.fromJson({
      'booking': {
        'code': 'ST-1',
        'status': 'confirmed',
        'contact': {'name': 'A', 'phone': '08'},
        'passengers': [
          {'fullName': 'A', 'idNumber': '••••1234', 'nationality': 'INTL'}
        ],
        'date': '2026-12-04',
        'flight': {'code': 'FD3102', 'scheduledArrival': '08:05'},
        'boat': '13:30',
        'cutoff': '09:15',
        'returnDate': '2026-12-07',
        'quote': {'pax': 1, 'total': 3400},
        'source': {'type': 'resort', 'resortSlug': 'idyllic-concept'},
        'checkIn': {
          'pier': {'at': '2026-12-04T05:00:00Z', 'by': 'Host'}
        },
      },
      'trip': {
        'boat': '09:30',
        'date': '2026-12-05',
        'guarantee': {'id': 'GC-1', 'status': 'rebooked', 'cause': 'flight_delay'}
      },
    });
    expect(row.booking.checkIn.keys, [CheckInPoint.pier]);
    expect(row.booking.resortSlug, 'idyllic-concept');
    expect(row.trip.boat, '09:30');
    expect(row.trip.guarantee!.status, 'rebooked');
  });

  test('guarantee case reads server-provided next statuses', () {
    final c = GuaranteeCase.fromJson({
      'id': 'GC-1',
      'bookingCode': 'ST-1',
      'cause': 'flight_delay',
      'status': 'at_risk',
      'flightCode': 'FD3102',
      'scheduledArrival': '08:05',
      'originalBoat': '13:30',
      'costAbsorbed': 0,
      'updatedAt': '2026-12-04T05:00:00Z',
      'notes': [
        {'at': 'x', 'by': 'y', 'text': 'late'}
      ],
      'next': ['rebooked', 'overnight_provided'],
      'booking': null,
    });
    expect(c.next, ['rebooked', 'overnight_provided']);
    expect(c.lastNote, 'late');
  });

  test('guest booking view parses public booking + guarantee', () async {
    final api = SeatooApi(
      baseUrl: 'http://x',
      httpClient: MockClient((req) async {
        expect(req.url.path, '/api/v1/bookings/ST-ABC');
        return http.Response(
            jsonEncode({
              'booking': {
                'code': 'ST-ABC',
                'status': 'confirmed',
                'contact': {'name': 'A', 'phone': '08'},
                'passengers': [
                  {'fullName': 'A', 'idNumber': '••••1234', 'nationality': 'INTL'}
                ],
                'date': '2026-12-04',
                'flight': {'code': 'FD3102', 'scheduledArrival': '08:05'},
                'boat': '13:30',
                'cutoff': '09:15',
                'returnDate': '2026-12-07',
                'quote': {'pax': 1, 'pricePerPerson': 3400, 'total': 3400, 'parkFeeDueOnSite': 200},
                'payment': {'method': 'card', 'paidAt': '2026-12-01T00:00:00Z'},
              },
              'guarantee': {'status': 'rebooked', 'newBoat': '09:30', 'newBoatDate': '2026-12-05'},
            }),
            200,
            headers: {'content-type': 'application/json; charset=utf-8'});
      }),
    );
    final v = await api.booking(' st-abc ');
    expect(v.booking.isConfirmed, isTrue);
    expect(v.booking.parkFeeDueOnSite, 200);
    expect(v.effectiveBoat, '09:30');
    expect(v.effectiveDate, '2026-12-05');
  });

  test('createBooking sends server contract and quota error maps to code', () async {
    final api = SeatooApi(
      baseUrl: 'http://x',
      httpClient: MockClient((req) async {
        final b = jsonDecode(req.body) as Map;
        expect(b['pdpaAccepted'], true);
        expect((b['passengers'] as List).length, 2);
        expect(b.containsKey('amountThb'), isFalse);
        return http.Response('{"error":"flight_quota_full"}', 409);
      }),
    );
    await expectLater(
      api.createBooking(
        flightCode: 'FD3102',
        date: '2026-12-04',
        returnDate: '2026-12-07',
        contactName: 'A',
        contactPhone: '0812345678',
        passengers: const [NewPassenger('A', 'X1', 'INTL'), NewPassenger('B', 'X2', 'INTL')],
        pdpaAccepted: true,
      ),
      throwsA(isA<ApiException>()
          .having((e) => e.code, 'code', 'flight_quota_full')
          .having((e) => e.status, 'status', 409)),
    );
  });

  test('setReturnBoat sends PUT with the phone proof', () async {
    final api = SeatooApi(
      baseUrl: 'http://x',
      httpClient: MockClient((req) async {
        expect(req.method, 'PUT');
        expect(req.url.path, '/api/v1/bookings/SCABC/return-boat');
        final b = jsonDecode(req.body) as Map;
        expect(b['returnBoat'], '11:30');
        expect(b['phone'], '0812345678');
        return http.Response('{"error":"booking_closed"}', 409);
      }),
    );
    await expectLater(
      api.setReturnBoat('SCABC', '11:30', phone: '0812345678'),
      throwsA(isA<ApiException>().having((e) => e.code, 'code', 'booking_closed')),
    );
    expect(seatooReturnBoats, ['09:30', '11:30', '13:30']);
  });
}
