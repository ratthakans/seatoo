import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import 'app_state.dart';
import 'ui.dart';

/// SEATOO support WhatsApp — the same number as the website's `SUPPORT_WHATSAPP`
/// (`packages/domain/src/contact.ts`).
const seatooWhatsAppNumber = '66923905464'; // 092-390-5464 (owner 2026-12-09)

/// `wa.me` link to SEATOO support with [text] prefilled.
Uri seatooWhatsAppUri(String text) =>
    Uri.parse('https://wa.me/$seatooWhatsAppNumber?text=${Uri.encodeComponent(text)}');

/// Opens WhatsApp to SEATOO support; shows a snack bar if it can't.
Future<void> openSeatooWhatsApp(BuildContext context, String text) async {
  final app = AppScope.of(context);
  var ok = false;
  try {
    ok = await launchUrl(seatooWhatsAppUri(text), mode: LaunchMode.externalApplication);
  } catch (_) {}
  if (!ok && context.mounted) {
    showSnack(context, app.t('Couldn’t open WhatsApp.', 'เปิด WhatsApp ไม่ได้'), error: true);
  }
}

/// GL-1: stars only from SEATOO verified reviews (the API sends rating + reviews only when there are ≥ 5).
/// Null = show nothing.
String? catalogRatingText(CatalogItem item, {bool withCount = true}) {
  final rating = item.rating;
  final reviews = item.reviews;
  if (rating == null || reviews == null || reviews <= 0) return null;
  final stars = '★ ${rating.toStringAsFixed(1)}';
  return withCount ? '$stars ($reviews)' : stars;
}

/// GL-2: message for `409 item_not_bookable` (shared token, same words as the website).
String notBookableText(AppState app) => seaErrorText('item_not_bookable', thai: app.thai);

/// GL-2: enquire-only box for items guests can't pay for yet — a "Booking opens soon" note
/// and an "Ask on WhatsApp" button with the item title prefilled. No cart, no pay.
class EnquireOnlyPanel extends StatelessWidget {
  const EnquireOnlyPanel({super.key, required this.titleEn, required this.titleTh, this.compact = false});
  final String titleEn;
  final String titleTh;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          key: const Key('booking-opens-soon'),
          children: [
            const Icon(Icons.schedule, size: 16, color: SeaColors.muted),
            const SizedBox(width: 6),
            Expanded(
              child: Text(
                t('Booking opens soon', 'เปิดจองเร็วๆ นี้'),
                style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.muted),
              ),
            ),
          ],
        ),
        SizedBox(height: compact ? 6 : 8),
        FilledButton.icon(
          key: const Key('enquire-whatsapp'),
          style: FilledButton.styleFrom(backgroundColor: SeaColors.navy),
          onPressed: () {
            hapticTap();
            openSeatooWhatsApp(
              context,
              t('Hi SEATOO, I’d like to ask about "$titleEn".', 'สวัสดี SEATOO ขอสอบถามเรื่อง "$titleTh"'),
            );
          },
          icon: const Icon(Icons.chat_bubble_outline, size: 18),
          label: Text(seaLabel('action.ask_whatsapp', thai: app.thai)),
        ),
      ],
    );
  }
}
