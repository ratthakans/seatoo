import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_state.dart';
import '../ui.dart';
import 'book_screen.dart';

/// Maps web catalog image paths (`/images/foo.jpg`) to our bundled Flutter asset path safely.
String catalogAssetPath(String imagePath) {
  const bundled = {
    '/images/hero-lipe.jpg',
    '/images/dest-koh-lipe.jpg',
    '/images/dest-koh-tao.jpg',
    '/images/dest-koh-kood.jpg',
    '/images/dest-phi-phi.jpg',
    '/images/dest-koh-lanta.jpg',
    '/images/stay-idyllic.jpg',
    '/images/stay-akira.jpg',
    '/images/stay-mali.jpg',
    '/images/stay-castaway.jpg',
    '/images/exp-longtail.jpg',
    '/images/exp-snorkel.jpg',
    '/images/exp-freedive.jpg',
    '/images/gear-snorkel.jpg',
  };
  if (bundled.contains(imagePath)) return 'assets$imagePath';
  if (imagePath.startsWith('assets/')) return imagePath;
  return 'assets/images/dest-koh-lipe.jpg';
}

/// Klook-grade Product Detail Page (PDP) in SEATOO App with Boutique Coastal Editorial UI:
/// - Photo hero + badges + rating
/// - Traveller stepper + Package Options with LIVE Auto Per-Person Math
/// - 5-day Tarutao Park Pass deduplication notice
/// - Itinerary, Included/Excluded, Weather Promise, Sticky CTA bar
class ItemDetailScreen extends StatefulWidget {
  const ItemDetailScreen({super.key, required this.item, this.onBookedCode});
  final CatalogItem item;
  final void Function(String code)? onBookedCode;

  @override
  State<ItemDetailScreen> createState() => _ItemDetailScreenState();
}

class _ItemDetailScreenState extends State<ItemDetailScreen> {
  late String _selectedOptId = widget.item.options.isNotEmpty ? widget.item.options.first.id : '';
  int _pax = 2;

  CatalogOption? get _selectedOpt {
    for (final o in widget.item.options) {
      if (o.id == _selectedOptId) return o;
    }
    return widget.item.options.isNotEmpty ? widget.item.options.first : null;
  }

  String _unitLabel(String unit, bool thai) => switch (unit) {
    'boat' => thai ? '/ ลำ' : '/ boat',
    'night' => thai ? '/ คืน' : '/ night',
    'group' => thai ? '/ กลุ่ม' : '/ group',
    _ => thai ? '/ ท่าน' : '/ person',
  };

