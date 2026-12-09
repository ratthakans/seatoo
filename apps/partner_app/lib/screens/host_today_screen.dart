import 'package:flutter/services.dart' show Clipboard, ClipboardData;
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';
import 'manifest_screen.dart';

/// SEATOO Host: travellers for a day grouped by the boat they'll actually take,
/// with airport / pier / beach check-in that survives a weak signal.
class HostTodayScreen extends StatefulWidget {
  const HostTodayScreen({super.key});

  @override
  State<HostTodayScreen> createState() => _HostTodayScreenState();
}

class _HostTodayScreenState extends State<HostTodayScreen> {
  String _date = bangkokToday();
  final _search = TextEditingController();
  OpsBookingsPage? _page;
  ApiException? _error;
  bool _loading = true;
  final Set<String> _busy = {};

  /// Set when the list on screen is the copy saved on the phone (no signal): when it was loaded.
  DateTime? _cachedAt;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_page == null && _error == null) _load();
  }

  Future<void> _load() async {
    final app = AppScope.of(context);
    setState(() => _loading = true);
    await app.queue.flush();
    final date = _date;
    try {
      final page = await app.api.opsBookings(date: date);
      if (!mounted || date != _date) return;
      setState(() {
        _page = page;
        _error = null;
        _cachedAt = null;
      });
      await app.hostCache.save(date, page);
    } on ApiException catch (e) {
      if (e.isUnauthorized) return app.handleUnauthorized();
      // No signal: show the last list saved on this phone (today / tomorrow only), with its time.
      final cached = e.isNetwork ? await app.hostCache.load(date) : null;
      if (!mounted || date != _date) return;
      setState(() {
        _error = e;
        if (cached != null) {
          _page = cached.page;
          _cachedAt = cached.savedAt;
        }
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _checkIn(OpsBooking b, CheckInPoint p) async {
    hapticTap();
    final app = AppScope.of(context);
    // Beach check-in closes the trip for the guest: confirm first (big buttons, one guest at a time).
    if (p == CheckInPoint.beach && !await _confirmBeach(app, b)) return;
    if (!mounted) return;
    final key = '${b.code}|${p.name}';
    setState(() => _busy.add(key));
    try {
      final r = await app.queue.checkIn(b.code, p);
      if (!mounted) return;
      if (r == null) {
        // Saved on the phone — not an error. The queue sends it when the signal is back.
        showSnack(
          context,
          app.t(
            'บันทึกแล้ว · ${b.contactName} — ไม่มีสัญญาณ จะส่งให้อัตโนมัติ',
            'Saved · ${b.contactName} — no signal, it will send automatically',
          ),
        );
      } else {
        _replace(r.booking);
        showSnack(
          context,
          r.alreadyCheckedIn
              ? app.t('เช็กอินไว้แล้วก่อนหน้านี้', 'Already checked in')
              : '${app.t('เช็กอินแล้ว', 'Checked in')}: ${_pointLabel(p, app.thai)} · ${b.contactName}',
        );
      }
    } on ApiException catch (e) {
      if (mounted) showSnack(context, errorText(e), error: true);
    } finally {
      if (mounted) setState(() => _busy.remove(key));
    }
  }

  Future<bool> _confirmBeach(AppState app, OpsBooking b) async {
    final ok = await showModalBottomSheet<bool>(
      context: context,
      showDragHandle: true,
      backgroundColor: SeaColors.surface,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  const Icon(Icons.beach_access, color: SeaColors.navy),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      '${_pointLabel(CheckInPoint.beach, app.thai)}?',
                      style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                '${b.contactName} · ${b.pax} ${app.t('ท่าน', 'pax')} · ${b.code}',
                style: SeaType.style(SeaType.body, weight: FontWeight.w700),
              ),
              const SizedBox(height: 4),
              Text(
                app.t('กดเมื่อแขกขึ้นฝั่งหลีเป๊ะแล้วเท่านั้น', 'Only when the guests are ashore on Koh Lipe.'),
                style: SeaType.style(SeaType.caption, color: SeaColors.muted),
              ),
              const SizedBox(height: 16),
              SizedBox(
                height: 56,
                child: FilledButton(
                  key: const Key('beach-confirm'),
                  style: FilledButton.styleFrom(backgroundColor: SeaColors.navy),
                  onPressed: () => Navigator.pop(ctx, true),
                  child: Text(seaLabel('action.confirm', thai: app.thai)),
                ),
              ),
              const SizedBox(height: 6),
              SizedBox(
                height: 48,
                child: TextButton(
                  key: const Key('beach-cancel'),
                  onPressed: () => Navigator.pop(ctx, false),
                  child: Text(seaLabel('action.back', thai: app.thai)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    return ok == true;
  }

  Future<void> _arrivalSync(OpsBooking b) async {
    hapticTap();
    final app = AppScope.of(context);
    final key = '${b.code}|sync';
    setState(() => _busy.add(key));
    try {
      final sent = await app.api.triggerArrivalSync(b.code);
      if (!mounted) return;
      showSnack(
        context,
        sent ? 'ส่ง LINE Arrival Sync แล้ว · ${b.contactName}' : 'บันทึก Arrival Sync แล้ว (รอตั้งค่า LINE key)',
      );
    } on ApiException catch (e) {
      if (mounted) showSnack(context, errorText(e), error: true);
    } finally {
      if (mounted) setState(() => _busy.remove(key));
    }
  }

  void _replace(OpsBooking updated) {
    final page = _page;
    if (page == null) return;
    final next = OpsBookingsPage(
      rows: [for (final r in page.rows) r.booking.code == updated.code ? OpsBookingRow(updated, r.trip) : r],
      bookings: page.bookings,
      pax: page.pax,
      lateRefunds: page.lateRefunds,
    );
    setState(() => _page = next);
    // Keep the saved copy in step with what the server just told us (keeps its original time if offline).
    AppScope.of(context).hostCache.save(_date, next, at: _cachedAt);
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context); // rebuild when the offline queue changes
    final page = _page;
    final todays =
        page?.rows
            .where(
              (r) => r.trip.date == _date && r.booking.status != 'cancelled' && r.booking.status != 'pending_payment',
            )
            .toList() ??
        [];
    final q = _search.text.trim().toLowerCase();
    final filtered = q.isEmpty
        ? todays
        : todays.where((r) {
            final b = r.booking;
            final hay =
                '${b.code} ${b.contactName} ${b.flightCode} ${b.dispatch?.vanPlate ?? ''} ${b.dispatch?.driverName ?? ''}'
                    .toLowerCase();
            return hay.contains(q);
          }).toList();
    final moved = page?.rows.where((r) => r.trip.date != _date).toList() ?? [];
    final byBoat = <String, List<OpsBookingRow>>{};
    for (final r in filtered) {
      byBoat.putIfAbsent(r.trip.boat, () => []).add(r);
    }
    final boats = byBoat.keys.toList()..sort();

    return Column(
      children: [
        _DateBar(
          date: _date,
          pax: todays.fold<int>(0, (s, r) => s + r.booking.pax),
          onChange: (d) {
            setState(() {
              _date = d;
              _page = null;
              _error = null;
              _cachedAt = null;
            });
            _load();
          },
        ),
        Container(
          color: SeaColors.surface,
          padding: const EdgeInsets.fromLTRB(SeaSpace.md, 0, SeaSpace.md, 10),
          child: TextField(
            controller: _search,
            onChanged: (_) => setState(() {}),
            decoration: InputDecoration(
              hintText: app.t('ค้นหาด่วน: ชื่อแขก, ST-, ไฟลท์, ทะเบียนรถ…', 'Quick search: guest, ST-, flight, plate…'),
              prefixIcon: const Icon(Icons.search, size: 18),
              suffixIcon: _search.text.isNotEmpty
                  ? IconButton(
                      icon: const Icon(Icons.clear, size: 18),
                      onPressed: () {
                        _search.clear();
                        setState(() {});
                      },
                    )
                  : null,
            ),
          ),
        ),
        const Divider(height: 1),
        if (_cachedAt != null && page != null) _CachedBanner(savedAt: _cachedAt!, onRetry: _load),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _load,
            child: _loading && page == null
                ? ListView(
                    padding: const EdgeInsets.only(top: 12),
                    children: const [
                      SeaSkeletonCard(height: 112),
                      SeaSkeletonCard(height: 112),
                      SeaSkeletonCard(height: 112),
                    ],
                  )
                : _error != null && page == null
                ? MessageView(icon: Icons.cloud_off, text: errorText(_error!), onRetry: _load)
                : filtered.isEmpty && moved.isEmpty
                ? MessageView(
                    icon: q.isNotEmpty ? Icons.search_off : Icons.beach_access,
                    text: q.isNotEmpty
                        ? app.t('ไม่พบแขกที่ตรงกับคำค้นหา', 'No matching guests')
                        : app.t('ไม่มีผู้เดินทางในวันนี้', 'No travellers today'),
                  )
                : ListView(
                    padding: const EdgeInsets.only(bottom: 24),
                    children: [
                      for (final boat in boats) ...[
                        _BoatHeader(
                          boat: boat,
                          pax: byBoat[boat]!.fold(0, (s, r) => s + r.booking.pax),
                          onManifest: () => Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ManifestScreen(api: app.api, date: _date, boat: boat),
                            ),
                          ),
                        ),
                        for (final r in byBoat[boat]!)
                          _BookingCard(
                            row: r,
                            isPending: (p) => app.queue.isPending(r.booking.code, p),
                            isBusy: (p) => _busy.contains('${r.booking.code}|${p.name}'),
                            syncing: _busy.contains('${r.booking.code}|sync'),
                            points: _pointsFor(app.user?.role),
                            onCheckIn: (p) => _checkIn(r.booking, p),
                            onArrivalSync: () => _arrivalSync(r.booking),
                          ),
                      ],
                      if (moved.isNotEmpty) ...[
                        const Padding(
                          padding: EdgeInsets.fromLTRB(16, 20, 16, 4),
                          child: Text(
                            'ย้ายไปวันอื่นแล้ว',
                            style: TextStyle(fontWeight: FontWeight.w700, color: SeaColors.muted),
                          ),
                        ),
                        for (final r in moved)
                          ListTile(
                            dense: true,
                            leading: const Icon(Icons.event_repeat, color: SeaColors.sea),
                            title: Text('${r.booking.contactName} · ${r.booking.pax} ท่าน'),
                            subtitle: Text('${r.booking.code} → เรือ ${r.trip.boat} ${thaiDate(r.trip.date)}'),
                          ),
                      ],
                    ],
                  ),
          ),
        ),
      ],
    );
  }
}

String _pointLabel(CheckInPoint p, [bool thai = true]) => seaLabel('checkin.${p.name}', thai: thai);

/// Steps the Host does, in order. The pier Host only checks guests in at the pier and the beach
/// (Gate 4 is the driver's link); admin keeps the airport step for support.
List<CheckInPoint> _pointsFor(UserRole? role) => role == UserRole.pier
    ? const [CheckInPoint.pier, CheckInPoint.beach]
    : const [CheckInPoint.airport, CheckInPoint.pier, CheckInPoint.beach];

class _CachedBanner extends StatelessWidget {
  const _CachedBanner({required this.savedAt, required this.onRetry});
  final DateTime savedAt;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    return Material(
      key: const Key('cached-banner'),
      color: SeaColors.warn.withValues(alpha: 0.12),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(SeaSpace.md, 4, 4, 4),
        child: Row(
          children: [
            const Icon(Icons.cloud_off, size: 18, color: SeaColors.warn),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                app.t('ไม่มีสัญญาณ · ข้อมูลเมื่อ ${hhmm(savedAt)} น.', 'No signal · data from ${hhmm(savedAt)}'),
                style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.warn),
              ),
            ),
            TextButton(
              onPressed: onRetry,
              child: Text(seaLabel('action.retry', thai: app.thai)),
            ),
          ],
        ),
      ),
    );
  }
}

