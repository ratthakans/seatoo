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
    } catch (_) {
      // SocketException etc. (dart:io types aren't imported so this package also builds for web)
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
    final s = Session.fromJson(await _send('POST', '/auth/verify', body: {'phone': phone, 'otp': otp, 'client': 'app'}));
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
  Future<OpsBookingsPage> opsBookings({String? date, String? status}) async =>
      OpsBookingsPage.fromJson(await _send('GET', '/ops/bookings', query: {'date': date, 'status': status}));

  /// Idempotent: safe to retry after a network failure.
  Future<CheckInResult> checkIn(String bookingCode, CheckInPoint point) async {
    final j = await _send('POST', '/ops/bookings/${Uri.encodeComponent(bookingCode)}/check-in', body: {'point': point.name});
    return CheckInResult(OpsBooking.fromJson(j['booking'] as Json? ?? const {}), j['alreadyCheckedIn'] == true);
  }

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
      if (overnightPartner != null) 'overnight': {'partnerName': overnightPartner, 'rooms': rooms ?? 1, 'costPerRoom': costPerRoom ?? 0},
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
