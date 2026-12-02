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
                : const MessageView(icon: Icons.hourglass_empty, text: 'กำลังโหลด…'))
          : ListView(
              padding: const EdgeInsets.only(bottom: 24),
              children: [
                if (widget.adminPicker)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
                    child: TextField(
                      controller: TextEditingController(text: _resort),
                      decoration: const InputDecoration(
                        labelText: 'รีสอร์ต (slug)',
                        prefixIcon: Icon(Icons.search),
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
                          label: 'แขกที่กำลังมา',
                          value: '${upcoming.fold<int>(0, (s, a) => s + a.pax)} ท่าน',
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _Stat(label: 'ค่าคอมสะสม (10%)', value: baht(d.commissionTotal)),
                      ),
                    ],
                  ),
                ),
                if (upcoming.isEmpty)
                  const MessageView(icon: Icons.hotel, text: 'ยังไม่มีแขกที่จองผ่านลิงก์ของรีสอร์ต'),
                for (final day in byDay.keys) ...[
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                    child: Text(
                      day == today ? 'วันนี้ · ${thaiDate(day)}' : thaiDate(day),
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
                        title: Text('${a.guest} · ${a.pax} ท่าน', style: const TextStyle(fontWeight: FontWeight.w600)),
                        subtitle: Text(
                          'เรือ ${a.boat} · ${a.flightCode} ลง ${a.scheduledArrival} · กลับ ${thaiDate(a.returnDate)}',
                        ),
                        trailing: a.guarantee != null
                            ? Pill(guaranteeLabel(a.guarantee!), color: guaranteeTone(a.guarantee!))
                            : a.status == 'pending_payment'
                            ? Pill(bookingLabel(a.status), color: seaTone('booking', a.status))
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
    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12)),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(color: SeaColors.muted, fontSize: 12)),
        const SizedBox(height: 4),
        Text(
          value,
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: SeaColors.navy),
        ),
      ],
    ),
  );
}
