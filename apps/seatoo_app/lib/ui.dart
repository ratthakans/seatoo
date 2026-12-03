import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import 'package:seatoo_tokens/seatoo_tokens.dart';

// Colours, radius, spacing, status words and error text come from the shared design tokens (same as the website).
export 'package:seatoo_tokens/seatoo_tokens.dart';

ThemeData seaTheme() => ThemeData(
  useMaterial3: true,
  fontFamily: SeaFonts.themeFamily,
  fontFamilyFallback: SeaFonts.themeFallback,
  colorScheme: ColorScheme.fromSeed(
    seedColor: SeaColors.sea,
    primary: SeaColors.navy,
    secondary: SeaColors.coral,
    surface: SeaColors.surface,
    error: SeaColors.danger,
  ),
  scaffoldBackgroundColor: SeaColors.background,
  appBarTheme: const AppBarTheme(backgroundColor: SeaColors.navy, foregroundColor: SeaColors.surface),
  cardTheme: const CardThemeData(
    color: SeaColors.surface,
    elevation: 0,
    margin: EdgeInsets.symmetric(horizontal: SeaSpace.lg, vertical: 6),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(SeaRadius.md))),
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: FilledButton.styleFrom(
      minimumSize: const Size(64, 50),
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(SeaRadius.md))),
      textStyle: SeaType.style(SeaType.body, weight: FontWeight.w700),
    ),
  ),
  inputDecorationTheme: const InputDecorationTheme(
    border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(SeaRadius.sm))),
    isDense: true,
  ),
);

String bangkokToday([DateTime? now]) =>
    DateFormat('yyyy-MM-dd').format((now ?? DateTime.now()).toUtc().add(const Duration(hours: 7)));

String addDaysIso(String date, int days) =>
    DateFormat('yyyy-MM-dd').format(DateTime.parse('${date}T00:00:00Z').add(Duration(days: days)));

String isoOf(DateTime d) =>
    '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

String prettyDate(String iso, {bool thai = false}) {
  final d = DateTime.tryParse('${iso}T00:00:00');
  if (d == null) return iso;
  return DateFormat(thai ? 'EEE d MMM' : 'EEE d MMM', thai ? 'th' : 'en').format(d);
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
      borderRadius: BorderRadius.circular(SeaRadius.pill),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (icon != null) ...[Icon(icon, size: 14, color: color), const SizedBox(width: 4)],
        Text(
          text,
          style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: color),
        ),
      ],
    ),
  );
}

/// One messenger for the whole app so snack bars can be cleared from anywhere (e.g. on navigation).
final seaMessenger = GlobalKey<ScaffoldMessengerState>();

/// Clears snack bars whenever a route is pushed or popped, so a message never carries over to another screen.
class ClearSnacksOnNavigate extends NavigatorObserver {
  void _clear() => seaMessenger.currentState?.clearSnackBars();
  @override
  void didPush(Route<dynamic> route, Route<dynamic>? previousRoute) => _clear();
  @override
  void didPop(Route<dynamic> route, Route<dynamic>? previousRoute) => _clear();
  @override
  void didReplace({Route<dynamic>? newRoute, Route<dynamic>? oldRoute}) => _clear();
}

/// Floating toast-style message. Error text should come from `seaErrorText()` / `errorText()`.
void showSnack(BuildContext context, String text, {bool error = false}) => ScaffoldMessenger.of(context)
  ..hideCurrentSnackBar()
  ..showSnackBar(
    SnackBar(
      content: Text(text, style: const TextStyle(color: SeaColors.surface)),
      backgroundColor: error ? SeaColors.danger : SeaColors.navy,
      behavior: SnackBarBehavior.floating,
      margin: const EdgeInsets.fromLTRB(SeaSpace.lg, 0, SeaSpace.lg, SeaSpace.lg),
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(SeaRadius.md))),
    ),
  );

/// Primary filled button in our palette: navy when enabled, muted when disabled.
ButtonStyle seaPrimaryButton() => FilledButton.styleFrom(
  backgroundColor: SeaColors.navy,
  foregroundColor: SeaColors.surface,
  disabledBackgroundColor: SeaColors.hairline,
  disabledForegroundColor: SeaColors.muted,
);
