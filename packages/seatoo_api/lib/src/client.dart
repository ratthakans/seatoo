import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import 'models.dart';

/// Any non-2xx response. [code] is the API's `error` string (e.g. `invalid_otp`, `forbidden`),
/// or `network` when the request never reached the server.
class ApiException implements Exception {
  final int status;
  final String code;
  final Json? body;
  const ApiException(this.status, this.code, [this.body]);

  bool get isNetwork => code == 'network';
  bool get isUnauthorized => status == 401;

  @override
  String toString() => 'ApiException($status, $code)';
}

/// Typed client for SEATOO /api/v1 (see docs/api/openapi.yaml).
class SeatooApi {
  SeatooApi({required this.baseUrl, this.token, http.Client? httpClient, this.timeout = const Duration(seconds: 15)})
      : _http = httpClient ?? http.Client();

  /// e.g. `https://seatoo.co` or `http://localhost:3000`
  final String baseUrl;
  final Duration timeout;
  final http.Client _http;

  /// Opaque session token from [verifyOtp]; sent as `Authorization: Bearer`.
  String? token;

  Uri _uri(String path, [Map<String, String?>? query]) {
    final q = <String, String>{
      for (final e in (query ?? const <String, String?>{}).entries)
        if (e.value != null && e.value!.isNotEmpty) e.key: e.value!,
    };
    return Uri.parse('$baseUrl/api/v1$path').replace(queryParameters: q.isEmpty ? null : q);
  }

  Map<String, String> get _headers => {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  Future<Json> _send(String method, String path, {Map<String, String?>? query, Object? body}) async {
    final req = http.Request(method, _uri(path, query))..headers.addAll(_headers);
    if (body != null) req.body = jsonEncode(body);
    http.Response res;
    try {
      res = await http.Response.fromStream(await _http.send(req).timeout(timeout));
    } on TimeoutException {
      throw const ApiException(0, 'network');
    } on http.ClientException {
      throw const ApiException(0, 'network');
    } on Exception {
      // SocketException, HandshakeException, ... (dart:io isn't imported so this package also builds for web).
      // Errors (bugs) are deliberately NOT caught here so they don't masquerade as "no signal".
      throw const ApiException(0, 'network');
    }
    Json json = const {};
    if (res.body.isNotEmpty) {
      try {
        final decoded = jsonDecode(utf8.decode(res.bodyBytes));
        if (decoded is Map) json = Map<String, dynamic>.from(decoded);
      } catch (_) {/* non-JSON body */}
    }
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw ApiException(res.statusCode, (json['error'] as String?) ?? 'http_${res.statusCode}', json);
    }
    return json;
  }

  // ---------------------------------------------------------------- Auth

  /// Sends an SMS OTP. Returns the mode (`live_sms` or `sandbox`).
  /// Errors: `invalid_phone` (400), `rate_limited` (429), `otp_unavailable` (503).
  Future<String> requestOtp(String phone) async =>
      (await _send('POST', '/auth/otp', body: {'phone': phone}))['mode'] as String? ?? 'live_sms';

  /// Verifies the OTP and stores the returned token on this client.
  Future<Session> verifyOtp(String phone, String otp) async {
    final s =
        Session.fromJson(await _send('POST', '/auth/verify', body: {'phone': phone, 'otp': otp, 'client': 'app'}));
    token = s.token;
    return s;
  }

  Future<User> me() async => User.fromJson((await _send('GET', '/me'))['user'] as Json? ?? const {});

  Future<void> logout() async {
    try {
      await _send('POST', '/auth/logout');
    } finally {
      token = null;
    }
  }

  // ---------------------------------------------------------------- Ops (pier / admin)

  /// Bookings travelling on [date] (YYYY-MM-DD), after any rebooking. IDs masked.
  /// [from]: trips not finished before that day. [q]: support search — code, name or 4+ phone digits (P-22).
  Future<OpsBookingsPage> opsBookings({String? date, String? status, String? from, String? q, int? limit}) async =>
      OpsBookingsPage.fromJson(await _send('GET', '/ops/bookings',
          query: {'date': date, 'status': status, 'from': from, 'q': q, 'limit': limit?.toString()}));

