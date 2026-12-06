import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_state.dart';
import '../ui.dart';

/// Opens [url] in the phone's browser (same way as the /booking payment page).
Future<void> _open(BuildContext context, Uri url) async {
  final app = AppScope.of(context);
  bool ok;
  try {
    ok = await launchUrl(url, mode: LaunchMode.externalApplication);
  } catch (_) {
    ok = false;
  }
  if (!ok && context.mounted) {
    showSnack(context, app.t('Couldn’t open the page.', 'เปิดหน้านี้ไม่ได้'), error: true);
  }
}

/// Loads [load] once (and reloads when [reloadKey] changes); shows nothing while loading or when the call fails (V-6).
abstract class _Loader<T, W extends StatefulWidget> extends State<W> {
  T? data;
  bool _started = false;

  String? get reloadKey => null;
  Future<T> load(SeatooApi api);

  void _fetch() {
    final key = reloadKey;
    load(AppScope.of(context).api)
        .then((v) {
          if (mounted && key == reloadKey) setState(() => data = v);
        })
        .catchError((Object _) {
          /* hide the section */
        });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _fetch();
  }

  @override
  void didUpdateWidget(covariant W oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_started) {
      setState(() => data = null);
      _fetch();
    }
  }
}

/// Island season + next days' sea forecast (V-8, I-1). Guidance only.
class SeaCard extends StatefulWidget {
  const SeaCard({super.key, this.route});
  final String? route;
  @override
  State<SeaCard> createState() => _SeaCardState();
}

class _SeaCardState extends _Loader<SeaReport, SeaCard> {
  @override
  String? get reloadKey => widget.route;

  @override
  Future<SeaReport> load(SeatooApi api) => api.sea(route: widget.route);

  @override
  void didUpdateWidget(covariant SeaCard oldWidget) {
    if (oldWidget.route != widget.route) super.didUpdateWidget(oldWidget);
  }

  @override
  Widget build(BuildContext context) {
    final r = data;
    if (r == null) return const SizedBox.shrink();
    final app = AppScope.of(context);
    final t = app.t;
    final days = r.days.take(5).toList();
    return Card(
      key: const Key('sea-card'),
      child: Padding(
        padding: const EdgeInsets.all(SeaSpace.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.waves, color: SeaColors.sea),
                const SizedBox(width: SeaSpace.sm),
                Expanded(
                  child: Text(t('Sea & season', 'ทะเลและฤดูกาล'), style: const TextStyle(fontWeight: FontWeight.w800)),
                ),
                Pill(
                  seaLabel('season.${r.season}', thai: app.thai),
                  key: const Key('season'),
                  color: seaTone('season', r.season),
                ),
              ],
            ),
            const SizedBox(height: SeaSpace.sm),
            if (days.isEmpty)
              Text(
                seaLabel('sea.unavailable', thai: app.thai),
                style: const TextStyle(color: SeaColors.muted),
              )
            else
              for (final d in days)
                Padding(
                  key: Key('sea-${d.date}'),
                  padding: const EdgeInsets.symmetric(vertical: 3),
                  child: Row(
                    children: [
                      SizedBox(width: 110, child: Text(prettyDate(d.date, thai: app.thai))),
                      Pill(seaLabel('sea.${d.level}', thai: app.thai), color: seaTone('sea', d.level)),
                      const SizedBox(width: SeaSpace.sm),
                      Text('${d.waveHeightMaxM.toStringAsFixed(1)} m', style: const TextStyle(color: SeaColors.muted)),
                    ],
                  ),
                ),
            const SizedBox(height: SeaSpace.sm),
            Text(
              t(
                'For guidance only — boat operators decide whether boats run.',
                'ข้อมูลประกอบเท่านั้น เรือออกหรือไม่ ผู้ให้บริการเรือเป็นคนตัดสิน',
              ),
              key: const Key('sea-disclaimer'),
              style: SeaType.style(SeaType.caption, color: SeaColors.muted),
            ),
          ],
        ),
      ),
    );
  }
}

