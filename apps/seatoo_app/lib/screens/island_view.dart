import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../enquire.dart';
import '../packages_catalog.dart';
import '../ui.dart';
import 'item_detail_screen.dart' show CatalogPhoto;

/// W6: one island, in the same order as the website island page (`/islands/[island]`):
/// how to get there → zones → season → the action (by API status) → trips.
/// The header (name, province, sea, badge, summary) is the Explore hero. Status always comes from the API.

String _name(IslandRoute r, AppState app) => r.island.of(app.thai ? 'th' : 'en');

/// Island photo, or the sea gradient when we have no real photo of that island (never another island's).
class IslandVisual extends StatelessWidget {
  const IslandVisual({super.key, required this.asset});
  final String? asset;

  @override
  Widget build(BuildContext context) {
    final a = asset;
    if (a != null) return Image.asset(a, fit: BoxFit.cover, alignment: Alignment.center);
    return const DecoratedBox(
      key: Key('island-visual-neutral'),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [SeaColors.sea, SeaColors.navy],
        ),
      ),
    );
  }
}

/// Status badge from the design tokens (`route.live` / `route.soon` / `route.info`).
class IslandBadge extends StatelessWidget {
  const IslandBadge({super.key, required this.status, this.textKey, this.solid = false});
  final String status;
  final Key? textKey;

  /// Solid pill (on photos) instead of the tinted one.
  final bool solid;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final color = seaTone('route', status);
    final text = seaLabel('route.$status', thai: app.thai);
    if (!solid) return Pill(text, key: textKey, color: color);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(SeaRadius.pill)),
      child: Text(
        text,
        key: textKey,
        style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800),
      ),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({super.key, required this.title, required this.child});
  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          title,
          style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
        ),
        const SizedBox(height: 10),
        child,
      ],
    ),
  );
}

/// 1. "How to get there" — fly into the airport → the pier → the boat. Times only for a live island.
class IslandGettingThere extends StatelessWidget {
  const IslandGettingThere({super.key, required this.route});
  final IslandRoute route;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final name = _name(route, app);
    final legs = liveOfferOf(route);
    final airports = airportNames(route, thai: app.thai);
    final steps = [
      (
        Icons.flight_land,
        t('Fly into $airports', 'บินลง$airports'),
        legs == null ? null : t('You book the flight yourself', 'คุณจองเที่ยวบินเอง'),
      ),
      (
        Icons.place_outlined,
        route.pier.of(app.thai ? 'th' : 'en'),
        legs == null
            ? null
            : t('Van, ${durationText(legs.vanMin, thai: false)}', 'รถตู้ ${durationText(legs.vanMin, thai: true)}'),
      ),
      (
        Icons.directions_boat_outlined,
        t('Boat to $name', 'เรือไป$name'),
        legs == null
            ? null
            : t(
                'Speedboat, ${durationText(legs.boatMin, thai: false)}',
                'สปีดโบ๊ท ${durationText(legs.boatMin, thai: true)}',
              ),
      ),
    ];
    return _Section(
      key: Key('island-getting-there-${route.id}'),
      title: t('How to get there', 'ไปยังไง'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final (i, (icon, title, note)) in steps.indexed)
            Padding(
              key: Key('island-leg-$i'),
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(
                    radius: 18,
                    backgroundColor: SeaColors.seaLight,
                    child: Icon(icon, size: 18, color: SeaColors.navy),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            title,
                            style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
                          ),
                          if (note != null) Text(note, style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          if (legs == null)
            Text(
              t(
                'The usual way there. Boat times and operators are not confirmed yet.',
                'เส้นทางทั่วไป ยังไม่ได้ยืนยันเวลาเรือและผู้ให้บริการ',
              ),
              style: SeaType.style(SeaType.caption, color: SeaColors.muted),
            ),
        ],
      ),
    );
  }
}