IconData _pointIcon(CheckInPoint p) => switch (p) {
  CheckInPoint.airport => Icons.flight_land,
  CheckInPoint.pier => Icons.anchor,
  CheckInPoint.beach => Icons.beach_access,
};

class _DateBar extends StatelessWidget {
  const _DateBar({required this.date, required this.pax, required this.onChange});
  final String date;
  final int pax;
  final ValueChanged<String> onChange;

  @override
  Widget build(BuildContext context) => Material(
    color: Colors.white,
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
      child: Row(
        children: [
          IconButton(
            tooltip: 'วันก่อน',
            icon: const Icon(Icons.chevron_left),
            onPressed: () => onChange(addDaysIso(date, -1)),
          ),
          Expanded(
            child: InkWell(
              onTap: () => onChange(bangkokToday()),
              child: Column(
                children: [
                  Text(thaiDate(date), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                  Text(
                    date == bangkokToday() ? 'วันนี้ · $pax ท่าน' : '$pax ท่าน · แตะเพื่อกลับวันนี้',
                    style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                  ),
                ],
              ),
            ),
          ),
          IconButton(
            tooltip: 'วันถัดไป',
            icon: const Icon(Icons.chevron_right),
            onPressed: () => onChange(addDaysIso(date, 1)),
          ),
        ],
      ),
    ),
  );
}