  /// Idempotent: safe to retry after a network failure.
  Future<CheckInResult> checkIn(String bookingCode, CheckInPoint point) async {
    final j =
        await _send('POST', '/ops/bookings/${Uri.encodeComponent(bookingCode)}/check-in', body: {'point': point.name});
    return CheckInResult(OpsBooking.fromJson(j['booking'] as Json? ?? const {}), j['alreadyCheckedIn'] == true);
  }

  /// Guests going back from Koh Lipe on [date] (YYYY-MM-DD, default today), pier/admin (P-18).
  Future<ReturnsDay> returns({String? date}) async =>
      ReturnsDay.fromJson(await _send('GET', '/ops/returns', query: {'date': date}));

  /// Host confirms (or sets) the return boat after talking to the guest (P-18).
  /// Errors: invalid_return_boat, not_found (404), booking_closed (409).
  Future<OpsBooking> confirmReturnBoat(String bookingCode, String returnBoat) async =>
      OpsBooking.fromJson((await _send('POST', '/ops/bookings/${Uri.encodeComponent(bookingCode)}/return-boat',
              body: {'returnBoat': returnBoat}))['booking'] as Json? ??
          const {});

  /// Marine Department manifest with FULL ID numbers (pier/admin only).
  Future<List<ManifestRow>> manifest({required String date, String? boat}) async =>
      ((await _send('GET', '/ops/manifest', query: {'date': date, 'boat': boat}))['rows'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => ManifestRow.fromJson(Map<String, dynamic>.from(e)))
          .toList();

  Future<List<GuaranteeCase>> guaranteeCases({bool all = false}) async =>
      ((await _send('GET', '/ops/guarantee-cases', query: {'all': all ? '1' : null}))['cases'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => GuaranteeCase.fromJson(Map<String, dynamic>.from(e)))
          .toList();

  /// Move a case. `rebooked` needs [newBoat] + [newBoatDate]; `overnight_provided` also needs
  /// [overnightPartner], [rooms], [costPerRoom] (≤ 1,500 THB for flight-delay cases).
  Future<GuaranteeCase> updateGuaranteeCase(
    String id, {
    required String status,
    String? note,
    String? newBoat,
    String? newBoatDate,
    String? overnightPartner,
    int? rooms,
    num? costPerRoom,
  }) async {
    final j = await _send('PATCH', '/ops/guarantee-cases/${Uri.encodeComponent(id)}', body: {
      'status': status,
      if (note != null && note.isNotEmpty) 'note': note,
      if (newBoat != null) 'newBoat': newBoat,
      if (newBoatDate != null) 'newBoatDate': newBoatDate,
      if (overnightPartner != null)
        'overnight': {'partnerName': overnightPartner, 'rooms': rooms ?? 1, 'costPerRoom': costPerRoom ?? 0},
    });
    final c = Map<String, dynamic>.from(j['case'] as Map? ?? const {});
    c['next'] = j['next'];
    return GuaranteeCase.fromJson(c);
  }

  // ---------------------------------------------------------------- Resort

  /// Upcoming guests from this resort's link. Resort users see their own; admin passes [resort].
  Future<ResortArrivals> resortArrivals({String? resort}) async =>
      ResortArrivals.fromJson(await _send('GET', '/resort/arrivals', query: {'resort': resort}));
}

/// Return boats leaving Koh Lipe (B-2). Same list as `RETURN_BOATS` on the server.
const seatooReturnBoats = ['09:30', '11:30', '13:30'];

/// Guest endpoints (SEATOO App). Public unless noted.
extension GuestApi on SeatooApi {
  /// Signed-in user and their bookings (requires a token).
  Future<Me> myTrips() async {
    final j = await _send('GET', '/me');
    return Me(
      User.fromJson(j['user'] as Json? ?? const {}),
      (j['bookings'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => GuestBooking.fromJson(Map<String, dynamic>.from(e)))
          .toList(),
    );
  }

  /// A booking by its code (the code is the guest's ticket). 404 → `not_found`.
  Future<BookingView> booking(String code) async {
    final j = await _send('GET', '/bookings/${Uri.encodeComponent(code.trim().toUpperCase())}');
    final g = j['guarantee'];
    return BookingView(
      GuestBooking.fromJson(j['booking'] as Json? ?? const {}),
      g is Map ? GuestGuarantee.fromJson(Map<String, dynamic>.from(g)) : null,
    );
  }

  /// Every known HDY morning flight with its eligibility, airline site and seats left on [date] (default today).
  Future<List<KnownFlight>> knownFlights({String? date}) async =>
      ((await _send('GET', '/eligibility', query: {'date': date}))['flights'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => KnownFlight.fromJson(Map<String, dynamic>.from(e)))
          .toList();

  /// Eligibility + seats left for one flight on a date. 400 → `invalid_date`.
  Future<FlightAvailability> availability(String flightCode, String date) async =>
      FlightAvailability.fromJson(await _send('GET', '/eligibility', query: {'flight': flightCode, 'date': date}));

  /// Koh Lipe sea forecast + season (V-8).
  Future<SeaReport> sea() async => SeaReport.fromJson(await _send('GET', '/sea'));

  /// "What to do on Koh Lipe" (V-4).
  Future<List<GuideSection>> islandGuide() async =>
      ((await _send('GET', '/island-guide'))['sections'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => GuideSection.fromJson(Map<String, dynamic>.from(e)))
          .toList();

  Future<Quote> quote(int pax, {String? resort}) async =>
      Quote.fromJson(await _send('GET', '/quote', query: {'pax': '$pax', 'resort': resort}));

  /// Creates a booking in `pending_payment` (seats held 30 min). Price/boat/cutoff are set by the server.
  /// Errors: lands_after_cutoff, unknown_flight, flight_quota_full (409), invalid_*, pdpa_required.
  Future<GuestBooking> createBooking({
    required String flightCode,
    required String date,
    required String returnDate,
    required String contactName,
    required String contactPhone,
    String? whatsapp,
    String? email,
    required List<NewPassenger> passengers,
    required bool pdpaAccepted,
    String? resortSlug,
    String? returnBoat,
  }) async {
    final j = await _send('POST', '/bookings', body: {
      'flightCode': flightCode,
      'date': date,
      'returnDate': returnDate,
      if (returnBoat != null) 'returnBoat': returnBoat,
      if (resortSlug != null) 'resortSlug': resortSlug,
      'contact': {
        'name': contactName,
        'phone': contactPhone,
        if (whatsapp != null && whatsapp.isNotEmpty) 'whatsapp': whatsapp,
        if (email != null && email.isNotEmpty) 'email': email,
      },
      'passengers': passengers.map((p) => p.toJson()).toList(),
      'pdpaAccepted': pdpaAccepted,
    });
    return GuestBooking.fromJson(j['booking'] as Json? ?? const {});
  }

  /// Pick or change the return boat. Send the booking's contact [phone] unless signed in as the owner.
  /// Errors: invalid_return_boat, phone_mismatch (403), not_found (404), booking_closed (409).
  Future<GuestBooking> setReturnBoat(String code, String returnBoat, {String? phone}) async {
    final j = await _send('PUT', '/bookings/${Uri.encodeComponent(code)}/return-boat', body: {
      'returnBoat': returnBoat,
      if (phone != null) 'phone': phone,
    });
    return GuestBooking.fromJson(j['booking'] as Json? ?? const {});
  }

  /// Start paying with `card` or `promptpay`. Live: open [PayResult.checkoutUrl] (Stripe's hosted page)
  /// in the browser — card details never go through this client. In sandbox (no Stripe key on a dev
  /// server) payment succeeds immediately.
  Future<PayResult> pay(String code, {required String method}) async {
    final j = await _send('POST', '/bookings/${Uri.encodeComponent(code)}/pay', body: {'method': method});
    return PayResult(_str(j['status']) ?? 'unknown', _str(j['checkoutUrl']), _str(j['failureMessage']));
  }

  /// Web page where the guest can pay (Stripe Checkout) / see the ticket.
  Uri bookingPageUrl(String code) => Uri.parse('$baseUrl/booking/${Uri.encodeComponent(code)}');
}

String? _str(Object? v) => v is String && v.isNotEmpty ? v : null;
