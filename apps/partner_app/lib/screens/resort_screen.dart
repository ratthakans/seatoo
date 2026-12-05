import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';

/// Resort front desk: upcoming SEATOO guests (Arrival Sync) and commission earned.
/// Admin gets a resort picker for support.
class ResortScreen extends StatefulWidget {
  const ResortScreen({super.key, this.adminPicker = false});
  final bool adminPicker;

  @override
  State<ResortScreen> createState() => _ResortScreenState();
}

class _ResortScreenState extends State<ResortScreen> {
  ResortArrivals? _data;
  ApiException? _error;
  String _resort = 'idyllic-concept';
  late final TextEditingController _resortCtrl = TextEditingController(text: _resort);

  @override
  void dispose() {
    _resortCtrl.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_data == null && _error == null) _load();
  }

  Future<void> _load() async {
    final app = AppScope.of(context);
    try {
      final d = await app.api.resortArrivals(resort: widget.adminPicker ? _resort : null);
      if (mounted) {
        setState(() {
          _data = d;
          _error = null;
        });
      }
    } on ApiException catch (e) {
      if (e.isUnauthorized) return app.handleUnauthorized();
      if (mounted) setState(() => _error = e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final d = _data;
    final today = bangkokToday();
    final upcoming = d?.arrivals.where((a) => a.boatDate.compareTo(today) >= 0).toList() ?? [];
    upcoming.sort((a, b) => '${a.boatDate}${a.boat}'.compareTo('${b.boatDate}${b.boat}'));
    final byDay = <String, List<ResortArrival>>{};
    for (final a in upcoming) {
      byDay.putIfAbsent(a.boatDate, () => []).add(a);
    }

    return RefreshIndicator(
      onRefresh: _load,
      child: d == null
          ? (_error != null
                ? MessageView(icon: Icons.cloud_off, text: errorText(_error!), onRetry: _load)
                : ListView(
                    padding: const EdgeInsets.only(top: 12),
                    children: const [
                      SeaSkeletonCard(height: 84),
                      SeaSkeletonCard(height: 92),
                      SeaSkeletonCard(height: 92),
                    ],
                  ))
          : ListView(
              padding: const EdgeInsets.only(bottom: 24),
              children: [
                if (widget.adminPicker)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
                    child: TextField(
                      controller: _resortCtrl,
                      decoration: InputDecoration(
                        labelText: app.t('รีสอร์ต (slug)', 'Resort (slug)'),
                        prefixIcon: const Icon(Icons.search),
                        isDense: true,
                      ),
                      onSubmitted: (v) {
                        setState(() => _resort = v.trim());
                        _load();
                      },
                    ),
                  ),
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    children: [
                      Expanded(
                        child: _Stat(
                          label: app.t('แขกที่กำลังมา', 'Upcoming guests'),
                          value: '${upcoming.fold<int>(0, (s, a) => s + a.pax)} ${app.t('ท่าน', 'pax')}',
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _Stat(
                          label: app.t('ค่าคอมสะสม (10%)', 'Commission (10%)'),
                          value: baht(d.commissionTotal),
                        ),
                      ),
                    ],
                  ),
                ),
                if (upcoming.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 64),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.hotel, size: 48, color: SeaColors.muted),
                        const SizedBox(height: 12),
                        Text(
                          app.t('ยังไม่มีแขกที่จองผ่านลิงก์ของรีสอร์ต', 'No guests booked through your link yet'),
                          textAlign: TextAlign.center,
                          style: const TextStyle(color: SeaColors.muted, fontSize: 15),
                        ),
                      ],
                    ),
                  ),
                for (final day in byDay.keys) ...[
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                    child: Text(
                      day == today ? '${app.t('วันนี้', 'Today')} · ${thaiDate(day)}' : thaiDate(day),
                      style: TextStyle(
                        fontWeight: FontWeight.w800,
                        color: day == today ? SeaColors.coral : SeaColors.navy,
                      ),
                    ),
                  ),
                  for (final a in byDay[day]!)
                    Card(
                      color: Colors.white,
                      child: ListTile(
                        leading: const Icon(Icons.directions_boat, color: SeaColors.navy),
                        title: Text(
                          '${a.guest} · ${a.pax} ${app.t('ท่าน', 'pax')}',
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text(
                          app.t(
                            'เรือ ${a.boat} · ${a.flightCode} ลง ${a.scheduledArrival} · กลับ ${thaiDate(a.returnDate)}',
                            'Boat ${a.boat} · ${a.flightCode} arr. ${a.scheduledArrival} · return ${thaiDate(a.returnDate)}',
                          ),
                        ),
                        trailing: a.guarantee != null
                            ? Pill(
                                seaLabel('guarantee.${a.guarantee!}', thai: app.thai),
                                color: guaranteeTone(a.guarantee!),
                              )
                            : a.status == 'pending_payment'
                            ? Pill(seaLabel('booking.${a.status}', thai: app.thai), color: seaTone('booking', a.status))
                            : Text(
                                baht(a.commission),
                                style: const TextStyle(color: SeaColors.ok, fontWeight: FontWeight.w600),
                              ),
                      ),
                    ),
                ],
              ],
            ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(SeaRadius.lg),
      border: Border.all(color: SeaColors.hairline),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
        const SizedBox(height: 4),
        Text(
          value,
          style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
        ),
      ],
    ),
  );
}
