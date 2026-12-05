import 'package:flutter/services.dart' show HapticFeedback, SystemUiOverlayStyle;
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart' show UserRole;
import 'package:seatoo_tokens/seatoo_tokens.dart';

export 'package:seatoo_tokens/seatoo_tokens.dart';

void hapticTap() => HapticFeedback.lightImpact();

/// Theme built from `package:seatoo_tokens` so colours, hairline cards and radii match the website & SEATOO App.
ThemeData seatooTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: SeaColors.navy,
    primary: SeaColors.navy,
    secondary: SeaColors.sea,
    tertiary: SeaColors.coral,
    error: SeaColors.danger,
    surface: SeaColors.surface,
  );
  return ThemeData(
    colorScheme: scheme,
    useMaterial3: true,
    fontFamily: SeaFonts.themeFamily,
    fontFamilyFallback: SeaFonts.themeFallback,
    scaffoldBackgroundColor: SeaColors.background,
    // Every app bar is navy → white status-bar icons and clock.
    appBarTheme: const AppBarTheme(
      backgroundColor: SeaColors.navy,
      foregroundColor: Colors.white,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      systemOverlayStyle: SystemUiOverlayStyle.light,
    ),
    cardTheme: CardThemeData(
      color: SeaColors.surface,
      margin: const EdgeInsets.symmetric(horizontal: SeaSpace.md, vertical: 6),
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(SeaRadius.lg),
        side: const BorderSide(color: SeaColors.hairline),
      ),
    ),
    dividerTheme: const DividerThemeData(color: SeaColors.hairline, thickness: 1),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(64, 50),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(SeaRadius.md)),
        textStyle: SeaType.style(SeaType.body, weight: FontWeight.w700),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(48, 44),
        foregroundColor: SeaColors.navy,
        side: const BorderSide(color: SeaColors.hairline),
        backgroundColor: SeaColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(SeaRadius.md)),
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
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: SeaColors.surface,
      indicatorColor: SeaColors.seaLight,
      surfaceTintColor: Colors.transparent,
      labelTextStyle: WidgetStateProperty.resolveWith(
        (states) => SeaType.style(
          SeaType.caption,
          weight: states.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w500,
          color: states.contains(WidgetState.selected) ? SeaColors.navy : SeaColors.muted,
        ),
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

/// Thai word for a guarantee case status (from design tokens).
String guaranteeLabel(String status) => seaLabel('guarantee.$status', thai: true);

/// Colour for a guarantee case status (from design tokens).
Color guaranteeTone(String status) => seaTone('guarantee', status);

/// Thai word for a booking status (from design tokens).
String bookingLabel(String status) => seaLabel('booking.$status', thai: true);

/// Thai name of a user role, e.g. "SEATOO Host" (from design tokens).
String roleLabel(UserRole role) => seaLabel('role.${role.name}', thai: true);

/// Thai word for a common button, e.g. `retry`, `sign_in` (from design tokens).
String actionLabel(String action) => seaLabel('action.$action', thai: true);

class Pill extends StatelessWidget {
  const Pill(this.text, {super.key, this.color = SeaColors.muted, this.icon});
  final String text;
  final Color color;
  final IconData? icon;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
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
          style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: color),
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
      Icon(icon, size: 48, color: SeaColors.muted),
      const SizedBox(height: 12),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 32),
        child: Text(
          text,
          textAlign: TextAlign.center,
          style: const TextStyle(color: SeaColors.muted, fontSize: 15),
        ),
      ),
      if (onRetry != null) ...[
        const SizedBox(height: 16),
        Center(
          child: OutlinedButton.icon(
            onPressed: onRetry,
            icon: const Icon(Icons.refresh),
            label: Text(actionLabel('retry')),
          ),
        ),
      ],
    ],
  );
}

/// One messenger for the whole app so snack bars clear cleanly on route changes.
final seaMessenger = GlobalKey<ScaffoldMessengerState>();

class ClearSnacksOnNavigate extends NavigatorObserver {
  void _clear() => seaMessenger.currentState?.clearSnackBars();
  @override
  void didPush(Route<dynamic> route, Route<dynamic>? previousRoute) => _clear();
  @override
  void didPop(Route<dynamic> route, Route<dynamic>? previousRoute) => _clear();
  @override
  void didReplace({Route<dynamic>? newRoute, Route<dynamic>? oldRoute}) => _clear();
}

/// Floating toast-style message matching SEATOO App.
void showSnack(BuildContext context, String text, {bool error = false}) {
  ScaffoldMessenger.of(context)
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
}

/// Calm loading placeholder card matching the hairline card language.
class SeaSkeletonCard extends StatelessWidget {
  const SeaSkeletonCard({super.key, this.height = 96});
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
            width: 160,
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
