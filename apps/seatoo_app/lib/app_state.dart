import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_tokens/seatoo_tokens.dart';
import 'package:url_launcher/url_launcher.dart';

/// API base URL. Override at build time:
///   flutter run --dart-define=API_BASE_URL=https://seatoo.co
const apiBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'https://seatoo.co');

/// App-wide state for guests: API client, optional sign-in, remembered booking codes, language.
class AppState extends ChangeNotifier {
  AppState({SeatooApi? api, FlutterSecureStorage? storage})
    : api = api ?? SeatooApi(baseUrl: apiBaseUrl),
      _storage = storage ?? const FlutterSecureStorage();

  static const _tokenKey = 'seatoo_guest_token';
  static const _codesKey = 'seatoo_booking_codes';
  static const _guestKeysKey = 'seatoo_booking_guest_keys';
  static const _orderCodesKey = 'seatoo_order_codes';
  static const _langKey = 'seatoo_lang';
  static const _currencyKey = 'seatoo_currency';
  static const _cachePrefix = 'seatoo_ticket_cache_';
  static const _orderCachePrefix = 'seatoo_order_cache_';

  final SeatooApi api;
  final FlutterSecureStorage _storage;

  /// Opens a page outside the app (Stripe Checkout, the web ticket page). Tests replace it to see the URL.
  Future<bool> Function(Uri url) openExternal = _launchExternal;

  static Future<bool> _launchExternal(Uri url) async {
    try {
      return await launchUrl(url, mode: LaunchMode.externalApplication);
    } catch (_) {
      return false;
    }
  }

  final Map<String, ({BookingView view, DateTime savedAt})> _memCache = {};
  final Map<String, ({MarketplaceOrder order, DateTime savedAt})> _orderMemCache = {};

  User? user;
  bool ready = false;

  /// Booking codes this phone has opened or created (works without signing in).
  List<String> savedCodes = [];

  /// R-18: the secret guest key for each booking code this phone created or opened as the owner.
  /// The code alone is not proof (it is printed on the QR); the key unlocks full data and guest actions.
  Map<String, String> _guestKeys = {};

  /// The saved guest key for [code], if this phone has one.
  String? guestKeyFor(String code) => _guestKeys[code.trim().toUpperCase()];

  /// Marketplace Trip Wallet order codes (`SO-…`) saved locally for offline access.
  List<String> savedOrderCodes = [];

  /// Trip Cart for partner stays & activities (`POST /api/v1/orders`).
  /// R-1: the airport–island transfer is never sold through the cart — it is booked on BookScreen
  /// (flight-based, pay on the web `/booking/[code]`). Old carts may still hold a transfer line;
  /// it is shown as "book on the booking screen" and never sent to `createOrder`.
  List<CartLineDraft> cart = [];

  /// Slugs the server answered `409 use_booking_flow` for (besides every `kind == transfer` line).
  final Set<String> _bookingFlowSlugs = {};

  /// True when this line must be booked on BookScreen instead of the cart.
  bool needsBookingFlow(CartLineDraft line) => line.kind == 'transfer' || _bookingFlowSlugs.contains(line.itemSlug);

  /// The server answered `409 use_booking_flow` for these slugs.
  void markBookingFlow(Iterable<String> slugs) {
    _bookingFlowSlugs.addAll(slugs);
    notifyListeners();
  }

  /// Lines that go into `createOrder` (everything except transfers).
  List<CartLineDraft> get cartOrderLines => cart.where((e) => !needsBookingFlow(e)).toList();

  int get cartSubtotal => cartOrderLines.fold(0, (sum, e) => sum + e.lineTotalThb);
  int get cartPillarCount => cartOrderLines.map((e) => e.kind).toSet().length;
  double get cartBundleRate => cartPillarCount >= 3 ? 0.08 : (cartPillarCount == 2 ? 0.05 : 0);