/// 2. Beaches and areas (from the API zones).
class IslandZones extends StatelessWidget {
  const IslandZones({super.key, required this.route});
  final IslandRoute route;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final lang = app.thai ? 'th' : 'en';
    if (route.zones.isEmpty) return const SizedBox.shrink();
    return _Section(
      key: Key('island-zones-${route.id}'),
      title: app.t('Beaches and areas', 'หาดและโซน'),
      child: Card(
        margin: EdgeInsets.zero,
        child: Column(
          children: [
            for (final (i, z) in route.zones.indexed) ...[
              if (i > 0) const Divider(height: 1),
              ListTile(
                key: Key('island-zone-${z.id}'),
                dense: true,
                title: Text(
                  z.name.of(lang),
                  style: SeaType.style(SeaType.small, weight: FontWeight.w700, color: SeaColors.navy),
                ),
                subtitle: Text(z.vibe.of(lang), style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// 3. Season (and, for a live island, the park fee guests pay on site).
class IslandSeason extends StatelessWidget {
  const IslandSeason({super.key, required this.route});
  final IslandRoute route;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final offer = liveOfferOf(route);
    Widget row(IconData icon, String label, String value, {Key? key}) => Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 17, color: SeaColors.sea),
          const SizedBox(width: 8),
          Expanded(
            child: Text.rich(
              key: key,
              TextSpan(
                children: [
                  TextSpan(
                    text: '$label: ',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  TextSpan(text: value),
                ],
              ),
              style: SeaType.style(SeaType.small, color: SeaColors.ink),
            ),
          ),
        ],
      ),
    );
    return _Section(
      key: Key('island-season-${route.id}'),
      title: offer == null ? t('Season', 'ฤดูกาล') : t('Season and park fee', 'ฤดูและค่าอุทยาน'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          row(
            Icons.wb_sunny_outlined,
            t('Best season', 'ช่วงทะเลดี'),
            bestSeason(route.highSeasonMonths, thai: app.thai),
            key: const Key('island-best-season'),
          ),
          if (offer != null)
            row(
              Icons.confirmation_number_outlined,
              t('Park fee', 'ค่าอุทยาน'),
              t(
                '${offer.parkName.en}, paid on site (not in the price)',
                '${offer.parkName.th} จ่ายเองที่เกาะ (ไม่รวมในราคา)',
              ),
            ),
        ],
      ),
    );
  }
}

/// 4. The action, by the API status: live = price + Book · soon = waitlist + WhatsApp · info = text only.
/// The price is the API's `route.offer.priceThb`; a live island without an offer gets Book with no price.
class IslandAction extends StatelessWidget {
  const IslandAction({super.key, required this.route, required this.onBook});
  final IslandRoute route;
  final VoidCallback onBook;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final name = _name(route, app);
    Widget box({required Key key, required List<Widget> children}) => Card(
      key: key,
      margin: const EdgeInsets.fromLTRB(16, 20, 16, 0),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
      ),
    );
    Widget badge() => Align(
      alignment: Alignment.centerLeft,
      child: IslandBadge(status: route.status),
    );

    if (route.isLive) {
      final offer = liveOfferOf(route);
      return box(
        key: const Key('pkg-flagship'),
        children: [
          badge(),
          if (offer != null && offer.priceThb > 0) ...[
            const SizedBox(height: 12),
            Text(
              app.money(offer.priceThb),
              key: const Key('island-price'),
              style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
            ),
            Text(
              t(
                'per person, round trip — van, boat and beach longtail',
                'ต่อคน ไป–กลับ รวมรถ เรือ และเรือหางยาวส่งหน้าหาด',
              ),
              style: SeaType.style(SeaType.small, color: SeaColors.muted),
            ),
          ],
          const SizedBox(height: 14),
          FilledButton.icon(
            key: const Key('book-cta'),
            style: FilledButton.styleFrom(backgroundColor: SeaColors.coral, minimumSize: const Size(64, 48)),
            onPressed: onBook,
            icon: const Icon(Icons.arrow_forward, size: 18),
            label: Text(seaLabel('action.book_now', thai: app.thai)),
          ),
          TextButton(
            key: const Key('island-check-flight'),
            onPressed: onBook,
            child: Text(t('Check if your flight makes the boat', 'เช็กก่อนว่าเที่ยวบินทันเรือไหม')),
          ),
        ],
      );
    }

    if (route.takesWaitlist) {
      return box(
        key: Key('soon-route-${route.id}'),
        children: [
          badge(),
          const SizedBox(height: 12),
          Text(
            t('Not open for booking yet', 'ยังไม่เปิดจอง'),
            style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
          ),
          const SizedBox(height: 12),
          WaitlistForm(key: ValueKey('waitlist-${route.id}'), route: route),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            key: const Key('island-whatsapp'),
            onPressed: () {
              hapticTap();
              openSeatooWhatsApp(
                context,
                t(
                  'Hi SEATOO, I\'d like to ask about: ${route.island.en}',
                  'สวัสดีครับ/ค่ะ สนใจสอบถาม: ${route.island.th}',
                ),
              );
            },
            icon: const Icon(Icons.chat_bubble_outline, size: 18),
            label: Text(seaLabel('action.ask_whatsapp', thai: app.thai)),
          ),
        ],
      );
    }

    // `info`: travel information only — no booking, no waitlist, no buttons.
    return box(
      key: Key('info-route-${route.id}'),
      children: [
        badge(),
        const SizedBox(height: 12),
        Text(
          t(
            'This page is travel information for $name. SEATOO does not sell trips to this island.',
            'หน้านี้เป็นข้อมูลการเดินทางไป$name SEATOO ไม่ได้ขายการเดินทางไปเกาะนี้',
          ),
          style: SeaType.style(SeaType.small, color: SeaColors.ink),
        ),
      ],
    );
  }
}

