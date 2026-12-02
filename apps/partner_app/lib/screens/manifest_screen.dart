import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';

/// Marine Department passenger manifest for one boat. Shows FULL ID numbers,
/// so it is only reachable from the Host / admin screens and is never cached.
class ManifestScreen extends StatefulWidget {
  const ManifestScreen({super.key, required this.api, required this.date, required this.boat});
  final SeatooApi api;
  final String date;
  final String boat;

  @override
  State<ManifestScreen> createState() => _ManifestScreenState();
}

class _ManifestScreenState extends State<ManifestScreen> {
  late Future<List<ManifestRow>> _rows = widget.api.manifest(date: widget.date, boat: widget.boat);

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text('Manifest · เรือ ${widget.boat} · ${thaiDate(widget.date)}')),
        body: FutureBuilder<List<ManifestRow>>(
          future: _rows,
          builder: (context, snap) {
            if (snap.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
            if (snap.hasError) {
              final e = snap.error;
              return MessageView(
                icon: Icons.cloud_off,
                text: e is ApiException ? errorText(e) : 'โหลดไม่สำเร็จ',
                onRetry: () => setState(() => _rows = widget.api.manifest(date: widget.date, boat: widget.boat)),
              );
            }
            final rows = snap.data!;
            if (rows.isEmpty) return const MessageView(icon: Icons.inbox, text: 'ไม่มีผู้โดยสารในรอบนี้');
            final checked = rows.where((r) => r.pierCheckIn != null).length;
            return ListView(children: [
              Container(
                color: SeatooColors.warn.withValues(alpha: 0.08),
                padding: const EdgeInsets.all(12),
                child: Text(
                  'ผู้โดยสาร ${rows.length} คน · เช็กอินท่าเรือแล้ว $checked คน\n'
                  'หน้านี้มีเลขบัตร/พาสปอร์ตเต็ม ใช้ยื่นกรมเจ้าท่าเท่านั้น ห้ามแคปหน้าจอส่งต่อ',
                  style: const TextStyle(color: SeatooColors.warn, fontSize: 13),
                ),
              ),
              for (final (i, r) in rows.indexed)
                ListTile(
                  leading: CircleAvatar(
                    backgroundColor: r.pierCheckIn != null ? SeatooColors.ok : SeatooColors.muted.withValues(alpha: 0.2),
                    foregroundColor: r.pierCheckIn != null ? Colors.white : SeatooColors.navy,
                    child: Text('${i + 1}'),
                  ),
                  title: Text(r.fullName, style: const TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: Text('${r.idNumber} · ${r.nationality == 'TH' ? 'ไทย' : 'ต่างชาติ'} · ${r.bookingCode}'),
                  trailing: r.pierCheckIn != null ? Text(hhmm(r.pierCheckIn!), style: const TextStyle(color: SeatooColors.ok)) : null,
                ),
            ]);
          },
        ),
      );
}
