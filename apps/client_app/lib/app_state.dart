import 'dart:convert';
import 'dart:ui' show PlatformDispatcher;

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

/// API base URL. Override at build time:
///   flutter run --dart-define=API_BASE_URL=https://seatoo.co
const apiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'https://seatoo.co',
);

/// App-wide state for guests: API client, optional sign-in, remembered booking codes, language.
class AppState extends ChangeNotifier {
  AppState({SeatooApi? api, FlutterSecureStorage? storage})
    : api = api ?? SeatooApi(baseUrl: apiBaseUrl),
      _storage = storage ?? const FlutterSecureStorage();

  static const _tokenKey = 'seatoo_guest_token';
  static const _codesKey = 'seatoo_booking_codes';
  static const _langKey = 'seatoo_lang';

  final SeatooApi api;
  final FlutterSecureStorage _storage;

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
    notifyListeners();
    try {
      await _storage.write(key: _codesKey, value: jsonEncode(savedCodes));
    } catch (_) {}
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

String errorText(ApiException e, AppState s) {
  final t = s.t;
  return switch (e.code) {
    'network' => t(
      'No connection — please try again.',
      'ไม่มีสัญญาณ — ลองใหม่อีกครั้ง',
    ),
    'invalid_phone' => t(
      'Please check the phone number.',
      'เบอร์โทรไม่ถูกต้อง',
    ),
    'invalid_otp' => t(
      'That code is wrong or expired.',
      'รหัสไม่ถูกต้องหรือหมดอายุ',
    ),
    'rate_limited' => t(
      'Too many requests — wait a few minutes.',
      'ขอบ่อยเกินไป รอสักครู่แล้วลองใหม่',
    ),
    'otp_unavailable' => t(
      'SMS sign-in is unavailable right now.',
      'ระบบ SMS ยังไม่พร้อม',
    ),
    'not_found' => t('No booking with that code.', 'ไม่พบการจองรหัสนี้'),
    'lands_after_cutoff' => t(
      'This flight lands too late for the guaranteed boat.',
      'ไฟลท์นี้ลงจอดช้าเกินกว่ารอบเรือที่รับประกัน',
    ),
    'unknown_flight' => t(
      'We don’t have this flight on our Hat Yai schedule.',
      'ไม่พบไฟลท์นี้ในตารางบินหาดใหญ่',
    ),
    'flight_quota_full' => t(
      'This flight is full for that date.',
      'ไฟลท์นี้เต็มแล้วในวันดังกล่าว',
    ),
    'date_in_past' => t('That date has passed.', 'วันที่นี้ผ่านไปแล้ว'),
    'return_before_outbound' => t(
      'The return date must be after the outbound date.',
      'วันกลับต้องหลังวันไป',
    ),
    'invalid_date' => t('Please check the dates.', 'วันที่ไม่ถูกต้อง'),
    'invalid_contact' => t(
      'Please add your name and phone number.',
      'กรอกชื่อและเบอร์โทร',
    ),
    'invalid_passengers' => t(
      'Every traveller needs a full name and passport/ID number.',
      'ผู้เดินทางทุกคนต้องมีชื่อและเลขพาสปอร์ต/บัตร',
    ),
    'pdpa_required' => t(
      'Please accept the terms and privacy policy.',
      'กรุณายอมรับเงื่อนไขและนโยบายความเป็นส่วนตัว',
    ),
    'not_payable' => t(
      'This booking can’t be paid anymore — the 30-minute hold may have expired.',
      'การจองนี้ชำระไม่ได้แล้ว อาจหมดเวลากันที่ 30 นาที',
    ),
    _ => t('Something went wrong (${e.code}).', 'เกิดข้อผิดพลาด (${e.code})'),
  };
}

class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child})
    : super(notifier: state);
  static AppState of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;
}