/// "Before you book" for a route whose transfer the API marks `arrivalGuarantee` (Hat Yai → Koh Lipe).
/// Same promise as the website `/guarantee` summary. Shown only when the server says the item carries it.
/// The room cap is the API's `offer.overnightCapThb`.
class GuaranteeSummary extends StatelessWidget {
  const GuaranteeSummary({super.key, required this.offer});
  final LiveOffer offer;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final cap = baht(offer.overnightCapThb); // the promise is in THB, never a converted amount
    final items = [
      (
        Icons.verified_user_outlined,
        t(
          '${seaLabel('guarantee.name', thai: false)}: Hat Yai → Koh Lipe on eligible flights. If a delay makes you miss the boat, we move you to the next van and boat with seats, free.',
          '${seaLabel('guarantee.name', thai: true)}: หาดใหญ่ → เกาะหลีเป๊ะ กับเที่ยวบินที่เข้าเงื่อนไข ถ้าดีเลย์จนตกเรือ เราย้ายคุณไปรถ–เรือรอบถัดไปที่มีที่นั่ง ฟรี',
        ),
      ),
      (
        Icons.hotel_outlined,
        t(
          'No more boats that day: we book the next-morning boat and arrange or reimburse one night near Pak Bara pier, up to $cap per room (keep the receipt).',
          'ไม่มีรอบในวันนั้นแล้ว: เราจองเรือเช้าวันถัดไป และจัดหาหรือคืนค่าที่พัก 1 คืนใกล้ท่าเรือปากบารา ไม่เกิน $cap ต่อห้อง (เก็บใบเสร็จไว้)',
        ),
      ),
      (
        Icons.flight_outlined,
        t(
          'Flight tickets and flight changes are never included. The park fee is paid on site.',
          'ไม่รวมตั๋วเครื่องบินหรือค่าเปลี่ยนเที่ยวบินในทุกกรณี ค่าอุทยานจ่ายเองที่เกาะ',
        ),
      ),
      (Icons.event_available_outlined, t('Free cancellation up to 48 hours before.', 'ยกเลิกฟรีล่วงหน้า 48 ชั่วโมง')),
      (
        Icons.lock_outline,
        t(
          'You pay on the Stripe page (card or PromptPay), in THB.',
          'ชำระเงินผ่านหน้า Stripe (บัตรหรือพร้อมเพย์) เป็นเงินบาท',
        ),
      ),
    ];
    return Card(
      key: const Key('guarantee-summary'),
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      color: SeaColors.sand,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t('Before you book', 'ก่อนจอง'),
              style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
            ),
            const SizedBox(height: 8),
            for (final (icon, text) in items)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(icon, size: 16, color: SeaColors.sea),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(text, style: SeaType.style(SeaType.caption, color: SeaColors.ink)),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// 5. Trips on a live island: bookable items first, then at most 3 on-request trips, the rest behind "See all".
class IslandTrips extends StatefulWidget {
  const IslandTrips({super.key, required this.route, required this.items, required this.onOpen, required this.onBook});
  final IslandRoute route;
  final List<CatalogItem> items;
  final void Function(CatalogItem) onOpen;
  final VoidCallback onBook;

