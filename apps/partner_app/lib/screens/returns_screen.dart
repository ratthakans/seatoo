import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';

/// Host / Ops screen for confirming return boats from Koh Lipe (P-18, parity with Backoffice HostReturns).
class ReturnsScreen extends StatefulWidget {
  const ReturnsScreen({super.key});

  @override
  State<ReturnsScreen> createState() => _ReturnsScreenState();
}

class _ReturnsScreenState extends State<ReturnsScreen> {
  String _date = addDaysIso(bangkokToday(), 1);
  ReturnsDay? _day;
  ApiException? _error;
  bool _loading = true;
  String? _busy;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_day == null && _error == null) _load();
  }

  Future<void> _load() async {
    final app = AppScope.of(context);
    setState(() => _loading = true);
    try {
      final day = await app.api.returns(date: _date);
      if (!mounted) return;
      setState(() {
        _day = day;
        _error = null;
      });
    } on ApiException catch (e) {
      if (e.isUnauthorized) return app.handleUnauthorized();
      if (mounted) setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _confirm(OpsBooking b, String boat) async {
    final app = AppScope.of(context);
    setState(() => _busy = '${b.code}|$boat');
    try {
      await app.api.confirmReturnBoat(b.code, boat);
      if (!mounted) return;
      showSnack(context, '${b.code} · ยืนยันเรือกลับ $boat แล้ว');
      await _load();
    } on ApiException catch (e) {
      if (mounted) showSnack(context, errorText(e), error: true);
    } finally {
      if (mounted) setState(() => _busy = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final day = _day;
    final today = bangkokToday();
    final tomorrow = addDaysIso(today, 1);
    return Column(
      children: [
        Container(
          color: SeaColors.surface,
          padding: const EdgeInsets.symmetric(horizontal: SeaSpace.md, vertical: 8),
          child: Row(
            children: [
              ChoiceChip(label: const Text('วันนี้'), selected: _date == today, onSelected: (_) => _setDate(today)),
              const SizedBox(width: 8),
              ChoiceChip(
                label: const Text('พรุ่งนี้'),
                selected: _date == tomorrow,
                onSelected: (_) => _setDate(tomorrow),
              ),
              const Spacer(),
              Text(
                '${thaiDate(_date)} · ${day?.pax ?? 0} ท่าน',
                style: SeaType.style(SeaType.small, weight: FontWeight.w600, color: SeaColors.navy),
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _load,
            child: _loading && day == null
                ? const MessageView(icon: Icons.hourglass_empty, text: 'กำลังโหลดรายการขากลับ…')
                : _error != null && day == null
                ? MessageView(icon: Icons.cloud_off, text: errorText(_error!), onRetry: _load)
                : (day?.bookings.isEmpty ?? true)
                ? const MessageView(icon: Icons.directions_boat, text: 'ไม่มีแขกเดินทางกลับในวันนี้')
                : ListView(
                    padding: const EdgeInsets.only(top: 8, bottom: 24),
                    children: [
                      for (final b in day!.bookings)
                        Card(
                          child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        '${b.contactName} · ${b.pax} ท่าน',
                                        style: SeaType.style(SeaType.body, weight: FontWeight.w700),
                                      ),
                                    ),
                                    Pill(
                                      b.returnConfirmedBy != null
                                          ? seaLabel('return.confirmed', thai: true)
                                          : b.returnBoat != null
                                          ? seaLabel('return.unconfirmed', thai: true)
                                          : seaLabel('return.unchosen', thai: true),
                                      color: b.returnConfirmedBy != null
                                          ? SeaColors.ok
                                          : b.returnBoat != null
                                          ? SeaColors.warn
                                          : SeaColors.danger,
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${b.code} · โทร ${b.contactPhone}',
                                  style: SeaType.style(SeaType.small, color: SeaColors.muted),
                                ),
                                if (b.returnReminderFailed)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 4),
                                    child: Text(
                                      seaLabel('return.reminder_failed', thai: true),
                                      style: SeaType.style(SeaType.caption, color: SeaColors.danger),
                                    ),
                                  ),
                                const SizedBox(height: 10),
                                Wrap(
                                  spacing: 8,
                                  children: [
                                    for (final boat in seatooReturnBoats)
                                      ChoiceChip(
                                        selected: b.returnBoat == boat,
                                        label: Text('เรือ $boat'),
                                        onSelected: _busy != null ? null : (_) => _confirm(b, boat),
                                      ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
          ),
        ),
      ],
    );
  }

  void _setDate(String d) {
    if (d == _date) return;
    setState(() {
      _date = d;
      _day = null;
    });
    _load();
  }
}
