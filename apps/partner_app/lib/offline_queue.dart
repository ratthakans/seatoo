import 'dart:async';
import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// A check-in that couldn't reach the server (weak signal at the pier).
/// Tagged with the user who tapped it, so another account on the same phone never sends it.
class PendingCheckIn {
  final String bookingCode;
  final CheckInPoint point;
  final DateTime queuedAt;
  final String? userId;
  const PendingCheckIn(this.bookingCode, this.point, this.queuedAt, [this.userId]);

  String get key => '$bookingCode|${point.name}';

  Map<String, dynamic> toJson() => {
    'code': bookingCode,
    'point': point.name,
    'at': queuedAt.toIso8601String(),
    'user': ?userId,
  };

  static PendingCheckIn? fromJson(Map<String, dynamic> j) {
    final point = CheckInPoint.values.where((p) => p.name == j['point']).firstOrNull;
    final code = j['code'];
    if (point == null || code is! String) return null;
    final user = j['user'];
    return PendingCheckIn(code, point, DateTime.tryParse('${j['at']}') ?? DateTime.now(), user is String ? user : null);
  }
}

/// Persists failed check-ins and retries them. The check-in API is idempotent,
/// so sending one twice is harmless.
class OfflineQueue extends ChangeNotifier {
  OfflineQueue(this._api);

  static const _prefsKey = 'pending_checkins';
  final SeatooApi _api;
  final Map<String, PendingCheckIn> _items = {};
  Timer? _timer;
  bool _flushing = false;
  String? _owner;

  /// The signed-in user. Items queued by someone else are dropped (never sent under this account).
  /// `null` (signed out after a 401) keeps the queue so the same Host can sign back in and send it.
  Future<void> setOwner(String? userId) async {
    _owner = userId;
    if (userId == null) return;
    final before = _items.length;
    _items.removeWhere((_, p) => p.userId != null && p.userId != userId);
    if (_items.length != before) {
      await _save();
      notifyListeners();
    }
  }

  /// Sign-out: forget everything queued on this phone.
  Future<void> clear() async {
    _owner = null;
    if (_items.isEmpty) return;
    _items.clear();
    await _save();
    notifyListeners();
  }

  List<PendingCheckIn> get items => _items.values.toList();
  bool isPending(String code, CheckInPoint point) => _items.containsKey('$code|${point.name}');

  Future<void> load() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      for (final raw in prefs.getStringList(_prefsKey) ?? const <String>[]) {
        final p = PendingCheckIn.fromJson(Map<String, dynamic>.from(jsonDecode(raw) as Map));
        if (p != null) _items[p.key] = p;
      }
    } catch (_) {
      /* corrupt or unavailable prefs: start empty */
    }
    if (_owner != null) await setOwner(_owner);
    _timer ??= Timer.periodic(const Duration(seconds: 20), (_) => flush());
    notifyListeners();
  }

  Future<void> _save() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setStringList(_prefsKey, _items.values.map((p) => jsonEncode(p.toJson())).toList());
    } catch (_) {}
  }

  /// Try now; on a network failure keep it queued. Throws non-network API errors.
  Future<CheckInResult?> checkIn(String code, CheckInPoint point) async {
    try {
      final r = await _api.checkIn(code, point);
      if (_items.remove('$code|${point.name}') != null) await _save();
      notifyListeners();
      return r;
    } on ApiException catch (e) {
      if (!e.isNetwork) rethrow;
      final p = PendingCheckIn(code, point, DateTime.now(), _owner);
      _items[p.key] = p;
      await _save();
      notifyListeners();
      return null;
    }
  }

  /// Retry everything queued. Drops items the server rejects for good (e.g. booking cancelled).
  Future<int> flush() async {
    if (_flushing || _items.isEmpty || _api.token == null || _owner == null) return 0;
    _flushing = true;
    var sent = 0;
    try {
      for (final p in items) {
        try {
          await _api.checkIn(p.bookingCode, p.point);
          _items.remove(p.key);
          sent++;
        } on ApiException catch (e) {
          if (e.isNetwork) break; // still offline — try again later
          if (e.isUnauthorized) break;
          _items.remove(p.key); // permanent rejection
        }
      }
      await _save();
    } finally {
      _flushing = false;
      notifyListeners();
    }
    return sent;
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}