/// "What to do on the island" (V-4/V-6/I-1): journal guides + curated partners per topic.
class IslandGuide extends StatefulWidget {
  const IslandGuide({super.key, this.route});
  final String? route;
  @override
  State<IslandGuide> createState() => _IslandGuideState();
}

class _IslandGuideState extends _Loader<List<GuideSection>, IslandGuide> {
  @override
  String? get reloadKey => widget.route;

  @override
  Future<List<GuideSection>> load(SeatooApi api) => api.islandGuide(route: widget.route);

  @override
  void didUpdateWidget(covariant IslandGuide oldWidget) {
    if (oldWidget.route != widget.route) super.didUpdateWidget(oldWidget);
  }

  static IconData _icon(String kind) => switch (kind) {
    'islands' => Icons.landscape,
    'diving' => Icons.scuba_diving,
    'water' => Icons.kayaking,
    'food' => Icons.restaurant,
    _ => Icons.explore,
  };

  @override
  Widget build(BuildContext context) {
    final sections = (data ?? const <GuideSection>[])
        .where((s) => s.articles.isNotEmpty || s.partners.isNotEmpty)
        .toList();
    if (sections.isEmpty) return const SizedBox.shrink();
    final app = AppScope.of(context);
    final lang = app.thai ? 'th' : 'en';
    final base = app.api.baseUrl;
    return Column(
      key: const Key('island-guide'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(SeaSpace.lg + 4, SeaSpace.lg, SeaSpace.lg, SeaSpace.xs),
          child: Text(
            app.t('What to do on Koh Lipe', 'เที่ยวอะไรดีบนเกาะหลีเป๊ะ'),
            style: SeaType.style(SeaType.title, weight: FontWeight.w800),
          ),
        ),
        for (final s in sections)
          Card(
            key: Key('guide-${s.kind}'),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: SeaSpace.sm),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  ListTile(
                    leading: CircleAvatar(
                      backgroundColor: SeaColors.seaLight,
                      foregroundColor: SeaColors.sea,
                      child: Icon(_icon(s.kind)),
                    ),
                    title: Text(s.title.of(lang), style: const TextStyle(fontWeight: FontWeight.w800)),
                  ),
                  for (final a in s.articles)
                    ListTile(
                      key: Key('article-${a.slug}'),
                      dense: true,
                      leading: const Icon(Icons.menu_book, size: 20, color: SeaColors.muted),
                      title: Text(a.title.of(lang)),
                      trailing: const Icon(Icons.open_in_new, size: 18),
                      onTap: () => _open(context, Uri.parse('$base/journal/${Uri.encodeComponent(a.slug)}')),
                    ),
                  for (final p in s.partners) _PartnerTile(partner: p, lang: lang),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

class _PartnerTile extends StatelessWidget {
  const _PartnerTile({required this.partner, required this.lang});
  final PartnerListing partner;
  final String lang;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final p = partner;
    final area = p.area.of(lang);
    final digits = (p.whatsapp ?? '').replaceAll(RegExp(r'[^0-9]'), '');
    return Container(
      key: Key('partner-${p.id}'),
      margin: const EdgeInsets.symmetric(horizontal: SeaSpace.lg, vertical: SeaSpace.xs),
      padding: const EdgeInsets.all(SeaSpace.md),
      decoration: BoxDecoration(color: SeaColors.sand, borderRadius: BorderRadius.circular(SeaRadius.sm)),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(p.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                if (area.isNotEmpty) Text(area, style: const TextStyle(color: SeaColors.muted)),
                if (p.priceFrom != null) Text(app.t('from ${baht(p.priceFrom!)}', 'เริ่มต้น ${baht(p.priceFrom!)}')),
              ],
            ),
          ),
          if (digits.isNotEmpty)
            OutlinedButton.icon(
              key: Key('wa-${p.id}'),
              onPressed: () => _open(context, Uri.parse('https://wa.me/$digits')),
              icon: const Icon(Icons.chat, size: 18),
              label: const Text('WhatsApp'),
            ),
        ],
      ),
    );
  }
}
