import 'package:flutter/services.dart' show HapticFeedback, SystemUiOverlayStyle;
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import 'package:seatoo_tokens/seatoo_tokens.dart';

// Colours, radius, spacing, status words and error text come from the shared design tokens (same as the website).
export 'package:seatoo_tokens/seatoo_tokens.dart';

void hapticTap() => HapticFeedback.lightImpact();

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
  appBarTheme: const AppBarTheme(
    backgroundColor: SeaColors.navy,
    foregroundColor: SeaColors.surface,
    elevation: 0,
    scrolledUnderElevation: 0,
    systemOverlayStyle: SystemUiOverlayStyle.light,
  ),
  cardTheme: const CardThemeData(
    color: SeaColors.surface,
    elevation: 0,
    margin: EdgeInsets.symmetric(horizontal: SeaSpace.lg, vertical: 6),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.all(Radius.circular(SeaRadius.lg)),
      side: BorderSide(color: SeaColors.hairline),
    ),
  ),
  dividerTheme: const DividerThemeData(color: SeaColors.hairline, thickness: 1),
  filledButtonTheme: FilledButtonThemeData(
    style: FilledButton.styleFrom(
      minimumSize: const Size(64, 50),
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(SeaRadius.md))),
      textStyle: SeaType.style(SeaType.body, weight: FontWeight.w700),
    ),
  ),
  outlinedButtonTheme: OutlinedButtonThemeData(
    style: OutlinedButton.styleFrom(
      minimumSize: const Size(48, 44),
      foregroundColor: SeaColors.navy,
      side: const BorderSide(color: SeaColors.hairline),
      backgroundColor: SeaColors.surface,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(SeaRadius.md))),
      textStyle: SeaType.style(SeaType.small, weight: FontWeight.w600),
    ),
  ),
  inputDecorationTheme: const InputDecorationTheme(
    filled: true,
    fillColor: SeaColors.surface,
    border: OutlineInputBorder(
      borderRadius: BorderRadius.all(Radius.circular(SeaRadius.md)),
      borderSide: BorderSide(color: SeaColors.hairline),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.all(Radius.circular(SeaRadius.md)),
      borderSide: BorderSide(color: SeaColors.hairline),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.all(Radius.circular(SeaRadius.md)),
      borderSide: BorderSide(color: SeaColors.sea, width: 1.5),
    ),
    isDense: true,
  ),
  chipTheme: ChipThemeData(
    backgroundColor: SeaColors.surface,
    selectedColor: SeaColors.navy,
    checkmarkColor: Colors.white,
    side: const BorderSide(color: SeaColors.hairline),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(SeaRadius.pill)),
    labelStyle: SeaType.style(SeaType.small, weight: FontWeight.w600, color: SeaColors.ink),
    secondaryLabelStyle: SeaType.style(SeaType.small, weight: FontWeight.w700, color: Colors.white),
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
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

/// Shared 3-stop route strip (HDY → Pak Bara → Koh Lipe), mirroring the website's `RouteGraphic`.
class RouteStrip extends StatelessWidget {
  const RouteStrip({super.key, required this.thai, this.light = true});
  final bool thai;
  final bool light;

  @override
  Widget build(BuildContext context) {
    final fg = light ? Colors.white : SeaColors.navy;
    final sub = light ? Colors.white70 : SeaColors.muted;
    final line = light ? Colors.white30 : SeaColors.hairline;
    final stops = thai
        ? const ['หาดใหญ่ (HDY)', 'ปากบารา', 'เกาะหลีเป๊ะ']
        : const ['Hat Yai (HDY)', 'Pak Bara', 'Koh Lipe'];
    return Row(
      children: [
        for (var i = 0; i < stops.length; i++) ...[
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 7,
                height: 7,
                decoration: BoxDecoration(color: i == stops.length - 1 ? SeaColors.coral : fg, shape: BoxShape.circle),
              ),
              const SizedBox(width: 5),
              Text(
                stops[i],
                style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: i == stops.length - 1 ? fg : sub),
              ),
            ],
          ),
          if (i < stops.length - 1)
            Expanded(
              child: Container(height: 1.5, margin: const EdgeInsets.symmetric(horizontal: 6), color: line),
            ),
        ],
      ],
    );
  }
}

/// Calm loading placeholder card matching the hairline card language.
class SeaSkeletonCard extends StatelessWidget {
  const SeaSkeletonCard({super.key, this.height = 88});
  final double height;

  @override
  Widget build(BuildContext context) => Card(
    child: Container(
      height: height,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            height: 14,
            width: 150,
            decoration: BoxDecoration(color: SeaColors.hairline, borderRadius: BorderRadius.circular(SeaRadius.sm)),
          ),
          const SizedBox(height: 10),
          Container(
            height: 11,
            width: 220,
            decoration: BoxDecoration(
              color: SeaColors.hairline.withValues(alpha: 0.7),
              borderRadius: BorderRadius.circular(SeaRadius.sm),
            ),
          ),
        ],
      ),
    ),
  );
}
