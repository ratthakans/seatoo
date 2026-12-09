import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../enquire.dart';
import '../ui.dart';
import 'book_screen.dart';
import 'cart_screen.dart';

/// Maps web catalog image paths (`/images/foo.jpg`) to our bundled Flutter asset path.
/// Null when we don't bundle that photo — the UI then draws a neutral placeholder
/// ([CatalogPhoto]), never another island's photo (R-10). `stay-akira` / `stay-castaway` are byte copies of the
/// Koh Kood / Koh Lanta photos (not photos of those resorts), so they are not mapped (same as the website).
String? catalogAssetPath(String imagePath) {
  const bundled = {
    '/images/hero-lipe.jpg',
    '/images/dest-koh-lipe.jpg',
    '/images/dest-koh-tao.jpg',
    '/images/dest-phi-phi.jpg',
    '/images/transfer-van-hdy.jpg',
    '/images/transfer-speedboat-andaman.jpg',
    '/images/stay-idyllic.jpg',
    '/images/stay-irene.jpg',
    '/images/stay-ten-moons.jpg',
    '/images/stay-serendipity.jpg',
    '/images/stay-bulow-casa.jpg',
    '/images/exp-longtail.jpg',
    '/images/exp-snorkel.jpg',
    '/images/exp-freedive.jpg',
    '/images/exp-kayak-adang.jpg',
  };
  if (bundled.contains(imagePath)) return 'assets$imagePath';
  return null;
}

/// Catalog photo, or a neutral SeaColors placeholder when we don't bundle the photo.
class CatalogPhoto extends StatelessWidget {
  const CatalogPhoto({super.key, required this.image});
  final String image;

  @override
  Widget build(BuildContext context) {
    final asset = catalogAssetPath(image);
    if (asset != null) return Image.asset(asset, fit: BoxFit.cover);
    return const DecoratedBox(
      key: Key('catalog-photo-neutral'),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [SeaColors.sea, SeaColors.navy],
        ),
      ),
      child: Center(child: Icon(Icons.image_outlined, color: Colors.white24, size: 40)),
    );
  }
}

