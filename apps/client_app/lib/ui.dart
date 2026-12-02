import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

class SeaColors {
  static const navy = Color(0xFF0A2E5C);
  static const sea = Color(0xFF0E7490);
  static const sand = Color(0xFFFFF7ED);
  static const coral = Color(0xFFF97360);
  static const ok = Color(0xFF15803D);
  static const warn = Color(0xFFB45309);
  static const danger = Color(0xFFB91C1C);
  static const muted = Color(0xFF64748B);
}

ThemeData seaTheme() => ThemeData(
  useMaterial3: true,
  colorScheme: ColorScheme.fromSeed(
    seedColor: SeaColors.sea,
    primary: SeaColors.navy,
    secondary: SeaColors.coral,
  ),
  scaffoldBackgroundColor: const Color(0xFFF6F8FB),
  appBarTheme: const AppBarTheme(
    backgroundColor: SeaColors.navy,
    foregroundColor: Colors.white,
  ),
  cardTheme: const CardThemeData(
    color: Colors.white,
    elevation: 0,
    margin: EdgeInsets.symmetric(horizontal: 16, vertical: 6),
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: FilledButton.styleFrom(
      minimumSize: const Size(64, 50),
      textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
    ),
  ),
  inputDecorationTheme: const InputDecorationTheme(
    border: OutlineInputBorder(),
    isDense: true,
  ),
);

String bangkokToday([DateTime? now]) =>
    DateFormat('yyyy-MM-dd')
        .format((now ?? DateTime.now()).toUtc().add(const Duration(hours: 7)));

String addDaysIso(String date, int days) =>
    DateFormat('yyyy-MM-dd')
        .format(DateTime.parse('${date}T00:00:00Z').add(Duration(days: days)));

String isoOf(DateTime d) =>
    '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

String prettyDate(String iso, {bool thai = false}) {
  final d = DateTime.tryParse('${iso}T00:00:00');
  if (d == null) return iso;
  return DateFormat(
    thai ? 'EEE d MMM' : 'EEE d MMM',
    thai ? 'th' : 'en',
  ).format(d);
}

String hhmm(DateTime t) => DateFormat('HH:mm').format(t);

final _n = NumberFormat.decimalPattern('en_US');
String baht(num v) => '฿${_n.format(v)}';

class Pill extends StatelessWidget {
  const Pill(this.text, {super.key, this.color = SeaColors.muted, this.icon});
  final String text;
  final Color color;
  final IconData? icon;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
    decoration: BoxDecoration(
      color: color.withValues(alpha: 0.12),
      borderRadius: BorderRadius.circular(999),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (icon != null) ...[
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 4),
        ],
        Text(
          text,
          style: TextStyle(
            color: color,
            fontSize: 12,
            fontWeight: FontWeight.w700,
          ),
        ),
      ],
    ),
  );
}

void showSnack(BuildContext context, String text, {bool error = false}) =>
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(text),
          backgroundColor: error ? SeaColors.danger : null,
        ),
      );
