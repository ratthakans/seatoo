import 'dart:async';
import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_tokens/seatoo_tokens.dart';

import 'host_cache.dart';
import 'offline_queue.dart';

/// API base URL. Override at build time:
///   flutter run --dart-define=API_BASE_URL=https://seatoo.co
/// The iOS simulator reaches the Mac's dev server at localhost.
const apiBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'http://localhost:3000');

/// App-wide state: API client, signed-in user, offline check-in queue, cached Host lists.
///
/// Weak signal at the pier (R-4): the user is saved next to the token, so the app opens Home from
/// the phone, then refreshes `/me` in the background. Only a 401 signs the user out.
class AppState extends ChangeNotifier {
  AppState({SeatooApi? api, FlutterSecureStorage? storage})
    : api = api ?? SeatooApi(baseUrl: apiBaseUrl),
      _storage = storage ?? const FlutterSecureStorage();

  static const _tokenKey = 'seatoo_token';
  static const _userKey = 'seatoo_user';

  final SeatooApi api;
  final FlutterSecureStorage _storage;
  late final OfflineQueue queue = OfflineQueue(api)..addListener(notifyListeners);
  late final HostCache hostCache = HostCache(_storage);

  User? user;
  bool restoring = true;
  bool thai = true;

  /// A refresh of `/me` is running (used by the "waiting for signal" screen).
  bool checking = false;

  /// Saved token but no saved user and no signal (sessions from before R-4): wait, don't sign out.
  bool get waitingForSignal => _savedTokenOnly && user == null && api.token != null && !restoring;
  bool _savedTokenOnly = false;

  String t(String th, String en) => thai ? th : en;

  void setThai(bool value) {
    if (thai == value) return;
    thai = value;
    notifyListeners();
  }

  /// Restore a saved session on launch. Opens from the saved user without waiting for the network.
  Future<void> restore() async {
    try {
      final token = await _storage.read(key: _tokenKey);
      if (token != null) {
        api.token = token;
        _savedTokenOnly = true;
        final saved = _decodeUser(await _storage.read(key: _userKey));
        if (saved != null && canUseApp(saved)) _setUser(saved);
      }
    } catch (_) {
      // storage unavailable — stay signed out
    }
    await queue.load();
    restoring = false;
    notifyListeners();
    if (api.token != null) await refreshUser();
  }

  /// Background `/me`. 401 → sign out; no signal → keep the saved user (or keep waiting).
  Future<void> refreshUser() async {
    if (api.token == null || checking) return;
    checking = true;
    notifyListeners();
    try {
      final fresh = await api.me();
      if (!canUseApp(fresh)) {
        checking = false;
        await signOut();
        return;
      }
      _setUser(fresh);
      await _saveUser(fresh);
      unawaited(queue.flush());
    } on ApiException catch (e) {
      if (e.isUnauthorized) await _clear();
    } catch (_) {
      /* keep what we have */
    } finally {
      checking = false;
      notifyListeners();
    }
  }

  void _setUser(User u) {
    user = u;
    _savedTokenOnly = false;
    unawaited(queue.setOwner(u.id));
  }

  /// Returns null on success, or a Thai error message.
  Future<String?> signIn(String phone, String otp) async {
    try {
      final s = await api.verifyOtp(phone, otp);
      if (!canUseApp(s.user)) {
        await api.logout();
        return seaErrorText('guest_account', thai: true);
      }
      await _storage.write(key: _tokenKey, value: s.token);
      await _saveUser(s.user);
      _setUser(s.user);
      notifyListeners();
      return null;
    } on ApiException catch (e) {
      return errorText(e);
    }
  }

  /// Sign-out by the user: also forgets queued check-ins and the cached Host lists on this phone.
  Future<void> signOut() async {
    try {
      await api.logout();
    } catch (_) {
      /* offline logout still clears locally */
    }
    await queue.clear();
    await _clear();
  }

  Future<void> _saveUser(User u) async {
    try {
      await _storage.write(key: _userKey, value: jsonEncode(userToJson(u)));
    } catch (_) {}
  }

  Future<void> _clear() async {
    api.token = null;
    user = null;
    _savedTokenOnly = false;
    await queue.setOwner(null);
    try {
      await _storage.delete(key: _tokenKey);
      await _storage.delete(key: _userKey);
    } catch (_) {}
    await hostCache.clear();
    notifyListeners();
  }

  @override
  void dispose() {
    queue.dispose();
    super.dispose();
  }

  /// Call when any request returns 401 so the user lands back on sign-in.
  /// Queued check-ins stay (tagged with the user) so the same Host can sign back in and send them.
  Future<void> handleUnauthorized() => _clear();
}

/// Guests can't use the Partner app. Partner roles — and roles this app doesn't know yet — can sign in;
/// unknown roles see a "no access" screen instead of someone else's tools.
bool canUseApp(User u) => u.role != UserRole.traveler;

Map<String, dynamic> userToJson(User u) => {
  'id': u.id,
  'phone': u.phone,
  'name': u.name,
  'role': u.role.name,
  'resortSlug': ?u.resortSlug,
};

User? _decodeUser(String? raw) {
  if (raw == null) return null;
  try {
    final j = jsonDecode(raw);
    if (j is! Map) return null;
    final u = User.fromJson(Map<String, dynamic>.from(j));
    return u.id.isEmpty ? null : u;
  } catch (_) {
    return null;
  }
}

/// Thai message for an API error. Codes with a design token use [seaErrorText]
/// (`network` → `error.network`, unknown codes → `error.unknown`).
String errorText(ApiException e) => seaErrorText(_aliases[e.code] ?? e.code, thai: true);

const _aliases = {'forbidden_extra_cost': 'forbidden'};

/// Makes [AppState] available to the widget tree.
class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child}) : super(notifier: state);

  static AppState of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;
}
