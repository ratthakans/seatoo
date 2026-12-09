import 'package:flutter/services.dart' show Clipboard, ClipboardData;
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
    hapticTap();
    final app = AppScope.of(context);
    setState(() => _busy = '${b.code}|$boat');
    try {
      await app.api.confirmReturnBoat(b.code, boat);
      if (!mounted) return;
      showSnack(context, '${b.code} · ${app.t('ยืนยันเรือกลับ $boat แล้ว', 'Return boat $boat confirmed')}');
      await _load();
    } on ApiException catch (e) {
      if (mounted) showSnack(context, errorText(e), error: true);
    } finally {
      if (mounted) setState(() => _busy = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final day = _day;
    final today = bangkokToday();
    final tomorrow = addDaysIso(today, 1);
    return Column(
      children: [
        Container(
          width: double.infinity,
          color: SeaColors.surface,
          padding: const EdgeInsets.symmetric(horizontal: SeaSpace.md, vertical: 8),
          child: Wrap(
            spacing: 8,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            alignment: WrapAlignment.spaceBetween,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: [
                  ChoiceChip(
                    label: Text(app.t('วันนี้', 'Today')),
                    selected: _date == today,
                    onSelected: (_) => _setDate(today),
                  ),
                  ChoiceChip(
                    label: Text(app.t('พรุ่งนี้', 'Tomorrow')),
                    selected: _date == tomorrow,
                    onSelected: (_) => _setDate(tomorrow),
                  ),
                ],
              ),
              Text(
                '${thaiDate(_date)} · ${day?.pax ?? 0} ${app.t('ท่าน', 'pax')}',
                style: SeaType.style(SeaType.small, weight: FontWeight.w600, color: SeaColors.navy),
              ),
            ],
          ),
        ),
        const Divider(height: 1),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _load,
            child: _loading && day == null
                ? ListView(
                    padding: const EdgeInsets.only(top: 12),
                    children: const [SeaSkeletonCard(height: 112), SeaSkeletonCard(height: 112)],
                  )
                : _error != null && day == null
                ? MessageView(icon: Icons.cloud_off, text: errorText(_error!), onRetry: _load)
                : (day?.bookings.isEmpty ?? true)
                ? MessageView(
                    icon: Icons.directions_boat,
                    text: _date == today
                        ? app.t('ไม่มีแขกเดินทางกลับในวันนี้', 'No return guests today')
                        : app.t('ไม่มีแขกเดินทางกลับในวันที่เลือก', 'No return guests on this date'),
                  )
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
                                        '${b.contactName} · ${b.pax} ${app.t('ท่าน', 'pax')}',
                                        style: SeaType.style(SeaType.body, weight: FontWeight.w700),
                                      ),
                                    ),
                                    Pill(
                                      b.returnConfirmedBy != null
                                          ? seaLabel('return.confirmed', thai: app.thai)
                                          : b.returnBoat != null
                                          ? seaLabel('return.unconfirmed', thai: app.thai)
                                          : seaLabel('return.unchosen', thai: app.thai),
                                      color: b.returnConfirmedBy != null
                                          ? SeaColors.ok
                                          : b.returnBoat != null
                                          ? SeaColors.warn
                                          : SeaColors.danger,
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                InkWell(
                                  onTap: () {
                                    hapticTap();
                                    Clipboard.setData(ClipboardData(text: b.contactPhone));
                                    showSnack(
                                      context,
                                      app.t('คัดลอกเบอร์ ${b.contactPhone} แล้ว', 'Copied ${b.contactPhone}'),
                                    );
                                  },
                                  child: Padding(
                                    padding: const EdgeInsets.symmetric(vertical: 2),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          '${b.code} · ${b.contactPhone}',
                                          style: SeaType.style(SeaType.small, color: SeaColors.sea),
                                        ),
                                        const SizedBox(width: 4),
                                        const Icon(Icons.copy, size: 13, color: SeaColors.sea),
                                      ],
                                    ),
                                  ),
                                ),
                                if (b.returnReminderFailed)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 4),
                                    child: Text(
                                      seaLabel('return.reminder_failed', thai: app.thai),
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
                                        label: Text('${app.t('เรือ', 'Boat')} $boat'),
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