  /// GL-3: the server's bundle discount never applies to the core transfer — only partner stays/activities.
  int get _cartDiscountableThb => cartOrderLines.fold(0, (sum, e) => sum + e.lineTotalThb);
  int get cartBundleDiscount => cartBundleRate > 0 ? ((_cartDiscountableThb * cartBundleRate) / 10).round() * 10 : 0;
  int get cartTotal => (cartSubtotal - cartBundleDiscount).clamp(0, 99999999);

  /// GL-2: `CatalogItem.bookable` as the API last sent it, by slug. Unknown = not payable.
  final Map<String, bool> _bookableBySlug = {};

  /// Remember which catalog items the server says guests can pay for now.
  void noteCatalog(Iterable<CatalogItem> items) {
    for (final i in items) {
      _bookableBySlug[i.slug] = i.bookable;
    }
  }

  /// The server answered `409 item_not_bookable` for these slugs.
  void markNotBookable(Iterable<String> slugs) {
    for (final s in slugs) {
      _bookableBySlug[s] = false;
    }
    notifyListeners();
  }

  bool isBookableSlug(String slug) => _bookableBySlug[slug] == true;

  /// Cart lines guests can pay for in the cart (the API marked the item `bookable`, and it isn't a transfer).
  bool canPayLine(CartLineDraft line) => !needsBookingFlow(line) && isBookableSlug(line.itemSlug);

  /// Every line that would be sent to `createOrder` can be paid for. Transfer lines are left out, not blocking.
  bool get cartPayable {
    final lines = cartOrderLines;
    return lines.isNotEmpty && lines.every(canPayLine);
  }

  /// Adds a stay/activity line. R-1: transfers are refused — open BookScreen for those.
  void addToCart(CartLineDraft draft) {
    if (needsBookingFlow(draft)) return;
    cart = [...cart, draft];
    notifyListeners();
  }

  void removeFromCart(String id) {
    cart = cart.where((e) => e.id != id).toList();
    notifyListeners();
  }

  void updateCartDate(String id, String newDate) {
    cart = cart.map((e) => e.id == id ? e.copyWith(date: newDate) : e).toList();
    notifyListeners();
  }

  void clearCart() {
    cart = [];
    notifyListeners();
  }

  /// The SEATOO App starts in English (W6 / product rule); the guest's own EN/TH choice is saved and restored.
  bool thai = false;

  /// Multi-currency display (`THB`, `USD`, `EUR`, `SGD`, `AUD`) — Stripe settles in THB.
  static const supportedCurrencies = ['THB', 'USD', 'EUR', 'SGD', 'AUD'];
  static const _rates = {'THB': 1.0, 'USD': 34.5, 'EUR': 37.5, 'SGD': 25.8, 'AUD': 22.8};
  static const _symbols = {'THB': '฿', 'USD': r'$', 'EUR': '€', 'SGD': r'S$', 'AUD': r'A$'};
  String currency = 'THB';

  String t(String en, String th) => thai ? th : en;

  String money(int amountThb) {
    final safe = amountThb < 0 ? 0 : amountThb;
    if (currency == 'THB') {
      final s = safe.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
      return '฿$s';
    }
    final rate = _rates[currency] ?? 1.0;
    final sym = _symbols[currency] ?? '฿';
    final converted = (safe / rate).round();
    final s = converted.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
    return '≈ $sym$s';
  }

  Future<void> cycleCurrency() async {
    final idx = supportedCurrencies.indexOf(currency);
    final next = supportedCurrencies[(idx + 1) % supportedCurrencies.length];
    currency = next;
    notifyListeners();
    try {
      await _storage.write(key: _currencyKey, value: next);
    } catch (_) {}
  }

