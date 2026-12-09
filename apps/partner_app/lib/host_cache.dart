import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:seatoo_api/seatoo_api.dart';

import 'ui.dart' show addDaysIso, bangkokToday;

/// A Host day list saved on the phone, and when it came from the server.
class CachedDay {
  final OpsBookingsPage page;
  final DateTime savedAt;
  const CachedDay(this.page, this.savedAt);
}

/// Last loaded Host list for today and tomorrow (R-14), so the pier still works with no signal.
///
/// Kept in secure storage (guest names + phone numbers). Only today/tomorrow are kept; older days
/// are dropped on every save. Passenger ID numbers are never stored (the Marine manifest is not cached).
class HostCache {
  HostCache(this._storage, {String Function()? today}) : _today = today ?? bangkokToday;

  static const _key = 'host_days_cache';
  final FlutterSecureStorage _storage;
  final String Function() _today;

  bool keeps(String date) {
    final today = _today();
    return date == today || date == addDaysIso(today, 1);
  }

  Future<Map<String, dynamic>> _readAll() async {
    try {
      final raw = await _storage.read(key: _key);
      if (raw == null) return {};
      final decoded = jsonDecode(raw);
      return decoded is Map ? Map<String, dynamic>.from(decoded) : {};
    } catch (_) {
      return {};
    }
  }

  Future<void> save(String date, OpsBookingsPage page, {DateTime? at}) async {
    if (!keeps(date)) return;
    final all = await _readAll();
    all.removeWhere((d, _) => !keeps(d));
    all[date] = {'savedAt': (at ?? DateTime.now()).toUtc().toIso8601String(), 'page': opsPageToJson(page)};
    try {
      await _storage.write(key: _key, value: jsonEncode(all));
    } catch (_) {
      /* storage unavailable: the app still works online */
    }
  }

  Future<CachedDay?> load(String date) async {
    if (!keeps(date)) return null;
    final entry = (await _readAll())[date];
    if (entry is! Map) return null;
    final savedAt = DateTime.tryParse('${entry['savedAt']}');
    final page = entry['page'];
    if (savedAt == null || page is! Map) return null;
    return CachedDay(OpsBookingsPage.fromJson(Map<String, dynamic>.from(page)), savedAt.toLocal());
  }

  Future<void> clear() async {
    try {
      await _storage.delete(key: _key);
    } catch (_) {}
  }
}

/// Same shape as `GET /api/v1/ops/bookings`, so [OpsBookingsPage.fromJson] reads it back.
/// Leaves out passenger ID numbers on purpose.
Map<String, dynamic> opsPageToJson(OpsBookingsPage p) => {
  'rows': [
    for (final r in p.rows)
      {
        'booking': _bookingToJson(r.booking),
        'trip': {
          'boat': r.trip.boat,
          'date': r.trip.date,
          if (r.trip.guarantee != null)
            'guarantee': {
              'id': r.trip.guarantee!.id,
              'status': r.trip.guarantee!.status,
              'cause': r.trip.guarantee!.cause,
            },
        },
      },
  ],
  'summary': {'bookings': p.bookings, 'pax': p.pax, 'lateRefunds': p.lateRefunds},
};

Map<String, dynamic> _bookingToJson(OpsBooking b) => {
  'code': b.code,
  'status': b.status,
  'contact': {'name': b.contactName, 'phone': b.contactPhone, 'whatsapp': ?b.whatsapp},
  'passengers': [
    for (final p in b.passengers) {'fullName': p.fullName, 'nationality': p.nationality},
  ],
  'date': b.date,
  'flight': {'code': b.flightCode, 'scheduledArrival': b.scheduledArrival},
  'boat': b.boat,
  'cutoff': b.cutoff,
  'returnDate': b.returnDate,
  'quote': {'pax': b.pax},
  if (b.resortSlug != null) 'source': {'type': 'resort', 'resortSlug': b.resortSlug},
  'checkIn': {for (final e in b.checkIn.entries) e.key.name: e.value.toJson()},
  'payment': {'lateRefundRequired': b.lateRefundRequired},
  'returnBoat': ?b.returnBoat,
  if (b.returnConfirmedBy != null) 'returnConfirmed': {'by': b.returnConfirmedBy},
  if (b.returnReminderFailed) 'returnReminder': {'sent': false},
  if (b.dispatch != null) 'dispatch': b.dispatch!.toJson(),
  'roomNumber': ?b.roomNumber,
};
