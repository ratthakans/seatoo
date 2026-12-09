import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';

/// Master Edition v8.0 (M-4): Driver screen for HDY Gate 4 Auto-Dispatch.
/// Shows the day's van runs (PDPA-minimized: first name, pax, flight, boat — no phone/ID/money)
/// with 1-tap milestone buttons: At Gate 4 → Picked up → Arrived at Pak Bara pier.
class DriverScreen extends StatefulWidget {
  const DriverScreen({super.key});

  @override
  State<DriverScreen> createState() => _DriverScreenState();
}

class _DriverScreenState extends State<DriverScreen> {
  String _date = bangkokToday();
  DriverRunsDay? _day;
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
      final day = await app.api.driverRuns(date: _date);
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

  Future<void> _tap(String code, String event) async {
    hapticTap();
    final app = AppScope.of(context);
    setState(() => _busy = '$code|$event');
    try {
      await app.api.recordDriverEvent(code, event);
      if (!mounted) return;
      showSnack(context, '$code · ${seaLabel('dispatch.$event', thai: app.thai)} ✓');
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
                    selected: _date == addDaysIso(today, 1),
                    onSelected: (_) => _setDate(addDaysIso(today, 1)),
                  ),
                ],
              ),
              Text(
                '${thaiDate(_date)} · ${day?.pax ?? 0} ${app.t('คน', 'pax')}',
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
                    children: const [SeaSkeletonCard(height: 120), SeaSkeletonCard(height: 120)],
                  )
                : _error != null && day == null
                ? MessageView(icon: Icons.wifi_off, text: errorText(_error!), onRetry: _load)
                : (day?.runs.isEmpty ?? true)
                ? MessageView(
                    icon: Icons.local_taxi,
                    text: _date == today
                        ? app.t('ไม่มีรอบรับส่งในวันนี้', 'No runs today')
                        : app.t('ไม่มีรอบรับส่งในวันที่เลือก', 'No runs on this date'),
                  )
                : ListView(
                    padding: const EdgeInsets.only(top: 8, bottom: 24),
                    children: [for (final run in day!.runs) _RunCard(run: run, busy: _busy, onTap: _tap)],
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

class _RunCard extends StatelessWidget {
  const _RunCard({required this.run, required this.busy, required this.onTap});
  final DriverRun run;
  final String? busy;
  final void Function(String code, String event) onTap;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final toPier = run.direction == 'to_pier';
    final heading = toPier
        ? app.t('HDY Gate 4 → ปากบารา · เรือ ${run.boat ?? '-'}', 'HDY Gate 4 → Pak Bara · Boat ${run.boat ?? '-'}')
        : run.boat != null
        ? app.t(
            'ปากบารา → สนามบิน · ออกหลีเป๊ะ ${run.boat} (+1.5 ชม.)',
            'Pak Bara → HDY · leaves Lipe ${run.boat} (+1.5h)',
          )
        : app.t('ปากบารา → สนามบิน · ยังไม่ระบุเรือกลับ', 'Pak Bara → HDY · return boat TBD');
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(toPier ? Icons.flight_land : Icons.flight_takeoff, size: 18, color: SeaColors.navy),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(heading, style: SeaType.style(SeaType.body, weight: FontWeight.w700)),
                ),
                Pill('${run.pax} ${app.t('คน', 'pax')}', color: SeaColors.sea),
              ],
            ),
            const Divider(height: 20),
            for (final b in run.bookings) ...[
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '${b.leadName} · ${b.pax} ${app.t('ท่าน', 'pax')}',
                      style: SeaType.style(SeaType.body, weight: FontWeight.w600),
                    ),
                  ),
                  Text(b.code, style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
                ],
              ),
              if (b.flightCode != null)
                Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Text(
                    '${app.t('ไฟล์ท', 'Flight')} ${b.flightCode} ${app.t('ลง', 'arr.')} ${b.scheduledArrival ?? ''} · ${b.dispatch != null ? seaLabel('dispatch.${b.dispatch!.status}', thai: app.thai) : 'Gate 4'}',
                    style: SeaType.style(SeaType.small, color: SeaColors.muted),
                  ),
                ),
              if (toPier) ...[
                const SizedBox(height: 10),
                Builder(
                  builder: (_) {
                    final st = b.dispatch?.status;
                    final step1Done = st == 'at_gate_4' || st == 'picked_up' || st == 'arrived_pier' || b.checkedIn;
                    final step2Done = b.checkedIn || st == 'picked_up' || st == 'arrived_pier';
                    final step3Done = st == 'arrived_pier';
                    return Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        _StepBtn(
                          label: app.t('1. ถึง Gate 4', '1. At Gate 4'),
                          done: step1Done,
                          enabled: !step1Done,
                          busy: busy == '${b.code}|at_gate_4',
                          onPressed: () => onTap(b.code, 'at_gate_4'),
                        ),
                        _StepBtn(
                          label: app.t('2. รับขึ้นรถแล้ว', '2. Picked up'),
                          done: step2Done,
                          enabled: step1Done && !step2Done,
                          busy: busy == '${b.code}|picked_up',
                          onPressed: () => onTap(b.code, 'picked_up'),
                        ),
                        _StepBtn(
                          label: app.t('3. ถึงท่าเรือ', '3. At Pier'),
                          done: step3Done,
                          enabled: step2Done && !step3Done,
                          busy: busy == '${b.code}|arrived_pier',
                          onPressed: () => onTap(b.code, 'arrived_pier'),
                        ),
                      ],
                    );
                  },
                ),
              ],
              const SizedBox(height: 12),
            ],
          ],
        ),
      ),
    );
  }
}

class _StepBtn extends StatelessWidget {
  const _StepBtn({
    required this.label,
    required this.done,
    required this.enabled,
    required this.busy,
    required this.onPressed,
  });
  final String label;
  final bool done;
  final bool enabled;
  final bool busy;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => done
      ? OutlinedButton.icon(
          onPressed: null,
          icon: const Icon(Icons.check_circle, size: 16, color: SeaColors.ok),
          label: Text(label),
        )
      : FilledButton(
          onPressed: (busy || !enabled) ? null : onPressed,
          child: busy
              ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
              : Text(label),
        );
}