  Future<void> restore() async {
    try {
      final lang = await _storage.read(key: _langKey);
      if (lang != null) thai = lang == 'th';
      final savedCur = await _storage.read(key: _currencyKey);
      if (savedCur != null && supportedCurrencies.contains(savedCur)) currency = savedCur;
      final codes = await _storage.read(key: _codesKey);
      if (codes != null) {
        savedCodes = List<String>.from(jsonDecode(codes) as List);
      }
      final keys = await _storage.read(key: _guestKeysKey);
      if (keys != null) {
        _guestKeys = Map<String, String>.from(jsonDecode(keys) as Map);
      }
      final orderCodes = await _storage.read(key: _orderCodesKey);
      if (orderCodes != null) {
        savedOrderCodes = List<String>.from(jsonDecode(orderCodes) as List);
      }
      final token = await _storage.read(key: _tokenKey);
      if (token != null) {
        api.token = token;
        user = await api.me();
      }
    } on ApiException catch (e) {
      if (e.isUnauthorized) await _clearSession();
    } catch (_) {
      /* storage unavailable: start fresh */
    }
    ready = true;
    notifyListeners();
  }

  Future<void> setThai(bool v) async {
    thai = v;
    notifyListeners();
    try {
      await _storage.write(key: _langKey, value: v ? 'th' : 'en');
    } catch (_) {}
  }

  /// Saves [code] (and its [guestKey], R-18) on this phone.
  Future<void> rememberCode(String code, {String? guestKey}) async {
    final c = code.trim().toUpperCase();
    if (c.isEmpty) return;
    if (guestKey != null && guestKey.isNotEmpty) await rememberGuestKey(c, guestKey);
    if (savedCodes.contains(c)) return;
    savedCodes = [c, ...savedCodes].take(20).toList();
    notifyListeners();
    try {
      await _storage.write(key: _codesKey, value: jsonEncode(savedCodes));
    } catch (_) {}
  }

  /// R-18: keep the guest key for [code] in secure storage.
  Future<void> rememberGuestKey(String code, String guestKey) async {
    final c = code.trim().toUpperCase();
    if (c.isEmpty || guestKey.isEmpty || _guestKeys[c] == guestKey) return;
    _guestKeys = {..._guestKeys, c: guestKey};
    try {
      await _storage.write(key: _guestKeysKey, value: jsonEncode(_guestKeys));
    } catch (_) {}
  }

  Future<void> forgetCode(String code) async {
    final c = code.trim().toUpperCase();
    savedCodes = savedCodes.where((x) => x != c).toList();
    _memCache.remove(c);
    _guestKeys = {..._guestKeys}..remove(c);
    notifyListeners();
    try {
      await _storage.write(key: _codesKey, value: jsonEncode(savedCodes));
      await _storage.write(key: _guestKeysKey, value: jsonEncode(_guestKeys));
      await _storage.delete(key: '$_cachePrefix$c');
    } catch (_) {}
  }

  /// R-18: the web pay / ticket page for [code], with `?k=KEY` when this phone holds the guest key.
  Uri bookingPageUrl(String code) {
    final url = api.bookingPageUrl(code.trim().toUpperCase());
    final key = guestKeyFor(code);
    return key == null ? url : url.replace(queryParameters: {...url.queryParameters, 'k': key});
  }

  /// Stores the latest Boarding Pass locally so guests can open their QR & Gate 4 details
  /// even without signal at Pak Bara Pier or out at sea.
  Future<void> cacheBookingView(BookingView view) async {
    final code = view.booking.code.trim().toUpperCase();
    if (code.isEmpty) return;
    final key = view.booking.guestKey;
    if (key != null) await rememberGuestKey(code, key);
    final now = DateTime.now();
    _memCache[code] = (view: view, savedAt: now);
    try {
      await _storage.write(
        key: '$_cachePrefix$code',
        value: jsonEncode({'savedAt': now.toUtc().toIso8601String(), 'view': view.toJson()}),
      );
    } catch (_) {}
  }