/// Klook-grade Product Detail Page (PDP) in SEATOO App with Boutique Coastal Editorial UI:
/// - Photo hero + badges + rating (only verified, from the API — GL-1)
/// - Not `bookable` → info + reference price + "Ask on WhatsApp", no cart/pay (GL-2)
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
  late String _selectedDate = _isoPlus(1);
  SeaReport? _sea;
  bool _seaLoaded = false;

  static String _isoPlus(int days) {
    final d = DateTime.now().add(Duration(days: days));
    return '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_seaLoaded) {
      _seaLoaded = true;
      AppScope.of(context).noteCatalog([widget.item]);
      AppScope.of(context).api
          .sea(route: widget.item.routeId)
          .then((r) {
            if (mounted) setState(() => _sea = r);
          })
          .catchError((_) {});
    }
  }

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

  void _addToCart(BuildContext context, {bool openCart = false}) {
    hapticTap();
    final app = AppScope.of(context);
    final item = widget.item;
    final opt = _selectedOpt;
    // R-1: transfers are never added to the cart — they are booked on BookScreen.
    if (opt == null || !item.bookable || item.kind == 'transfer') return;
    final calc = opt.priceFor(_pax);

    app.addToCart(
      CartLineDraft(
        id: 'app-${DateTime.now().microsecondsSinceEpoch}',
        itemSlug: item.slug,
        optionId: opt.id,
        kind: item.kind,
        title: item.title,
        optionName: opt.name,
        image: item.image,
        date: _selectedDate,
        pax: _pax,
        unit: opt.unit,
        lineTotalThb: calc.totalThb,
        perPersonThb: calc.perPersonThb,
        usesParkPass: item.usesParkPass,
      ),
    );

    if (openCart) {
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => const CartScreen()));
      return;
    }

    ScaffoldMessenger.of(context)
      ..clearSnackBars()
      ..showSnackBar(
        SnackBar(
          content: Text(
            app.t('Added to Trip Cart (${app.cart.length} items)', 'เพิ่มลงตะกร้าทริปแล้ว (${app.cart.length} รายการ)'),
          ),
          action: SnackBarAction(
            label: app.t('View Cart', 'ดูตะกร้า'),
            onPressed: () {
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => const CartScreen()));
            },
          ),
        ),
      );
  }

  Future<void> _openDirectTransfer(BuildContext context) async {
    hapticTap();
    final item = widget.item;
    final code = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => BookScreen(initialStay: item.kind == 'stay' ? item.title.en : null)),
    );
    if (code != null && context.mounted) {
      Navigator.of(context).pop(code);
      widget.onBookedCode?.call(code);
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

    // R-1: the core transfer (HDY → Koh Lipe) is booked only on the flight-based BookScreen.
    // Other transfers can't be booked in the app yet → enquire only.
    final isCoreTransfer = item.kind == 'transfer' && item.slug == 'hdy-lipe-roundtrip';
    final bookable = item.bookable && (item.kind != 'transfer' || isCoreTransfer);
    final isDirectTransfer = bookable && item.kind == 'stay' && opt?.id == 'transfer-to-resort';
    final rating = catalogRatingText(item);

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
                  CatalogPhoto(image: item.image),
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
                        // R-24: no confirmation time on items guests can't book yet.
                        if (bookable && !item.priceOnRequest)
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
                              '${seaLabel('guarantee.name', thai: app.thai)} · ${t('eligible flights', 'เที่ยวบินที่เข้าเงื่อนไข')}',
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
                    if (rating != null)
                      Text(
                        rating,
                        key: const Key('pdp-rating'),
                        style: SeaType.style(SeaType.small, weight: FontWeight.w700, color: SeaColors.navy),
                      ),
                    Text(item.duration.of(lang), style: SeaType.style(SeaType.small, color: SeaColors.muted)),
                  ],
                ),
                const SizedBox(height: 16),

                // Interactive Sea-Aware Date Picker + Pax Stepper + Package Options (Auto Per-Person Math!)
                Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.waves, size: 16, color: SeaColors.sea),
                            const SizedBox(width: 6),
                            Text(
                              t('Sea-Aware Date Picker', 'เลือกวันเดินทาง (พยากรณ์คลื่นสด)'),
                              style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        SizedBox(
                          height: 62,
                          child: ListView.separated(
                            scrollDirection: Axis.horizontal,
                            itemCount: 6,
                            separatorBuilder: (_, _) => const SizedBox(width: 8),
                            itemBuilder: (_, idx) {
                              final iso = _isoPlus(idx + 1);
                              final active = iso == _selectedDate;
                              SeaDay? sDay;
                              for (final d in _sea?.days ?? const <SeaDay>[]) {
                                if (d.date == iso) {
                                  sDay = d;
                                  break;
                                }
                              }
                              final dotColor = sDay == null
                                  ? SeaColors.sea
                                  : sDay.level == 'calm'
                                  ? SeaColors.ok
                                  : sDay.level == 'moderate'
                                  ? SeaColors.warn
                                  : SeaColors.danger;
                              final labelWave = sDay != null ? '${sDay.waveHeightMaxM}m' : t('Good', 'สวย');
                              return InkWell(
                                borderRadius: BorderRadius.circular(SeaRadius.md),
                                onTap: () => setState(() => _selectedDate = iso),
                                child: Container(
                                  width: 72,
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
                                  decoration: BoxDecoration(
                                    color: active ? SeaColors.navy : SeaColors.sand,
                                    borderRadius: BorderRadius.circular(SeaRadius.md),
                                    border: Border.all(color: active ? SeaColors.navy : SeaColors.hairline),
                                  ),
                                  // Scale down instead of overflowing with large system text.
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          iso.substring(5),
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w800,
                                            color: active ? Colors.white : SeaColors.navy,
                                          ),
                                        ),
                                        const SizedBox(height: 4),
                                        Row(
                                          mainAxisAlignment: MainAxisAlignment.center,
                                          children: [
                                            Container(
                                              width: 6,
                                              height: 6,
                                              decoration: BoxDecoration(color: dotColor, shape: BoxShape.circle),
                                            ),
                                            const SizedBox(width: 4),
                                            Text(
                                              labelWave,
                                              style: TextStyle(
                                                fontSize: 10,
                                                fontWeight: FontWeight.w700,
                                                color: active ? Colors.white70 : SeaColors.muted,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                        const SizedBox(height: 12),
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
                            hidePrice: item.priceOnRequest,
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
                              t('Weather and cancellation', 'สภาพอากาศและการยกเลิก'),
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
              // R-24: price on request → no price at all, only "Ask on WhatsApp".
              if (item.priceOnRequest)
                const Spacer()
              else
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (!bookable)
                        Text(
                          t('Guide price', 'ราคาอ้างอิง'),
                          style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.muted),
                        ),
                      Text(
                        app.money(calc.totalThb),
                        style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
                      ),
                      Text(
                        '${app.money(calc.perPersonThb)} ${opt?.unit == 'night' ? t('/ night', '/ คืน') : t('/ pax', '/ ท่าน')} · $_pax ${opt?.unit == 'night' ? t('nights', 'คืน') : t('pax', 'ท่าน')}',
                        style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                      ),
                    ],
                  ),
                ),
              if (isDirectTransfer)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: OutlinedButton(
                    onPressed: () => _openDirectTransfer(context),
                    child: Text(t('Flight', 'เลือกไฟลท์')),
                  ),
                ),
              if (bookable && isCoreTransfer)
                FilledButton.icon(
                  key: const Key('pdp-book-btn'),
                  style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                  onPressed: () => _openDirectTransfer(context),
                  icon: const Icon(Icons.flight_land, size: 17),
                  label: Text(seaLabel('action.book_now', thai: app.thai)),
                )
              else if (bookable)
                FilledButton.icon(
                  key: const Key('pdp-book-btn'),
                  style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                  onPressed: () => _addToCart(context),
                  icon: const Icon(Icons.shopping_bag_outlined, size: 17),
                  label: Text(t('Add to Cart', 'เพิ่มลงตะกร้า')),
                )
              else
                SizedBox(
                  width: 190,
                  child: EnquireOnlyPanel(titleEn: item.title.en, titleTh: item.title.th, compact: true),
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
    this.hidePrice = false,
    required this.selected,
    required this.joinPerPerson,
    required this.unitText,
    required this.onTap,
  });

  final CatalogOption option;
  final String lang;
  final bool thai;
  final int pax;
  final bool hidePrice;
  final bool selected;
  final int? joinPerPerson;
  final String unitText;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final calc = option.priceFor(pax);
    final cheaperPrivate =
        !hidePrice &&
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
                if (!hidePrice)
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