class _BoatHeader extends StatelessWidget {
  const _BoatHeader({required this.boat, required this.pax, required this.onManifest});
  final String boat;
  final int pax;
  final VoidCallback onManifest;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 16, 8, 4),
    child: Row(
      children: [
        const Icon(Icons.directions_boat, color: SeaColors.navy),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            'เรือ $boat',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
          ),
        ),
        const SizedBox(width: 8),
        Pill('$pax ท่าน', color: SeaColors.navy),
        const Spacer(),
        TextButton.icon(
          onPressed: onManifest,
          icon: const Icon(Icons.list_alt, size: 18),
          label: const Text('Manifest'),
        ),
      ],
    ),
  );
}

class _BookingCard extends StatelessWidget {
  const _BookingCard({
    required this.row,
    required this.isPending,
    required this.isBusy,
    required this.syncing,
    required this.points,
    required this.onCheckIn,
    required this.onArrivalSync,
  });
  final OpsBookingRow row;
  final bool Function(CheckInPoint) isPending;
  final bool Function(CheckInPoint) isBusy;
  final bool syncing;
  final List<CheckInPoint> points;
  final void Function(CheckInPoint) onCheckIn;
  final VoidCallback onArrivalSync;

  @override
  Widget build(BuildContext context) {
    final b = row.booking;
    final g = row.trip.guarantee;
    return Card(
      key: Key('booking-${b.code}'),
      color: Colors.white,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    '${b.contactName} · ${b.pax} ท่าน',
                    style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                  ),
                ),
                if (g != null) Pill(guaranteeLabel(g.status), color: guaranteeTone(g.status)),
                if (b.status == 'completed')
                  Padding(
                    padding: const EdgeInsets.only(left: 6),
                    child: Pill(bookingLabel(b.status), color: seaTone('booking', b.status)),
                  ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              '${b.code} · ${b.flightCode} ลง ${b.scheduledArrival} · ตัดรับ ${b.cutoff}${b.roomNumber != null ? ' · ${b.roomNumber}' : ''}',
              style: const TextStyle(color: SeaColors.muted, fontSize: 13),
            ),
            if (b.passengers.length > 1 || (b.passengers.isNotEmpty && b.passengers.first.fullName != b.contactName))
              Text(b.passengers.map((p) => p.fullName).join(', '), style: const TextStyle(fontSize: 13)),
            if (b.contactPhone.isNotEmpty)
              InkWell(
                onTap: () {
                  hapticTap();
                  Clipboard.setData(ClipboardData(text: b.contactPhone));
                  showSnack(context, 'คัดลอกเบอร์ ${b.contactPhone} แล้ว');
                },
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 2),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'โทร ${b.contactPhone}${b.whatsapp != null ? ' · WhatsApp ${b.whatsapp}' : ''}',
                        style: const TextStyle(fontSize: 13, color: SeaColors.sea),
                      ),
                      const SizedBox(width: 4),
                      const Icon(Icons.copy, size: 13, color: SeaColors.sea),
                    ],
                  ),
                ),
              ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                if (b.dispatch != null)
                  Pill(
                    '${b.dispatch!.driverName} (${b.dispatch!.vanPlate}) · ${seaLabel('dispatch.${b.dispatch!.status}', thai: true)}',
                    color: SeaColors.sea,
                    icon: Icons.directions_bus,
                  ),
                ActionChip(
                  avatar: syncing
                      ? const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2))
                      : const Icon(Icons.notifications_active, size: 16, color: SeaColors.ok),
                  label: const Text('ส่ง LINE Arrival Sync'),
                  onPressed: syncing ? null : onArrivalSync,
                ),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                for (final p in points) ...[
                  Expanded(
                    child: _CheckInButton(
                      point: p,
                      mark: b.checkIn[p],
                      pending: isPending(p),
                      busy: isBusy(p),
                      // In order: beach only after the pier step is done (or saved offline).
                      locked:
                          p == CheckInPoint.beach &&
                          b.checkIn[CheckInPoint.pier] == null &&
                          !isPending(CheckInPoint.pier),
                      onTap: () => onCheckIn(p),
                    ),
                  ),
                  if (p != points.last) const SizedBox(width: 6),
                ],
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _CheckInButton extends StatelessWidget {
  const _CheckInButton({
    required this.point,
    required this.mark,
    required this.pending,
    required this.busy,
    required this.locked,
    required this.onTap,
  });
  final CheckInPoint point;
  final CheckInMark? mark;
  final bool pending;
  final bool busy;
  final bool locked;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final done = mark != null;
    // Saved offline counts as done for the Host (green, not red); the queue sends it later.
    final color = done || pending
        ? SeaColors.ok
        : locked
        ? SeaColors.muted
        : SeaColors.navy;
    final label = done
        ? '${_pointLabel(point, app.thai)} ${hhmm(mark!.at)}'
        : pending
        ? app.t('บันทึกแล้ว · รอส่ง', 'Saved · sending')
        : _pointLabel(point, app.thai);
    return SizedBox(
      height: 56,
      child: OutlinedButton(
        key: Key('checkin-${point.name}'),
        onPressed: done || pending || busy || locked ? null : onTap,
        style: OutlinedButton.styleFrom(
          foregroundColor: color,
          backgroundColor: done || pending ? SeaColors.ok.withValues(alpha: 0.08) : null,
          side: BorderSide(color: color.withValues(alpha: 0.6)),
          padding: const EdgeInsets.symmetric(horizontal: 4),
          disabledForegroundColor: color,
        ),
        child: busy
            ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
            : Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    done
                        ? Icons.check_circle
                        : pending
                        ? Icons.cloud_upload
                        : _pointIcon(point),
                    size: 18,
                  ),
                  Text(label, style: SeaType.style(SeaType.caption), maxLines: 1, overflow: TextOverflow.ellipsis),
                ],
              ),
      ),
    );
  }
}