  Future<void> _handlePrimary(BuildContext context) async {
    hapticTap();
    final app = AppScope.of(context);
    final item = widget.item;
    final opt = _selectedOpt;
    final isDirectTransfer =
        item.slug == 'hdy-lipe-roundtrip' || (item.kind == 'stay' && opt?.id == 'transfer-to-resort');

    if (isDirectTransfer) {
      final code = await Navigator.of(context).push<String>(
        MaterialPageRoute(builder: (_) => BookScreen(initialStay: item.kind == 'stay' ? item.title.en : null)),
      );
      if (code != null && context.mounted) {
        Navigator.of(context).pop(code);
        widget.onBookedCode?.call(code);
      }
      return;
    }

    final calc = opt?.priceFor(_pax);
    final total = calc?.totalThb ?? item.priceFrom * _pax;
    final lang = app.thai ? 'th' : 'en';
    final text = app.t(
      'Hi SEATOO, I want to book "${item.title.en}" · Option: ${opt?.name.of('en') ?? ''} · $_pax guests (est. ${baht(total)}).',
      'สวัสดี SEATOO ต้องการจอง "${item.title.of(lang)}" · แพ็กเกจ: ${opt?.name.of(lang) ?? ''} · $_pax ท่าน (ประมาณ ${baht(total)})',
    );
    var ok = false;
    try {
      ok = await launchUrl(
        Uri.parse('https://wa.me/66619645369?text=${Uri.encodeComponent(text)}'),
        mode: LaunchMode.externalApplication,
      );
    } catch (_) {}
    if (!ok && context.mounted) {
      showSnack(context, app.t('Couldn’t open WhatsApp.', 'เปิด WhatsApp ไม่ได้'), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final lang = app.thai ? 'th' : 'en';
    final item = widget.item;
    final opt = _selectedOpt;
    final calc = opt?.priceFor(_pax) ?? (totalThb: item.priceFrom * _pax, perPersonThb: item.priceFrom, boatsNeeded: 1);
    CatalogOption? joinOpt;
    for (final o in item.options) {
      if (o.unit == 'person') {
        joinOpt = o;
        break;
      }
    }

    final isDirectTransfer =
        item.slug == 'hdy-lipe-roundtrip' || (item.kind == 'stay' && opt?.id == 'transfer-to-resort');

    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 230,
            pinned: true,
            backgroundColor: SeaColors.navy,
            foregroundColor: Colors.white,
            flexibleSpace: FlexibleSpaceBar(
              background: Stack(
                fit: StackFit.expand,
                children: [
                  Image.asset(catalogAssetPath(item.image), fit: BoxFit.cover),
                  DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          SeaColors.navy.withValues(alpha: 0.55),
                          Colors.transparent,
                          SeaColors.navy.withValues(alpha: 0.85),
                        ],
                      ),
                    ),
                  ),
                  Positioned(
                    left: 16,
                    right: 16,
                    bottom: 14,
                    child: Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: item.confirmation == 'instant' ? SeaColors.ok : SeaColors.navy,
                            borderRadius: BorderRadius.circular(SeaRadius.pill),
                          ),
                          child: Text(
                            item.confirmation == 'instant'
                                ? t('INSTANT CONFIRM', 'ยืนยันทันที')
                                : t('CONFIRM IN 2 H', 'ยืนยันใน 2 ชม.'),
                            style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800),
                          ),
                        ),
                        if (item.arrivalGuarantee)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: SeaColors.coral,
                              borderRadius: BorderRadius.circular(SeaRadius.pill),
                            ),
                            child: Text(
                              t('Arrival Guarantee', 'รับประกันตกเรือ'),
                              style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 36),
            sliver: SliverList.list(
              children: [
                Text(
                  item.title.of(lang),
                  style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
                ),
                const SizedBox(height: 6),
                Text(item.subtitle.of(lang), style: SeaType.style(SeaType.body, color: SeaColors.muted)),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 12,
                  runSpacing: 6,
                  children: [
                    Text(
                      '★ ${item.rating.toStringAsFixed(1)} (${item.reviews})',
                      style: SeaType.style(SeaType.small, weight: FontWeight.w700, color: SeaColors.navy),
                    ),
                    Text(item.duration.of(lang), style: SeaType.style(SeaType.small, color: SeaColors.muted)),
                  ],
                ),
                const SizedBox(height: 16),

                // Interactive Pax Stepper + Package Options (Auto Per-Person Math!)
                Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                opt?.unit == 'night' ? t('Nights', 'จำนวนคืน') : t('Travellers', 'จำนวนผู้เดินทาง'),
                                style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                              ),
                            ),
                            IconButton.filledTonal(
                              key: const Key('pdp-pax-minus'),
                              onPressed: _pax > 1 ? () => setState(() => _pax--) : null,
                              icon: const Icon(Icons.remove, size: 18),
                            ),
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 14),
                              child: Text('$_pax', style: SeaType.style(SeaType.lead, weight: FontWeight.w800)),
                            ),
                            IconButton.filledTonal(
                              key: const Key('pdp-pax-plus'),
                              onPressed: _pax < 8 ? () => setState(() => _pax++) : null,
                              icon: const Icon(Icons.add, size: 18),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Text(
                          t('Choose package option', 'เลือกตัวเลือกแพ็กเกจ'),
                          style: SeaType.style(SeaType.small, weight: FontWeight.w700, color: SeaColors.sea),
                        ),
                        const SizedBox(height: 8),
                        for (final o in item.options) ...[
                          _OptionTile(
                            option: o,
                            lang: lang,
                            thai: app.thai,
                            pax: _pax,
                            selected: o.id == opt?.id,
                            joinPerPerson: joinOpt?.priceThb,
                            unitText: _unitLabel(o.unit, app.thai),
                            onTap: () {
                              hapticTap();
                              setState(() => _selectedOptId = o.id);
                            },
                          ),
                          const SizedBox(height: 8),
                        ],
                      ],
                    ),
                  ),
                ),

                if (item.usesParkPass) ...[
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: SeaColors.seaLight,
                      borderRadius: BorderRadius.circular(SeaRadius.md),
                      border: Border.all(color: SeaColors.sea.withValues(alpha: 0.25)),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(Icons.info_outline, size: 18, color: SeaColors.sea),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            t(
                              '5-Day Tarutao Park Pass: paid once on arrival (฿200 intl / ฿40 Thai) — reuse it free on every snorkel & dive trip!',
                              'บัตรอุทยานตะรุเตา 5 วัน: จ่ายครั้งเดียวตอนเข้าเกาะ (ไทย ฿40 / ต่างชาติ ฿200) ใช้เข้าทริปดำน้ำทุกวันได้ฟรี!',
                            ),
                            style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: SeaColors.navy),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                const SizedBox(height: 16),
                Text(
                  t('Highlights', 'ไฮไลท์'),
                  style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                ),
                const SizedBox(height: 6),
                Text(item.summary.of(lang), style: SeaType.style(SeaType.body, color: SeaColors.ink)),
                const SizedBox(height: 10),
                for (final h in item.highlights)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 3),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(Icons.check_circle, size: 17, color: SeaColors.ok),
                        const SizedBox(width: 8),
                        Expanded(child: Text(h.of(lang), style: SeaType.style(SeaType.small))),
                      ],
                    ),
                  ),

                if (item.itinerary.isNotEmpty) ...[
                  const SizedBox(height: 18),
                  Text(
                    t('Itinerary & schedule', 'กำหนดการ & ขั้นตอน'),
                    style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                  ),
                  const SizedBox(height: 8),
                  Card(
                    margin: EdgeInsets.zero,
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        children: [
                          for (final step in item.itinerary)
                            Padding(
                              padding: const EdgeInsets.symmetric(vertical: 6),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Container(
                                    width: 80,
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                                    decoration: BoxDecoration(
                                      color: SeaColors.background,
                                      borderRadius: BorderRadius.circular(SeaRadius.sm),
                                    ),
                                    child: Text(
                                      step.time,
                                      textAlign: TextAlign.center,
                                      style: SeaType.style(
                                        SeaType.caption,
                                        weight: FontWeight.w800,
                                        color: SeaColors.navy,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          step.title.of(lang),
                                          style: SeaType.style(
                                            SeaType.small,
                                            weight: FontWeight.w700,
                                            color: SeaColors.navy,
                                          ),
                                        ),
                                        Text(
                                          step.detail.of(lang),
                                          style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ],

                const SizedBox(height: 16),
                Card(
                  margin: EdgeInsets.zero,
                  color: SeaColors.sand,
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.verified_user_outlined, size: 17, color: SeaColors.sea),
                            const SizedBox(width: 8),
                            Text(
                              t('Weather & Arrival Promise', 'การรับประกันสภาพอากาศและต่อเรือ'),
                              style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(item.weatherPromise.of(lang), style: SeaType.style(SeaType.caption, color: SeaColors.ink)),
                        const SizedBox(height: 8),
                        Text(
                          item.cancellationPolicy.of(lang),
                          style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
          decoration: const BoxDecoration(
            color: SeaColors.surface,
            border: Border(top: BorderSide(color: SeaColors.hairline)),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      baht(calc.totalThb),
                      style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
                    ),
                    Text(
                      '${baht(calc.perPersonThb)} ${opt?.unit == 'night' ? t('/ night', '/ คืน') : t('/ pax', '/ ท่าน')} · $_pax ${opt?.unit == 'night' ? t('nights', 'คืน') : t('pax', 'ท่าน')}',
                      style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                    ),
                  ],
                ),
              ),
              FilledButton(
                key: const Key('pdp-book-btn'),
                style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                onPressed: () => _handlePrimary(context),
                child: Text(isDirectTransfer ? t('Book now', 'จองเลย') : t('Reserve', 'จองแพ็กเกจ')),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _OptionTile extends StatelessWidget {
  const _OptionTile({
    required this.option,
    required this.lang,
    required this.thai,
    required this.pax,
    required this.selected,
    required this.joinPerPerson,
    required this.unitText,
    required this.onTap,
  });

  final CatalogOption option;
  final String lang;
  final bool thai;
  final int pax;
  final bool selected;
  final int? joinPerPerson;
  final String unitText;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final calc = option.priceFor(pax);
    final cheaperPrivate =
        (option.unit == 'boat' || option.unit == 'group') &&
        joinPerPerson != null &&
        calc.perPersonThb < joinPerPerson!;
    return InkWell(
      key: Key('opt-${option.id}'),
      borderRadius: BorderRadius.circular(SeaRadius.md),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: selected ? SeaColors.seaLight.withValues(alpha: 0.55) : SeaColors.background,
          borderRadius: BorderRadius.circular(SeaRadius.md),
          border: Border.all(color: selected ? SeaColors.navy : SeaColors.hairline, width: selected ? 1.8 : 1),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        option.name.of(lang),
                        style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
                      ),
                      const SizedBox(height: 2),
                      Text(option.description.of(lang), style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      baht(option.priceThb),
                      style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                    ),
                    Text(unitText, style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
                  ],
                ),
              ],
            ),
            if (cheaperPrivate) ...[
              const SizedBox(height: 6),
              Pill(
                thai
                    ? 'คุ้มกว่าจอย! เฉลี่ย ${baht(calc.perPersonThb)}/ท่าน สำหรับ $pax ท่าน'
                    : 'Cheaper than join-in! ${baht(calc.perPersonThb)}/person for $pax',
                color: SeaColors.ok,
                icon: Icons.auto_awesome,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