  @override
  State<IslandTrips> createState() => _IslandTripsState();
}

class _IslandTripsState extends State<IslandTrips> {
  bool _all = false;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final items = widget.items;
    if (items.isEmpty) return const SizedBox.shrink();
    final split = splitTrips(items);
    return _Section(
      key: Key('island-trips-${widget.route.id}'),
      title: t('Trips on ${widget.route.island.en}', 'ทริปบน${widget.route.island.th}'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final i in split.bookable) _TripRow(item: i, onOpen: widget.onOpen, onBook: widget.onBook),
          for (final i in split.first) _TripRow(item: i, onOpen: widget.onOpen, onBook: widget.onBook),
          if (split.first.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 2, bottom: 4),
              child: Text(
                t(
                  'The others can\'t be booked online yet. Ask us on WhatsApp.',
                  'รายการอื่นยังจองออนไลน์ไม่ได้ ถามรายละเอียดทาง WhatsApp',
                ),
                style: SeaType.style(SeaType.caption, color: SeaColors.muted),
              ),
            ),
          if (_all)
            for (final i in split.more) _TripRow(item: i, onOpen: widget.onOpen, onBook: widget.onBook),
          if (split.more.isNotEmpty && !_all)
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(
                key: const Key('island-trips-more'),
                onPressed: () {
                  hapticTap();
                  setState(() => _all = true);
                },
                icon: const Icon(Icons.expand_more, size: 18),
                label: Text(t('See all trips (${items.length})', 'ดูทริปทั้งหมด (${items.length})')),
              ),
            ),
        ],
      ),
    );
  }
}

