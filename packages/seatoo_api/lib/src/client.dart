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

  Future<Json> _send(String method, String path,
      {Map<String, String?>? query, Object? body, Map<String, String>? headers}) async {
    final req = http.Request(method, _uri(path, query))
      ..headers.addAll(_headers)
      ..headers.addAll(headers ?? const {});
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
    bool? zeroFeeRollover,
  }) async {
    final j = await _send('PATCH', '/ops/guarantee-cases/${Uri.encodeComponent(id)}', body: {
      'status': status,
      if (note != null && note.isNotEmpty) 'note': note,
      if (newBoat != null) 'newBoat': newBoat,
      if (newBoatDate != null) 'newBoatDate': newBoatDate,
      if (zeroFeeRollover != null) 'zeroFeeRollover': zeroFeeRollover,
      if (overnightPartner != null)
        'overnight': {'partnerName': overnightPartner, 'rooms': rooms ?? 1, 'costPerRoom': costPerRoom ?? 0},
    });
    final c = Map<String, dynamic>.from(j['case'] as Map? ?? const {});
    c['next'] = j['next'];
    return GuaranteeCase.fromJson(c);
  }

  // ---------------------------------------------------------------- Driver & Auto-Ops (v8.0)

  /// Today's van runs for drivers (M-4, v8.0 Auto-Dispatch).
  Future<DriverRunsDay> driverRuns({String? date}) async =>
      DriverRunsDay.fromJson(await _send('GET', '/driver/runs', query: {'date': date}));

  /// Record a 1-tap Gate 4 / Picked up / Arrived pier driver milestone (v8.0).
  Future<String> recordDriverEvent(String bookingCode, String event) async =>
      (await _send('POST', '/driver/events', body: {'bookingCode': bookingCode, 'event': event}))['status']
          as String? ??
      event;

  /// Trigger Moment 3 LINE Arrival Sync to the resort front desk (pier/admin).
  Future<bool> triggerArrivalSync(String bookingCode, {String? etaHHMM}) async =>
      (await _send('POST', '/ops/bookings/${Uri.encodeComponent(bookingCode)}/arrival-sync',
          body: {if (etaHHMM != null) 'etaHHMM': etaHHMM}))['sent'] ==
      true;

  // ---------------------------------------------------------------- Resort

  /// Upcoming guests from this resort's link. Resort users see their own; admin passes [resort].
  Future<ResortArrivals> resortArrivals({String? resort}) async =>
      ResortArrivals.fromJson(await _send('GET', '/resort/arrivals', query: {'resort': resort}));

  // ---------------------------------------------------------------- Marketplace Vouchers (v10.1 Phase 3)

  /// Lists Marketplace Color-Coded Vouchers for Partner App / Operator scanning.
  Future<List<OpsVoucherRow>> opsVouchers({String? date}) async =>
      ((await _send('GET', '/ops/vouchers', query: {'date': date}))['vouchers'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => OpsVoucherRow.fromJson(Map<String, dynamic>.from(e)))
          .toList();

  /// Redeems a Color-Coded QR voucher (`REDEEMED ✓`), unlocking T+1 Operator Escrow payout.
  Future<VoucherRedeemResult> redeemVoucher(String voucherCode) async => VoucherRedeemResult.fromJson(
        await _send('POST', '/ops/vouchers/${Uri.encodeComponent(voucherCode.trim().toUpperCase())}/redeem'),
      );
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

  /// A booking by its code. 404 → `not_found`, 429 → `rate_limited`.
  /// R-18: pass the saved [guestKey] (or be signed in as the owner) to get full data
  /// (`access == 'owner'`); without it names and phone come back masked (`access == 'public'`).
  Future<BookingView> booking(String code, {String? guestKey}) async {
    final j = await _send('GET', '/bookings/${Uri.encodeComponent(code.trim().toUpperCase())}',
        headers: {if (guestKey != null && guestKey.isNotEmpty) 'X-Booking-Key': guestKey});
    return BookingView.fromJson(j);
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

  /// Sea forecast + season for an island (V-8, I-1). [route] defaults to Koh Lipe.
  Future<SeaReport> sea({String? route}) async =>
      SeaReport.fromJson(await _send('GET', '/sea', query: {'route': route}));

  /// "What to do on the island" (V-4). Islands without guides yet → empty list (I-1).
  Future<List<GuideSection>> islandGuide({String? route}) async =>
      ((await _send('GET', '/island-guide', query: {'route': route}))['sections'] as List? ?? const [])
          .whereType<Map>()
          .map((e) => GuideSection.fromJson(Map<String, dynamic>.from(e)))
          .toList();

  /// Every island route (I-1). Only live ones can be booked.
  Future<List<IslandRoute>> routes() async => ((await _send('GET', '/routes'))['routes'] as List? ?? const [])
      .whereType<Map>()
      .map((e) => IslandRoute.fromJson(Map<String, dynamic>.from(e)))
      .toList();

  /// Sea & Island Marketplace catalog (v10.1 / v10.2): transfers, coastal stays & sea activities.
  Future<List<CatalogItem>> catalog({String? route, String? kind, String? zone, String? beach, String? q}) async =>
      ((await _send('GET', '/catalog',
                  query: {'route': route, 'kind': kind, 'zone': zone, 'beach': beach, 'q': q}))['items'] as List? ??
              const [])
          .whereType<Map>()
          .map((e) => CatalogItem.fromJson(Map<String, dynamic>.from(e)))
          .toList();

  /// Full Product Detail Page (PDP) payload for one catalog item.
  Future<CatalogItem> catalogItem(String slug) async => CatalogItem.fromJson(
        (await _send('GET', '/catalog/${Uri.encodeComponent(slug)}'))['item'] as Json? ?? const {},
      );

  /// "Tell me when this island opens" (I-2). Needs [phone] or [email]. Errors: unknown_route,
  /// consent_required, contact_required, route_is_live (409), rate_limited (429).
  Future<void> joinWaitlist({
    required String route,
    String? zone,
    String? name,
    String? phone,
    String? email,
    String lang = 'en',
    String? source,
  }) =>
      _send('POST', '/waitlist', body: {
        'route': route,
        if (zone != null) 'zone': zone,
        if (name != null) 'name': name,
        if (phone != null) 'phone': phone,
        if (email != null) 'email': email,
        'lang': lang,
        'consent': true,
        if (source != null) 'source': source,
      });

  Future<Quote> quote(int pax, {String? resort}) async =>
      Quote.fromJson(await _send('GET', '/quote', query: {'pax': '$pax', 'resort': resort}));

  /// Creates a booking in `pending_payment` (seats held 30 min). Price/boat/cutoff are set by the server.
  /// The result carries [GuestBooking.guestKey] (R-18) — save it with the code.
  /// [idempotencyKey] (R-23): one per booking form; send the same key on retry so no second booking is made.
  /// Errors: lands_after_cutoff, unknown_flight, flight_quota_full, too_late_today (409), invalid_*, pdpa_required.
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
    String? roomNumber,
    String? returnBoat,
    String? idempotencyKey,
  }) async {
    final j = await _send('POST', '/bookings', headers: {
      if (idempotencyKey != null && idempotencyKey.isNotEmpty) 'Idempotency-Key': idempotencyKey,
    }, body: {
      'flightCode': flightCode,
      'date': date,
      'returnDate': returnDate,
      if (returnBoat != null) 'returnBoat': returnBoat,
      if (resortSlug != null) 'resortSlug': resortSlug,
      if (roomNumber != null && roomNumber.isNotEmpty) 'roomNumber': roomNumber,
      'contact': {
        'name': contactName,
        'phone': contactPhone,
        if (whatsapp != null && whatsapp.isNotEmpty) 'whatsapp': whatsapp,
        if (email != null && email.isNotEmpty) 'email': email,
      },
      'passengers': passengers.map((p) => p.toJson()).toList(),
      'pdpaAccepted': pdpaAccepted,
    });
    return GuestBooking.fromJson(j['booking'] as Json? ?? const {}).withGuestKey(j['guestKey'] as String?);
  }

  /// Pick or change the return boat. Proof (R-18): the saved [guestKey], or signed in as the owner,
  /// or the contact [phone] typed by the guest. Never send the phone read from `booking()` (it may be masked).
  /// Errors: invalid_return_boat, phone_mismatch (403), not_found (404), booking_closed (409), rate_limited (429).
  Future<GuestBooking> setReturnBoat(String code, String returnBoat, {String? guestKey, String? phone}) async {
    final j = await _send('PUT', '/bookings/${Uri.encodeComponent(code)}/return-boat', body: {
      'returnBoat': returnBoat,
      if (guestKey != null) 'key': guestKey,
      if (phone != null) 'phone': phone,
    });
    return GuestBooking.fromJson(j['booking'] as Json? ?? const {}).withGuestKey(guestKey);
  }

  /// Guest Gate 4 safety net: `met_driver` or `needs_help` (v8.0). Proof as for [setReturnBoat].
  Future<GateFeedbackResult> gateFeedback(String code, String feedback, {String? guestKey, String? phone}) async {
    final j = await _send('POST', '/bookings/${Uri.encodeComponent(code)}/gate-feedback', body: {
      'feedback': feedback,
      if (guestKey != null) 'key': guestKey,
      if (phone != null) 'phone': phone,
    });
    return GateFeedbackResult(
      GuestBooking.fromJson(j['booking'] as Json? ?? const {}).withGuestKey(guestKey),
      opsNotified: j['opsNotified'] == true,
      alreadyAlerted: j['alreadyAlerted'] == true,
    );
  }

  /// Start paying with `card` or `promptpay`. Live: open [PayResult.checkoutUrl] (Stripe's hosted page)
  /// in the browser — card details never go through this client. In sandbox (no Stripe key on a dev
  /// server) payment succeeds immediately. Pass [guestKey] (or be signed in as the owner) to switch the
  /// payment method; without proof the server answers `owner_only`. `pay_in_progress` = try again shortly.
  Future<PayResult> pay(String code, {required String method, String? guestKey}) async {
    final j = await _send('POST', '/bookings/${Uri.encodeComponent(code)}/pay',
        body: {'method': method, if (guestKey != null) 'key': guestKey});
    return PayResult(_str(j['status']) ?? 'unknown', _str(j['checkoutUrl']), _str(j['failureMessage']));
  }

  /// Web page where the guest can pay (Stripe Checkout) / see the ticket.
  Uri bookingPageUrl(String code) => Uri.parse('$baseUrl/booking/${Uri.encodeComponent(code)}');

  // ---------------------------------------------------------------- Marketplace Orders (v10.1 Phase 2)

  /// Create a unified multi-item Trip Cart order (Transfers + Stays + Activities).
  Future<MarketplaceOrder> createOrder({
    required List<CartLineDraft> items,
    required String contactName,
    required String contactPhone,
    String? email,
    List<NewPassenger> passengers = const [],
    String? whiteLabelResort,
    int redeemPoints = 0,
  }) async {
    final j = await _send('POST', '/orders', body: {
      'items': items.map((e) => e.toOrderLineJson()).toList(),
      'contact': {
        'name': contactName,
        'phone': contactPhone,
        if (email != null && email.isNotEmpty) 'email': email,
      },
      if (passengers.isNotEmpty) 'passengers': passengers.map((p) => p.toJson()).toList(),
      if (whiteLabelResort != null) 'whiteLabelResort': whiteLabelResort,
      if (redeemPoints > 0) 'redeemPoints': redeemPoints,
    });
    return MarketplaceOrder.fromJson(j['order'] as Json? ?? const {});
  }

  /// Fetch a Marketplace Order and its Color-Coded QR Vouchers.
  Future<MarketplaceOrder> order(String code) async {
    final j = await _send('GET', '/orders/${Uri.encodeComponent(code.trim().toUpperCase())}');
    return MarketplaceOrder.fromJson(j['order'] as Json? ?? const {});
  }

  /// Pay a Marketplace Order via Stripe Checkout or local Sandbox.
  Future<PayResult> payOrder(String code, {required String method}) async {
    final j = await _send('POST', '/orders/${Uri.encodeComponent(code.trim().toUpperCase())}/pay', body: {
      'method': method,
    });
    return PayResult(_str(j['status']) ?? 'unknown', _str(j['checkoutUrl']), _str(j['failureMessage']));
  }

  /// 1-tap Weather Promise date reschedule for an issued voucher.
  Future<MarketplaceOrder> rescheduleVoucher(String orderCode, String voucherCode, String newDate) async {
    final j = await _send('PATCH', '/orders/${Uri.encodeComponent(orderCode.trim().toUpperCase())}', body: {
      'voucherCode': voucherCode,
      'date': newDate,
    });
    return MarketplaceOrder.fromJson(j['order'] as Json? ?? const {});
  }

  /// Submit a verified post-trip review tied to a confirmed order voucher (+100 SEATOO Points).
  Future<int> submitReview({
    required String orderCode,
    required String voucherCode,
    required int rating,
    required String comment,
  }) async {
    final j = await _send('POST', '/reviews', body: {
      'orderCode': orderCode.trim().toUpperCase(),
      'voucherCode': voucherCode.trim().toUpperCase(),
      'rating': rating,
      'comment': comment.trim(),
    });
    return (j['bonusPointsAwarded'] as num?)?.toInt() ?? 100;
  }

  /// Web page for the Color-Coded Offline QR Trip Wallet.
  Uri orderPageUrl(String code) => Uri.parse('$baseUrl/order/${Uri.encodeComponent(code)}');
}

String? _str(Object? v) => v is String && v.isNotEmpty ? v : null;
