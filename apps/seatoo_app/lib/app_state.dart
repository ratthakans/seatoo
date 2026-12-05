import 'dart:convert';
import 'dart:ui' show PlatformDispatcher;

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_tokens/seatoo_tokens.dart';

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
  static const _langKey = 'seatoo_lang';
  static const _cachePrefix = 'seatoo_ticket_cache_';

  final SeatooApi api;
  final FlutterSecureStorage _storage;
  final Map<String, ({BookingView view, DateTime savedAt})> _memCache = {};

  User? user;
  bool ready = false;

  /// Booking codes this phone has opened or created (works without signing in).
  List<String> savedCodes = [];

  /// English first (most guests are international); Thai if the phone is set to Thai.
  bool thai = PlatformDispatcher.instance.locale.languageCode == 'th';

  String t(String en, String th) => thai ? th : en;

  Future<void> restore() async {
    try {
      final lang = await _storage.read(key: _langKey);
      if (lang != null) thai = lang == 'th';
      final codes = await _storage.read(key: _codesKey);
      if (codes != null) {
        savedCodes = List<String>.from(jsonDecode(codes) as List);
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

  Future<void> rememberCode(String code) async {
    final c = code.trim().toUpperCase();
    if (c.isEmpty || savedCodes.contains(c)) return;
    savedCodes = [c, ...savedCodes].take(20).toList();
    notifyListeners();
    try {
      await _storage.write(key: _codesKey, value: jsonEncode(savedCodes));
    } catch (_) {}
  }

  Future<void> forgetCode(String code) async {
    savedCodes = savedCodes.where((c) => c != code).toList();
    _memCache.remove(code.trim().toUpperCase());
    notifyListeners();
    try {
      await _storage.write(key: _codesKey, value: jsonEncode(savedCodes));
      await _storage.delete(key: '$_cachePrefix${code.trim().toUpperCase()}');
    } catch (_) {}
  }

  /// Stores the latest Boarding Pass locally so guests can open their QR & Gate 4 details
  /// even without signal at Pak Bara Pier or out at sea.
  Future<void> cacheBookingView(BookingView view) async {
    final code = view.booking.code.trim().toUpperCase();
    if (code.isEmpty) return;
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

  Future<void> signOut() async {
    try {
      await api.logout();
    } catch (_) {}
    await _clearSession();
  }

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