  Future<({BookingView view, DateTime savedAt})?> loadCachedBookingView(String code) async {
    final c = code.trim().toUpperCase();
    final mem = _memCache[c];
    if (mem != null) return mem;
    try {
      final raw = await _storage.read(key: '$_cachePrefix$c');
      if (raw == null) return null;
      final map = jsonDecode(raw) as Map<String, dynamic>;
      final view = BookingView.fromJson(Map<String, dynamic>.from(map['view'] as Map));
      final savedAt = DateTime.tryParse((map['savedAt'] as String?) ?? '')?.toLocal() ?? DateTime.now();
      final entry = (view: view, savedAt: savedAt);
      _memCache[c] = entry;
      return entry;
    } catch (_) {
      return null;
    }
  }

  Future<void> rememberOrderCode(String code) async {
    final c = code.trim().toUpperCase();
    if (c.isEmpty || savedOrderCodes.contains(c)) return;
    savedOrderCodes = [c, ...savedOrderCodes].take(20).toList();
    notifyListeners();
    try {
      await _storage.write(key: _orderCodesKey, value: jsonEncode(savedOrderCodes));
    } catch (_) {}
  }

  Future<void> cacheOrder(MarketplaceOrder order) async {
    final code = order.code.trim().toUpperCase();
    if (code.isEmpty) return;
    final now = DateTime.now();
    _orderMemCache[code] = (order: order, savedAt: now);
    await rememberOrderCode(code);
    try {
      await _storage.write(
        key: '$_orderCachePrefix$code',
        value: jsonEncode({'savedAt': now.toUtc().toIso8601String(), 'order': order.toJson()}),
      );
    } catch (_) {}
  }

  Future<({MarketplaceOrder order, DateTime savedAt})?> loadCachedOrder(String code) async {
    final c = code.trim().toUpperCase();
    final mem = _orderMemCache[c];
    if (mem != null) return mem;
    try {
      final raw = await _storage.read(key: '$_orderCachePrefix$c');
      if (raw == null) return null;
      final map = jsonDecode(raw) as Map<String, dynamic>;
      final order = MarketplaceOrder.fromJson(Map<String, dynamic>.from(map['order'] as Map));
      final savedAt = DateTime.tryParse((map['savedAt'] as String?) ?? '')?.toLocal() ?? DateTime.now();
      final entry = (order: order, savedAt: savedAt);
      _orderMemCache[c] = entry;
      return entry;
    } catch (_) {
      return null;
    }
  }

  /// Returns null on success, or a message.
  Future<String?> signIn(String phone, String otp) async {
    try {
      final s = await api.verifyOtp(phone, otp);
      await _storage.write(key: _tokenKey, value: s.token);
      user = s.user;
      notifyListeners();
      return null;
    } on ApiException catch (e) {
      return errorText(e, this);
    }
  }

  /// Sign out: ends the session AND removes every booking code, guest key and cached ticket / order
  /// from this phone (R-18 — the next person using the phone must not see or change these trips).
  Future<void> signOut() async {
    try {
      await api.logout();
    } catch (_) {}
    savedCodes = [];
    savedOrderCodes = [];
    _guestKeys = {};
    _memCache.clear();
    _orderMemCache.clear();
    try {
      final all = await _storage.readAll();
      for (final k in all.keys.toList()) {
        if (k.startsWith(_cachePrefix) || k.startsWith(_orderCachePrefix)) await _storage.delete(key: k);
      }
      await _storage.delete(key: _codesKey);
      await _storage.delete(key: _orderCodesKey);
      await _storage.delete(key: _guestKeysKey);
    } catch (_) {}
    await _clearSession();
  }

  /// The server no longer accepts the token (401): drop the session but keep saved trips on this phone.
  Future<void> expireSession() => _clearSession();

  Future<void> _clearSession() async {
    api.token = null;
    user = null;
    try {
      await _storage.delete(key: _tokenKey);
    } catch (_) {}
    notifyListeners();
  }
}

/// User-facing text for an API error, from the shared tokens (same words as the website).
/// Network failures → `error.network`; unknown codes → `error.unknown`.
String errorText(ApiException e, AppState s) =>
    e.isNetwork ? seaLabel('error.network', thai: s.thai) : seaErrorText(e.code, thai: s.thai);

class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child}) : super(notifier: state);
  static AppState of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;
}
