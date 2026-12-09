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

  test('opsBookings sends search, from and limit; leaves out the ones not given (P-22)', () async {
    late Uri url;
    final api = SeatooApi(
        baseUrl: 'http://x',
        httpClient: MockClient((req) async {
          url = req.url;
          return http.Response('{"rows":[],"summary":{"bookings":0,"pax":0,"lateRefunds":0}}', 200);
        }));
    await api.opsBookings(q: '081 234', from: '2026-11-03', limit: 50);
    expect(url.queryParameters, {'q': '081 234', 'from': '2026-11-03', 'limit': '50'});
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

  test('returns + confirmReturnBoat (P-18)', () async {
    final api = SeatooApi(
      baseUrl: 'http://x',
      httpClient: MockClient((req) async {
        if (req.method == 'GET') {
          expect(req.url.path, '/api/v1/ops/returns');
          expect(req.url.queryParameters['date'], '2099-03-10');
          return http.Response(
              jsonEncode({
                'date': '2099-03-10',
                'bookings': [
                  {
                    'code': 'SC1',
                    'status': 'completed',
                    'returnBoat': '11:30',
                    'returnConfirmed': {'at': '2099-03-09T03:00:00Z', 'by': 'Mind'},
                    'quote': {'pax': 2, 'total': 6800},
                  },
                  {
                    'code': 'SC2',
                    'status': 'confirmed',
                    'returnReminder': {'at': '2099-03-09T03:00:00Z', 'sent': false, 'template': 'return_boat_choose'},
                  },
                ],
                'summary': {'bookings': 2, 'pax': 3, 'unchosen': 1, 'unconfirmed': 0},
              }),
              200);
        }
        expect(req.url.path, '/api/v1/ops/bookings/SC2/return-boat');
        expect((jsonDecode(req.body) as Map)['returnBoat'], '09:30');
        return http.Response(
            jsonEncode({
              'booking': {
                'code': 'SC2',
                'returnBoat': '09:30',
                'returnConfirmed': {'at': 'x', 'by': 'Mind'}
              }
            }),
            200);
      }),
    );
    final day = await api.returns(date: '2099-03-10');
    expect(day.unchosen, 1);
    expect(day.bookings.first.returnConfirmedBy, 'Mind');
    expect(day.bookings.last.returnBoat, isNull);
    expect(day.bookings.last.returnReminderFailed, isTrue);
    final b = await api.confirmReturnBoat('SC2', '09:30');
    expect(b.returnBoat, '09:30');
    expect(b.returnConfirmedBy, 'Mind');
  });

  test('knownFlights sends date and reads airline site + seats left; sea + island guide parse (V-4, V-8, V-12)',
      () async {
    final seen = <Uri>[];
    final api = SeatooApi(
      baseUrl: 'http://x',
      httpClient: MockClient((req) async {
        seen.add(req.url);
        if (req.url.path.endsWith('/eligibility')) {
          return http.Response(
              jsonEncode({
                'date': '2026-12-20',
                'flights': [
                  {
                    'flight': {
                      'code': 'FD3102',
                      'airline': 'AirAsia',
                      'from': 'DMK',
                      'depart': '06:40',
                      'arrive': '08:05'
                    },
                    'eligibility': {
                      'flightCode': 'FD3102',
                      'scheduledArrival': '08:05',
                      'eligible': true,
                      'latestCutoff': '09:15'
                    },
                    'airlineUrl': 'https://www.airasia.com',
                    'seatsLeft': 3
                  }
                ],
                'returnFlights': []
              }),
              200);
        }
        if (req.url.path.endsWith('/sea')) {
          return http.Response(
              jsonEncode({
                'season': 'high',
                'days': [
                  {'date': '2026-12-20', 'waveHeightMaxM': 0.6, 'level': 'calm'}
                ],
                'source': 'open-meteo',
                'updatedAt': '2026-12-20T00:00:00Z'
              }),
              200);
        }
        return http.Response(
            jsonEncode({
              'sections': [
                {
                  'kind': 'diving',
                  'title': {'th': 'Dive', 'en': 'Snorkelling & diving'},
                  'articles': [
                    {
                      'slug': 'a',
                      'title': {'th': 'A', 'en': 'A'},
                      'image': '/images/x.jpg'
                    }
                  ],
                  'partners': []
                }
              ]
            }),
            200);
      }),
    );
    final flights = await api.knownFlights(date: '2026-12-20');
    expect(seen.last.queryParameters['date'], '2026-12-20');
    expect(flights.single.airlineUrl, 'https://www.airasia.com');
    expect(flights.single.seatsLeft, 3);
    final sea = await api.sea();
    expect(sea.days.single.level, 'calm');
    expect(sea.days.single.waveHeightMaxM, 0.6);
    final guide = await api.islandGuide();
    expect(guide.single.title.of('en'), 'Snorkelling & diving');
    expect(guide.single.articles.single.slug, 'a');
    expect(guide.single.partners, isEmpty);
  });

  test('routes, sea/guide per island and waitlist (I-1, I-2)', () async {
    final seen = <http.Request>[];
    final api = SeatooApi(
      baseUrl: 'http://x',
      httpClient: MockClient((req) async {
        seen.add(req);
        if (req.url.path.endsWith('/routes')) {
          return http.Response(
              jsonEncode({
                'routes': [
                  {
                    'id': 'kood',
                    'island': {'th': 'Kood', 'en': 'Koh Kood'},
                    'province': {'th': 'Trat', 'en': 'Trat'},
                    'region': 'east',
                    'wave': 2,
                    'status': 'soon',
                    'airports': [
                      {
                        'code': 'TDX',
                        'name': {'th': 'Trat', 'en': 'Trat'}
                      }
                    ],
                    'pier': {'th': 'p', 'en': 'p'},
                    'summary': {'th': 's', 'en': 's'},
                    'seaCoords': {'latitude': 11.6, 'longitude': 102.5}
                  }
                ]
              }),
              200);
        }
        if (req.url.path.endsWith('/sea')) {
          return http.Response(
              jsonEncode({'route': 'tao', 'season': 'monsoon', 'days': [], 'source': 'open-meteo', 'updatedAt': 'x'}),
              200);
        }
        if (req.url.path.endsWith('/island-guide')) return http.Response(jsonEncode({'sections': []}), 200);
        return http.Response(jsonEncode({'ok': true}), 201);
      }),
    );
    final routes = await api.routes();
    expect(routes.single.id, 'kood');
    expect(routes.single.isLive, isFalse);
    expect(routes.single.takesWaitlist, isTrue);
    expect(routes.single.isInfoOnly, isFalse);
    expect(routes.single.airports, ['TDX']);
    expect(routes.single.island.of('en'), 'Koh Kood');
    final sea = await api.sea(route: 'tao');
    expect(seen.last.url.queryParameters['route'], 'tao');
    expect(sea.route, 'tao');
    expect(await api.islandGuide(route: 'tao'), isEmpty);
    await api.sea();
    expect(seen.last.url.queryParameters.containsKey('route'), isFalse);
    await api.joinWaitlist(route: 'kood', phone: '0812345678', source: 'app');
    final body = jsonDecode(seen.last.body) as Map;
    expect(seen.last.method, 'POST');
    expect(body, {'route': 'kood', 'phone': '0812345678', 'lang': 'en', 'consent': true, 'source': 'app'});
  });

  test('routes carry airport names, high season and the live offer (W6-API)', () async {
    final api = SeatooApi(
      baseUrl: 'http://x',
      httpClient: MockClient((_) async => http.Response.bytes(
          utf8.encode(jsonEncode({
            'routes': [
              {
                'id': 'lipe',
                'island': {'th': 'หลีเป๊ะ', 'en': 'Koh Lipe'},
                'province': {'th': 'สตูล', 'en': 'Satun'},
                'region': 'andaman',
                'wave': 1,
                'status': 'live',
                'airports': [
                  {
                    'code': 'HDY',
                    'name': {'th': 'หาดใหญ่', 'en': 'Hat Yai'}
                  }
                ],
                'pier': {'th': 'p', 'en': 'p'},
                'summary': {'th': 's', 'en': 's'},
                'zones': [],
                'seaCoords': {'latitude': 6.5, 'longitude': 99.3},
                'highSeasonMonths': [11, 12, 1, 2, 3, 4],
                'offer': {
                  'priceThb': 3400,
                  'parkName': {'th': 'อุทยานแห่งชาติตะรุเตา', 'en': 'Tarutao National Park'},
                  'parkFeeForeignThb': 200,
                  'parkFeeThaiThb': 40,
                  'cutoff': '09:15',
                  'lastBoat': '13:30',
                  'vanMin': 105,
                  'boatMin': 75,
                  'overnightCapThb': 1500
                }
              },
              {
                'id': 'tao',
                'island': {'th': 'เต่า', 'en': 'Koh Tao'},
                'province': {'th': 'x', 'en': 'x'},
                'region': 'gulf',
                'status': 'soon',
                'airports': [],
                'pier': {'th': 'p', 'en': 'p'},
                'summary': {'th': 's', 'en': 's'},
                'highSeasonMonths': [2, 3],
                'offer': null
              }
            ]
          })),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'})),
    );
    final routes = await api.routes();
    final lipe = routes.first;
    expect(lipe.airports, ['HDY']);
    expect(lipe.airportInfo.single.name.of('en'), 'Hat Yai');
    expect(lipe.highSeasonMonths, [11, 12, 1, 2, 3, 4]);
    expect(lipe.offer!.priceThb, 3400);
    expect(lipe.offer!.vanMin, 105);
    expect(lipe.offer!.boatMin, 75);
    expect(lipe.offer!.overnightCapThb, 1500);
    expect(lipe.offer!.parkName.of('en'), 'Tarutao National Park');
    expect(routes.last.offer, isNull);
    expect(routes.last.highSeasonMonths, [2, 3]);
  });

  test('pay sends the guest key; gate-feedback passes on the ops alert state (W6-API)', () async {
    final seen = <http.Request>[];
    final api = SeatooApi(
      baseUrl: 'http://x',
      httpClient: MockClient((req) async {
        seen.add(req);
        if (req.url.path.endsWith('/gate-feedback')) {
          return http.Response(
              jsonEncode({
                'booking': {'code': 'ST1'},
                'opsNotified': true,
                'alreadyAlerted': true
              }),
              200);
        }
        return http.Response(jsonEncode({'status': 'pending', 'checkoutUrl': 'https://checkout.stripe.com/x'}), 200);
      }),
    );
    final pay = await api.pay('ST1', method: 'card', guestKey: 'K');
    expect(jsonDecode(seen.last.body), {'method': 'card', 'key': 'K'});
    expect(pay.checkoutUrl, 'https://checkout.stripe.com/x');
    await api.pay('ST1', method: 'promptpay');
    expect(jsonDecode(seen.last.body), {'method': 'promptpay'});
    final fb = await api.gateFeedback('ST1', 'needs_help');
    expect(jsonDecode(seen.last.body), {'feedback': 'needs_help'});
    expect(fb.booking.code, 'ST1');
    expect(fb.opsNotified, isTrue);
    expect(fb.alreadyAlerted, isTrue);
  });
}
