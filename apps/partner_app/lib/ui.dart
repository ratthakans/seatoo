import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

/// SEATOO brand colours (match the web app's brand-900 navy).
class SeatooColors {
  static const navy = Color(0xFF0A2E5C);
  static const sea = Color(0xFF0E7490);
  static const coral = Color(0xFFF97360);
  static const ok = Color(0xFF15803D);
  static const warn = Color(0xFFB45309);
  static const danger = Color(0xFFB91C1C);
  static const muted = Color(0xFF64748B);
}

ThemeData seatooTheme() {
  final scheme = ColorScheme.fromSeed(seedColor: SeatooColors.navy, primary: SeatooColors.navy);
  return ThemeData(
    colorScheme: scheme,
    useMaterial3: true,
    scaffoldBackgroundColor: const Color(0xFFF6F8FB),
    appBarTheme: const AppBarTheme(
      backgroundColor: SeatooColors.navy,
      foregroundColor: Colors.white,
      centerTitle: false,
    ),
    cardTheme: const CardThemeData(margin: EdgeInsets.symmetric(horizontal: 12, vertical: 6), elevation: 0),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(64, 48),
        textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
      ),
    ),
  );
}

/// Today's date in Thailand (UTC+7) as YYYY-MM-DD, regardless of the phone's timezone.
String bangkokToday([DateTime? now]) =>
    DateFormat('yyyy-MM-dd').format((now ?? DateTime.now()).toUtc().add(const Duration(hours: 7)));

String addDaysIso(String date, int days) =>
    DateFormat('yyyy-MM-dd').format(DateTime.parse('${date}T00:00:00Z').add(Duration(days: days)));

/// "พฤ. 4 ธ.ค."
String thaiDate(String iso) {
  final d = DateTime.tryParse('${iso}T00:00:00');
  if (d == null) return iso;
  const days = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return '${days[d.weekday - 1]} ${d.day} ${months[d.month - 1]}';
}

String hhmm(DateTime t) => DateFormat('HH:mm').format(t);

final _thb = NumberFormat.decimalPattern('en_US');
String baht(num v) => '฿${_thb.format(v)}';

String statusLabel(String s) =>
    const {
      'on_track': 'ทันเรือ',
      'at_risk': 'เสี่ยงตกเรือ',
      'rebooked': 'เลื่อนรอบแล้ว',
      'overnight_provided': 'จัดที่พักค้างคืน',
      'force_majeure': 'งดเดินเรือ',
      'resolved': 'ปิดเคส',
    }[s] ??
    s;

Color statusColor(String s) => switch (s) {
  'at_risk' || 'force_majeure' => SeatooColors.warn,
  'rebooked' || 'overnight_provided' => SeatooColors.sea,
  'resolved' || 'on_track' => SeatooColors.ok,
  _ => SeatooColors.muted,
};

class Pill extends StatelessWidget {
  const Pill(this.text, {super.key, this.color = SeatooColors.muted, this.icon});
  final String text;
  final Color color;
  final IconData? icon;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
    decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(999)),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (icon != null) ...[Icon(icon, size: 14, color: color), const SizedBox(width: 4)],
        Text(
          text,
          style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w600),
        ),
      ],
    ),
  );
}

/// Centered message with an optional retry button (errors, empty states).
class MessageView extends StatelessWidget {
  const MessageView({super.key, required this.icon, required this.text, this.onRetry});
  final IconData icon;
  final String text;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) => ListView(
    children: [
      const SizedBox(height: 120),
      Icon(icon, size: 48, color: SeatooColors.muted),
      const SizedBox(height: 12),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 32),
        child: Text(
          text,
          textAlign: TextAlign.center,
          style: const TextStyle(color: SeatooColors.muted, fontSize: 15),
        ),
      ),
      if (onRetry != null) ...[
        const SizedBox(height: 16),
        Center(
          child: OutlinedButton.icon(onPressed: onRetry, icon: const Icon(Icons.refresh), label: const Text('ลองใหม่')),
        ),
      ],
    ],
  );
}

void showSnack(BuildContext context, String text, {bool error = false}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(text), backgroundColor: error ? SeatooColors.danger : null));
}
