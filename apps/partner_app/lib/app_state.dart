import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_tokens/seatoo_tokens.dart';

import 'offline_queue.dart';

/// API base URL. Override at build time:
///   flutter run --dart-define=API_BASE_URL=https://seatoo.co
/// The iOS simulator reaches the Mac's dev server at localhost.
const apiBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'http://localhost:3000');

/// App-wide state: API client, signed-in user, offline check-in queue.
class AppState extends ChangeNotifier {
  AppState({SeatooApi? api, FlutterSecureStorage? storage})
    : api = api ?? SeatooApi(baseUrl: apiBaseUrl),
      _storage = storage ?? const FlutterSecureStorage();

  static const _tokenKey = 'seatoo_token';

  final SeatooApi api;
  final FlutterSecureStorage _storage;
  late final OfflineQueue queue = OfflineQueue(api)..addListener(notifyListeners);

  User? user;
  bool restoring = true;

  /// Restore a saved session on launch.
  Future<void> restore() async {
    try {
      final token = await _storage.read(key: _tokenKey);
      if (token != null) {
        api.token = token;
        user = await api.me();
        if (!user!.isPartner) await signOut();
      }
    } on ApiException catch (e) {
      // Expired/revoked token → back to sign-in. Network errors keep the token for later.
      if (e.isUnauthorized) await _clear();
    } catch (_) {
      // storage unavailable — stay signed out
    }
    await queue.load();
    restoring = false;
    notifyListeners();
  }

  /// Returns null on success, or a Thai error message.
  Future<String?> signIn(String phone, String otp) async {
    try {
      final s = await api.verifyOtp(phone, otp);
      if (!s.user.isPartner) {
        await api.logout();
        return 'บัญชีนี้เป็นบัญชีแขก — ใช้แอป SEATOO สำหรับผู้เดินทาง';
      }
      await _storage.write(key: _tokenKey, value: s.token);
      user = s.user;
      notifyListeners();
      return null;
    } on ApiException catch (e) {
      return errorText(e);
    }
  }

  Future<void> signOut() async {
    try {
      await api.logout();
    } catch (_) {
      /* offline logout still clears locally */
    }
    await _clear();
  }

  Future<void> _clear() async {
    api.token = null;
    user = null;
    try {
      await _storage.delete(key: _tokenKey);
    } catch (_) {}
    notifyListeners();
  }

  @override
  void dispose() {
    queue.dispose();
    super.dispose();
  }

  /// Call when any request returns 401 so the user lands back on sign-in.
  Future<void> handleUnauthorized() => _clear();
}

/// Thai message for an API error. Codes with a design token use [seaErrorText]
/// (`network` → `error.network`, unknown codes → `error.unknown`).
String errorText(ApiException e) => _notInTokensYet[e.code] ?? seaErrorText(_aliases[e.code] ?? e.code, thai: true);

const _aliases = {'forbidden_extra_cost': 'forbidden'};

/// Partner-only API errors that have no `error.*` key in packages/design-tokens/strings.json yet.
/// TODO(PM): add these to strings.json, then delete this map.
const _notInTokensYet = {
  'new_boat_required': 'ต้องระบุรอบเรือและวันที่ใหม่',
  'invalid_new_boat': 'รอบเรือต้องเป็นเวลา HH:MM',
  'invalid_new_boat_date': 'วันที่ไม่ถูกต้อง',
  'overnight_details_required': 'กรอกชื่อที่พัก จำนวนห้อง และราคาต่อห้อง',
  'booking_not_confirmed': 'การจองนี้ยังไม่ยืนยัน (ยังไม่ชำระเงิน)',
  'resort_not_linked': 'บัญชีนี้ยังไม่ได้ผูกกับรีสอร์ต',
};

/// Makes [AppState] available to the widget tree.
class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child}) : super(notifier: state);

  static AppState of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;
}