class _TripRow extends StatelessWidget {
  const _TripRow({required this.item, required this.onOpen, required this.onBook});
  final CatalogItem item;
  final void Function(CatalogItem) onOpen;
  final VoidCallback onBook;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final lang = app.thai ? 'th' : 'en';
    final title = item.title.of(lang);
    final price = item.priceOnRequest
        ? t('Price on WhatsApp', 'ถามราคาทาง WhatsApp')
        : item.bookable
        ? app.money(item.priceFrom)
        : '${t('Reference price', 'ราคาอ้างอิง')} ${app.money(item.priceFrom)}';
    final rating = catalogRatingText(item);
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        key: Key('catalog-${item.slug}'),
        onTap: () => onOpen(item),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(SeaRadius.md),
                    child: SizedBox(width: 76, height: 60, child: CatalogPhoto(image: item.image)),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
                        ),
                        const SizedBox(height: 2),
                        Text(item.duration.of(lang), style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
                        if (rating != null)
                          Text(
                            rating,
                            key: Key('rating-${item.slug}'),
                            style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.navy),
                          ),
                        Text(
                          price,
                          key: Key('price-${item.slug}'),
                          style: SeaType.style(
                            SeaType.caption,
                            weight: FontWeight.w800,
                            color: item.priceOnRequest ? SeaColors.muted : SeaColors.coral,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              if (item.bookable)
                OutlinedButton.icon(
                  key: Key('island-trip-book-${item.slug}'),
                  onPressed: () => item.kind == 'transfer' ? onBook() : onOpen(item),
                  icon: const Icon(Icons.arrow_forward, size: 16),
                  label: Text(seaLabel('action.book_now', thai: app.thai)),
                )
              else
                OutlinedButton.icon(
                  key: Key('island-trip-ask-${item.slug}'),
                  onPressed: () {
                    hapticTap();
                    openSeatooWhatsApp(
                      context,
                      t(
                        'Hi SEATOO, I\'d like to ask about: ${item.title.en}',
                        'สวัสดีครับ/ค่ะ สนใจสอบถาม: ${item.title.th}',
                      ),
                    );
                  },
                  icon: const Icon(Icons.chat_bubble_outline, size: 16),
                  label: Text(seaLabel('action.ask_whatsapp', thai: app.thai)),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// R-10: a list didn't load — say so, offer a retry and WhatsApp. Never bundled stand-ins.
class LoadErrorCard extends StatelessWidget {
  const LoadErrorCard({super.key, required this.loading, required this.onRetry, this.retryKey, this.whatsappKey});
  final bool loading;
  final VoidCallback onRetry;
  final Key? retryKey;
  final Key? whatsappKey;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    return Card(
      margin: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                const Icon(Icons.cloud_off_outlined, size: 18, color: SeaColors.muted),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    seaErrorText('network', thai: app.thai),
                    style: SeaType.style(SeaType.small, weight: FontWeight.w700, color: SeaColors.navy),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            OutlinedButton.icon(
              key: retryKey,
              onPressed: loading ? null : onRetry,
              icon: const Icon(Icons.refresh, size: 18),
              label: Text(seaLabel('action.retry', thai: app.thai)),
            ),
            if (whatsappKey != null) ...[
              const SizedBox(height: 8),
              FilledButton.icon(
                key: whatsappKey,
                style: FilledButton.styleFrom(backgroundColor: SeaColors.navy),
                onPressed: () {
                  hapticTap();
                  openSeatooWhatsApp(
                    context,
                    app.t(
                      'Hi SEATOO, I\'d like to ask about trips and stays.',
                      'สวัสดี SEATOO ขอสอบถามเรื่องทริปและที่พัก',
                    ),
                  );
                },
                icon: const Icon(Icons.chat_bubble_outline, size: 18),
                label: Text(seaLabel('action.ask_whatsapp', thai: app.thai)),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Real waitlist sign-up (`POST /api/v1/waitlist`) — only for `soon` islands (the API answers 409 for `info`).
class WaitlistForm extends StatefulWidget {
  const WaitlistForm({super.key, required this.route, this.closeOnSuccess = false});
  final IslandRoute route;
  final bool closeOnSuccess;

  @override
  State<WaitlistForm> createState() => _WaitlistFormState();
}

class _WaitlistFormState extends State<WaitlistForm> {
  final _contact = TextEditingController();
  bool _busy = false;
  bool _done = false;
  String? _error;

  @override
  void dispose() {
    _contact.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final app = AppScope.of(context);
    final raw = _contact.text.trim();
    if (raw.isEmpty) {
      setState(() => _error = seaErrorText('contact_required', thai: app.thai));
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    final isEmail = raw.contains('@');
    try {
      await app.api.joinWaitlist(
        route: widget.route.id,
        email: isEmail ? raw : null,
        phone: isEmail ? null : raw,
        lang: app.thai ? 'th' : 'en',
        source: 'seatoo_app',
      );
      if (!mounted) return;
      setState(() => _done = true);
      if (widget.closeOnSuccess) Navigator.pop(context);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = errorText(e, app));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final name = _name(widget.route, app);
    final id = widget.route.id;
    if (_done) {
      return Container(
        key: Key('waitlist-done-$id'),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: SeaColors.seaLight, borderRadius: BorderRadius.circular(SeaRadius.md)),
        child: Row(
          children: [
            const Icon(Icons.check_circle, color: SeaColors.ok),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                t('Saved. We\'ll tell you when $name opens.', 'บันทึกแล้ว เราจะแจ้งคุณเมื่อเปิดจอง$name'),
                style: SeaType.style(SeaType.small, weight: FontWeight.w700, color: SeaColors.navy),
              ),
            ),
          ],
        ),
      );
    }
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          t('Leave your contact and we\'ll tell you when $name opens.', 'ลงชื่อไว้ เราแจ้งคุณเมื่อเปิดจอง$name'),
          style: SeaType.style(SeaType.small, color: SeaColors.ink),
        ),
        const SizedBox(height: 10),
        TextField(
          key: Key('waitlist-input-$id'),
          controller: _contact,
          decoration: InputDecoration(
            labelText: t('Email or phone / WhatsApp', 'อีเมล หรือเบอร์โทร / WhatsApp'),
            hintText: 'you@example.com',
            prefixIcon: const Icon(Icons.notifications_none),
          ),
          onSubmitted: (_) => _submit(),
        ),
        if (_error != null)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text(_error!, style: const TextStyle(color: SeaColors.danger, fontSize: 12)),
          ),
        const SizedBox(height: 10),
        FilledButton.icon(
          key: Key('waitlist-submit-$id'),
          style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
          onPressed: _busy ? null : _submit,
          icon: _busy
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              : const Icon(Icons.notifications_active_outlined, size: 18),
          label: Text(t('Tell me when it opens', 'แจ้งฉันเมื่อเปิดจอง')),
        ),
      ],
    );
  }
}
