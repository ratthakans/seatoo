import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_state.dart';
import '../packages_catalog.dart';
import '../ui.dart';
import 'book_screen.dart';
import 'login_sheet.dart';
import 'trip_info.dart';
import 'trip_screen.dart';

/// Main guest shell: Explore (photo hero + bookable packages + resort bundles + experiences),
/// My Trips (upcoming/past boarding passes + lookup), and Koh Lipe (live sea forecast + guide).
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _code = TextEditingController();
  Map<String, GuestBooking> _trips = {};
  int _tab = 0;
  bool _loading = false;
  bool _finding = false;
  String? _error;

  /// Booking codes are trimmed and upper-cased; "Find" stays disabled while the field is empty.
  String get _codeValue => _code.text.trim().toUpperCase();

  @override
  void initState() {
    super.initState();
    _code.addListener(_onCodeChanged);
  }

  void _onCodeChanged() => setState(() {});

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_trips.isEmpty && !_loading) _load();
  }

  @override
  void dispose() {
    _code
      ..removeListener(_onCodeChanged)
      ..dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final app = AppScope.of(context);
    setState(() {
      _loading = true;
      _error = null;
    });
    final found = <String, GuestBooking>{};
    try {
      if (app.user != null) {
        for (final b in (await app.api.myTrips()).bookings) {
          found[b.code] = b;
        }
      }
      for (final code in app.savedCodes.where((c) => !found.containsKey(c))) {
        try {
          found[code] = (await app.api.booking(code)).booking;
        } on ApiException catch (e) {
          if (e.code == 'not_found') await app.forgetCode(code);
          if (e.isNetwork) rethrow;
        }
      }
      if (mounted) setState(() => _trips = found);
    } on ApiException catch (e) {
      if (e.isUnauthorized) await app.signOut();
      if (mounted) setState(() => _error = errorText(e, app));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _open(String code) async {
    final app = AppScope.of(context);
    await app.rememberCode(code);
    if (!mounted) return;
    ScaffoldMessenger.of(context).clearSnackBars();
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => TripScreen(code: code.trim().toUpperCase())));
    _load();
  }

  Future<void> _openBook({String? initialStay}) async {
    hapticTap();
    ScaffoldMessenger.of(context).clearSnackBars();
    final code = await Navigator.of(context)
        .push<String>(MaterialPageRoute(builder: (_) => BookScreen(initialStay: initialStay)));
    if (code != null) await _open(code);
  }

  Future<void> _find() async {
    final app = AppScope.of(context);
    final code = _codeValue;
    if (code.isEmpty || _finding) return;
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    setState(() => _finding = true);
    try {
      await app.api.booking(code);
      _code.clear();
      if (mounted) setState(() => _finding = false);
      await _open(code);
    } on ApiException catch (e) {
      if (mounted) {
        setState(() => _finding = false);
        showSnack(context, errorText(e, app), error: true);
      }
    }
  }

  Future<void> _openAccount() async {
    final app = AppScope.of(context);
    if (app.user == null) {
      await showLoginSheet(context);
      _load();
      return;
    }
    final t = app.t;
    final u = app.user!;
    final out = await showModalBottomSheet<bool>(
      context: context,
      showDragHandle: true,
      backgroundColor: SeaColors.surface,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  CircleAvatar(
                    radius: 24,
                    backgroundColor: SeaColors.seaLight,
                    child: Text(
                      (u.name.isNotEmpty ? u.name[0] : 'S').toUpperCase(),
                      style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          u.name.isNotEmpty ? u.name : t('SEATOO Traveller', 'สมาชิก SEATOO'),
                          style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                        ),
                        Text(u.phone, style: SeaType.style(SeaType.small, color: SeaColors.muted)),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              const Divider(),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.chat_bubble_outline, color: SeaColors.ok),
                title: Text(t('Message SEATOO Concierge', 'ติดต่อทีม SEATOO ทาง WhatsApp')),
                subtitle: Text(t('Instant help with flights, boats & stays', 'สอบถามไฟลท์ เรือ หรือแพ็กเกจที่พัก')),
                trailing: const Icon(Icons.open_in_new, size: 18),
                onTap: () {
                  Navigator.pop(ctx, false);
                  _launchWhatsApp(
                    t('Hi SEATOO, I need help with my Koh Lipe trip.', 'สวัสดี SEATOO ต้องการสอบถามทริปเกาะหลีเป๊ะ'),
                  );
                },
              ),
              const SizedBox(height: 8),
              OutlinedButton.icon(
                onPressed: () => Navigator.pop(ctx, true),
                icon: const Icon(Icons.logout, size: 18, color: SeaColors.danger),
                label: Text(
                  seaLabel('action.sign_out', thai: app.thai),
                  style: const TextStyle(color: SeaColors.danger),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    if (out == true) {
      await app.signOut();
      _load();
    }
  }

  Future<void> _launchWhatsApp(String text) async {
    final app = AppScope.of(context);
    var ok = false;
    try {
      ok = await launchUrl(
        Uri.parse('https://wa.me/66619645369?text=${Uri.encodeComponent(text)}'),
        mode: LaunchMode.externalApplication,
      );
    } catch (_) {}
    if (!ok && mounted) {
      showSnack(context, app.t('Couldn’t open WhatsApp.', 'เปิด WhatsApp ไม่ได้'), error: true);
    }
  }

  void _showResortBundleSheet(ResortBundle r) {
    hapticTap();
    final app = AppScope.of(context);
    final t = app.t;
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: SeaColors.surface,
      clipBehavior: Clip.antiAlias,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.78,
        maxChildSize: 0.92,
        minChildSize: 0.5,
        builder: (_, controller) => ListView(
          controller: controller,
          padding: EdgeInsets.zero,
          children: [
            Stack(
              children: [
                AspectRatio(
                  aspectRatio: 16 / 10,
                  child: Image.asset(r.asset, fit: BoxFit.cover),
                ),
                Positioned(
                  top: 12,
                  right: 12,
                  child: CircleAvatar(
                    backgroundColor: Colors.black54,
                    child: IconButton(
                      icon: const Icon(Icons.close, color: Colors.white, size: 20),
                      onPressed: () => Navigator.pop(ctx),
                    ),
                  ),
                ),
                Positioned(
                  left: 14,
                  bottom: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: SeaColors.navy.withValues(alpha: 0.85),
                      borderRadius: BorderRadius.circular(SeaRadius.pill),
                    ),
                    child: Text(
                      '${app.thai ? r.beachTh : r.beachEn} · ★ ${r.rating} (${r.reviews})',
                      style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: Colors.white),
                    ),
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    r.name,
                    style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    app.thai ? r.summaryTh : r.summaryEn,
                    style: SeaType.style(SeaType.body, color: SeaColors.muted),
                  ),
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: SeaColors.seaLight,
                      borderRadius: BorderRadius.circular(SeaRadius.md),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(Icons.sailing, color: SeaColors.sea, size: 20),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                t('Seamless beach drop-off', 'ส่งตรงถึงหน้าหาดรีสอร์ต'),
                                style: SeaType.style(SeaType.small, weight: FontWeight.w700, color: SeaColors.navy),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                app.thai ? r.dropPointTh : r.dropPointEn,
                                style: SeaType.style(SeaType.small, color: SeaColors.ink),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final a in (app.thai ? r.amenitiesTh : r.amenitiesEn)) Pill(a, color: SeaColors.navy),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: SeaColors.background,
                      borderRadius: BorderRadius.circular(SeaRadius.md),
                      border: Border.all(color: SeaColors.hairline),
                    ),
                    child: Column(
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(t('SEATOO Round-Trip Transfer', 'แพ็กเกจรถ–เรือไป–กลับ SEATOO')),
                            Text(
                              '${baht(3400)} ${t('/ pax', '/ ท่าน')}',
                              style: const TextStyle(fontWeight: FontWeight.w800, color: SeaColors.navy),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(t('Resort stay guide rate', 'ราคาห้องพักเริ่มต้น (โดยประมาณ)')),
                            Text(
                              '${baht(r.pricePerNight)} ${t('/ night', '/ คืน')}',
                              style: const TextStyle(fontWeight: FontWeight.w700, color: SeaColors.muted),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                      onPressed: () {
                        Navigator.pop(ctx);
                        _openBook(initialStay: r.name);
                      },
                      icon: const Icon(Icons.directions_boat),
                      label: Text(
                        t('Book transfer to ${r.name} · ฿3,400', 'จองรถ–เรือส่งถึง ${r.name} · ฿3,400'),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () {
                        Navigator.pop(ctx);
                        _launchWhatsApp(
                          t(
                            'Hi SEATOO, I would like a Room + Transfer package quote for ${r.name} on Koh Lipe.',
                            'สวัสดี SEATOO สนใจแพ็กเกจห้องพัก + รถ–เรือ สำหรับ ${r.name} เกาะหลีเป๊ะ ครับ',
                          ),
                        );
                      },
                      icon: const Icon(Icons.chat_bubble_outline, size: 18, color: SeaColors.ok),
                      label: Text(
                        t('Request Room + Transfer Bundle (WhatsApp)', 'ขอราคาแพ็กเกจห้องพัก + รถ–เรือ (WhatsApp)'),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showExperienceSheet(ExperiencePackage exp) {
    hapticTap();
    final app = AppScope.of(context);
    final t = app.t;
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: SeaColors.surface,
      clipBehavior: Clip.antiAlias,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => SafeArea(
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Stack(
                children: [
                  AspectRatio(
                    aspectRatio: 16 / 9,
                    child: Image.asset(exp.asset, fit: BoxFit.cover),
                  ),
                  Positioned(
                    top: 12,
                    right: 12,
                    child: CircleAvatar(
                      backgroundColor: Colors.black54,
                      child: IconButton(
                        icon: const Icon(Icons.close, color: Colors.white, size: 20),
                        onPressed: () => Navigator.pop(ctx),
                      ),
                    ),
                  ),
                  Positioned(
                    left: 14,
                    bottom: 12,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                      decoration: BoxDecoration(
                        color: SeaColors.navy.withValues(alpha: 0.85),
                        borderRadius: BorderRadius.circular(SeaRadius.pill),
                      ),
                      child: Text(
                        app.thai ? exp.durationTh : exp.durationEn,
                        style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: Colors.white),
                      ),
                    ),
                  ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      app.thai ? exp.titleTh : exp.titleEn,
                      style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      app.thai ? exp.subtitleTh : exp.subtitleEn,
                      style: SeaType.style(SeaType.body, color: SeaColors.muted),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      '${t('From', 'เริ่มต้น')} ${baht(exp.priceFrom)} ${app.thai ? exp.unitTh : exp.unitEn}',
                      style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.coral),
                    ),
                    const SizedBox(height: 12),
                    for (final h in (app.thai ? exp.highlightsTh : exp.highlightsEn))
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 3),
                        child: Row(
                          children: [
                            const Icon(Icons.check_circle, size: 18, color: SeaColors.ok),
                            const SizedBox(width: 8),
                            Expanded(child: Text(h)),
                          ],
                        ),
                      ),
                    const SizedBox(height: 18),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        style: FilledButton.styleFrom(backgroundColor: SeaColors.navy),
                        onPressed: () {
                          Navigator.pop(ctx);
                          _launchWhatsApp(
                            t(
                              'Hi SEATOO, I want to add "${exp.titleEn}" to my Koh Lipe trip.',
                              'สวัสดี SEATOO สนใจจองทริปเสริม "${exp.titleTh}" ครับ',
                            ),
                          );
                        },
                        icon: const Icon(Icons.chat_bubble_outline, size: 18),
                        label: Text(t('Book with SEATOO Concierge', 'จองผ่านทีม SEATOO (WhatsApp)')),
                      ),
                    ),
                    const SizedBox(height: 8),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton(
                        onPressed: () {
                          Navigator.pop(ctx);
                          _openBook();
                        },
                        child: Text(t('Book HDY → Koh Lipe transfer first', 'จองแพ็กเกจรถ–เรือ HDY → หลีเป๊ะก่อน')),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final today = bangkokToday();
    final trips = _trips.values.toList()..sort((a, b) => a.date.compareTo(b.date));
    final upcoming = trips.where((b) => b.returnDate.compareTo(today) >= 0 && b.status != 'cancelled').toList();
    final past = trips.where((b) => !upcoming.contains(b)).toList();

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        body: IndexedStack(
          index: _tab,
          children: [
            _buildExploreTab(context, app, upcoming),
            _buildTripsTab(context, app, upcoming, past),
            _buildIslandTab(context, app),
          ],
        ),
        bottomNavigationBar: Container(
          decoration: const BoxDecoration(
            color: SeaColors.surface,
            border: Border(top: BorderSide(color: SeaColors.hairline)),
          ),
          child: NavigationBar(
            selectedIndex: _tab,
            backgroundColor: SeaColors.surface,
            indicatorColor: SeaColors.seaLight,
            elevation: 0,
            onDestinationSelected: (i) {
              hapticTap();
              setState(() => _tab = i);
            },
            destinations: [
              NavigationDestination(
                icon: const Icon(Icons.explore_outlined),
                selectedIcon: const Icon(Icons.explore, color: SeaColors.navy),
                label: t('Explore', 'สำรวจ'),
              ),
              NavigationDestination(
                icon: Badge(
                  isLabelVisible: upcoming.isNotEmpty,
                  backgroundColor: SeaColors.coral,
                  label: Text('${upcoming.length}'),
                  child: const Icon(Icons.confirmation_number_outlined),
                ),
                selectedIcon: Badge(
                  isLabelVisible: upcoming.isNotEmpty,
                  backgroundColor: SeaColors.coral,
                  label: Text('${upcoming.length}'),
                  child: const Icon(Icons.confirmation_number, color: SeaColors.navy),
                ),
                label: t('My Trips', 'ทริปของฉัน'),
              ),
              NavigationDestination(
                icon: const Icon(Icons.waves_outlined),
                selectedIcon: const Icon(Icons.waves, color: SeaColors.navy),
                label: t('Sea Guide', 'คู่มือทะเล'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildExploreTab(BuildContext context, AppState app, List<GuestBooking> upcoming) {
    final t = app.t;
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.only(bottom: 36),
        children: [
          _PhotoHero(onBook: _openBook, onToggleLang: () => app.setThai(!app.thai), onAccount: _openAccount),
          // Compact ticket lookup card (immediately accessible for returning guests & automated tests).
          Card(
            margin: const EdgeInsets.fromLTRB(16, 12, 16, 4),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      key: const Key('find-code'),
                      controller: _code,
                      textCapitalization: TextCapitalization.characters,
                      decoration: InputDecoration(
                        labelText: t('Have a booking code?', 'มีรหัสการจองแล้ว?'),
                        hintText: 'ST-XXXXXX',
                        prefixIcon: const Icon(Icons.confirmation_number_outlined, size: 20),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      ),
                      textInputAction: TextInputAction.search,
                      onSubmitted: (_) {
                        if (_codeValue.isNotEmpty) _find();
                      },
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton(
                    key: const Key('find-btn'),
                    style: seaPrimaryButton().copyWith(minimumSize: const WidgetStatePropertyAll(Size(68, 46))),
                    onPressed: (_codeValue.isEmpty || _finding) ? null : _find,
                    child: _finding
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : Text(t('Find', 'ค้นหา')),
                  ),
                ],
              ),
            ),
          ),
          // Next upcoming trip banner right on Explore if the user has one!
          if (upcoming.isNotEmpty) ...[
            _SectionHeader(
              title: t('Your next trip', 'ทริปถัดไปของคุณ'),
              actionLabel: t('All (${upcoming.length})', 'ทั้งหมด (${upcoming.length})'),
              onAction: () => setState(() => _tab = 1),
            ),
            _TripCard(booking: upcoming.first, onTap: () => _open(upcoming.first.code)),
          ],
          // Destination switcher strip (Koh Lipe live + Thailand Islands roadmap)
          _islandSelectorStrip(app),
          // 1. Flagship Bookable Package
          _SectionHeader(
            title: t('Featured transfer package', 'แพ็กเกจยอดนิยม · จองได้ทันที'),
            subtitle: t(
              'One ticket from Hat Yai Airport to Koh Lipe beach',
              'ตั๋วใบเดียวครบทุกต่อ จากสนามบินถึงหน้าหาด',
            ),
          ),
          _FlagshipPackageCard(onBook: _openBook),
          // 2. Resort + Transfer Bundles
          _SectionHeader(
            title: t('Stay + Seamless Transfer', 'แพ็กเกจรีสอร์ต + รถ–เรือครบจบ'),
            subtitle: t(
              'Pick your Koh Lipe resort — longtail lands on your beach',
              'เลือกรีสอร์ตที่ใช่ เรือหางยาวเทียบส่งถึงหน้าหาด',
            ),
          ),
          SizedBox(
            height: 286,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              scrollDirection: Axis.horizontal,
              itemCount: seatooResortBundles.length,
              separatorBuilder: (_, _) => const SizedBox(width: 12),
              itemBuilder: (_, i) => _ResortBundleCard(
                bundle: seatooResortBundles[i],
                onTap: () => _showResortBundleSheet(seatooResortBundles[i]),
              ),
            ),
          ),
          // 3. Island Experiences
          _SectionHeader(
            title: t('Koh Lipe experiences', 'ทริปเสริมบนเกาะหลีเป๊ะ'),
            subtitle: t(
              'Curated local captains & small-group reef trips',
              'กัปตันท้องถิ่นคัดสรร พร้อมบริการรับหน้าหาด',
            ),
          ),
          SizedBox(
            height: 256,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              scrollDirection: Axis.horizontal,
              itemCount: seatooExperiences.length,
              separatorBuilder: (_, _) => const SizedBox(width: 12),
              itemBuilder: (_, i) =>
                  _ExperienceCard(exp: seatooExperiences[i], onTap: () => _showExperienceSheet(seatooExperiences[i])),
            ),
          ),
          // 4. How SEATOO Works
          _SectionHeader(title: t('How it works', 'เดินทางกับ SEATOO ง่ายใน 3 ขั้นตอน')),
          const _HowItWorksCard(),
          // 5. Verified Traveller Reviews & Trust Strip
          _SectionHeader(
            title: t('Trusted by island travellers', 'เสียงจากผู้เดินทางจริง · ★ 4.9'),
            subtitle: t(
              'Licensed operator · Free date change ≥48 h prior',
              'ผู้ให้บริการมีใบอนุญาต ททท. · เลื่อนวันฟรีล่วงหน้า 48 ชม.',
            ),
          ),
          SizedBox(
            height: 176,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              scrollDirection: Axis.horizontal,
              itemCount: seatooGuestReviews.length,
              separatorBuilder: (_, _) => const SizedBox(width: 12),
              itemBuilder: (_, i) => _ReviewCard(review: seatooGuestReviews[i]),
            ),
          ),
          const _TrustGuaranteeCard(),
          // 6. Live Sea & Island Guide teaser
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
            child: Card(
              margin: EdgeInsets.zero,
              color: SeaColors.navy,
              child: InkWell(
                borderRadius: BorderRadius.circular(SeaRadius.lg),
                onTap: () {
                  hapticTap();
                  setState(() => _tab = 2);
                },
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(SeaRadius.md),
                        ),
                        child: const Icon(Icons.waves, color: Colors.white),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              t('Live Koh Lipe sea forecast & guide', 'เช็กคลื่นลมวันนี้ & คู่มือเที่ยวเกาะหลีเป๊ะ'),
                              style: SeaType.style(SeaType.body, weight: FontWeight.w700, color: Colors.white),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              t(
                                '5-day wave heights, season status & local spots',
                                'พยากรณ์คลื่น 5 วัน ฤดูกาล และพิกัดร้านดังบนเกาะ',
                              ),
                              style: SeaType.style(SeaType.caption, color: Colors.white70),
                            ),
                          ],
                        ),
                      ),
                      const Icon(Icons.arrow_forward_ios, size: 16, color: Colors.white70),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTripsTab(BuildContext context, AppState app, List<GuestBooking> upcoming, List<GuestBooking> past) {
    final t = app.t;
    final trips = [...upcoming, ...past];
    return Scaffold(
      appBar: AppBar(
        title: Text(t('My Trips', 'ทริปของฉัน'), style: const TextStyle(fontWeight: FontWeight.w800)),
        actions: [
          TextButton(
            onPressed: () => app.setThai(!app.thai),
            child: Text(app.thai ? 'EN' : 'ไทย', style: const TextStyle(color: Colors.white)),
          ),
          IconButton(
            tooltip: app.user == null ? seaLabel('action.sign_in', thai: app.thai) : t('Account', 'บัญชี'),
            icon: Icon(app.user == null ? Icons.login : Icons.account_circle),
            onPressed: _openAccount,
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.only(top: 12, bottom: 32),
          children: [
            if (_loading && trips.isEmpty) ...const [SeaSkeletonCard(), SeaSkeletonCard()],
            if (_error != null)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: Text(_error!, style: const TextStyle(color: SeaColors.danger)),
              ),
            if (!_loading && upcoming.isEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: const BoxDecoration(color: SeaColors.seaLight, shape: BoxShape.circle),
                        child: const Icon(Icons.confirmation_number_outlined, size: 32, color: SeaColors.sea),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        t('No upcoming trips yet', 'ยังไม่มีทริปที่กำลังจะถึง'),
                        style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        app.user == null
                            ? t(
                                'Sign in with the phone number you booked with, or book a new Koh Lipe package.',
                                'เข้าสู่ระบบด้วยเบอร์ที่ใช้จอง เพื่อดึงตั๋วอัตโนมัติ หรือจองแพ็กเกจเกาะหลีเป๊ะใหม่ได้เลย',
                              )
                            : t(
                                'Ready for turquoise water? Book your seamless Hat Yai → Koh Lipe package.',
                                'พร้อมไปทะเลใสแล้วหรือยัง? จองแพ็กเกจหาดใหญ่ → เกาะหลีเป๊ะได้เลย',
                              ),
                        textAlign: TextAlign.center,
                        style: SeaType.style(SeaType.small, color: SeaColors.muted),
                      ),
                      const SizedBox(height: 16),
                      Wrap(
                        spacing: 10,
                        runSpacing: 8,
                        alignment: WrapAlignment.center,
                        children: [
                          if (app.user == null)
                            OutlinedButton.icon(
                              onPressed: _openAccount,
                              icon: const Icon(Icons.login, size: 18),
                              label: Text(seaLabel('action.sign_in', thai: app.thai)),
                            ),
                          FilledButton.icon(
                            style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                            onPressed: _openBook,
                            icon: const Icon(Icons.directions_boat, size: 18),
                            label: Text(t('Book Package', 'จองแพ็กเกจ')),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            if (upcoming.isNotEmpty) ...[
              _SectionHeader(title: t('Upcoming trips', 'ทริปที่กำลังจะถึง')),
              for (final b in upcoming) _TripCard(booking: b, onTap: () => _open(b.code)),
            ],
            if (past.isNotEmpty) ...[
              _SectionHeader(title: t('Past & cancelled', 'ที่ผ่านมา / ยกเลิก')),
              for (final b in past) _TripCard(booking: b, onTap: () => _open(b.code), dim: true),
            ],
          ],
        ),
      ),
    );
  }

  Widget _islandSelectorStrip(AppState app) {
    final t = app.t;
    return SizedBox(
      height: 44,
      child: ListView.separated(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
        scrollDirection: Axis.horizontal,
        itemCount: seatooIslandsRoadmap.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final d = seatooIslandsRoadmap[i];
          return InkWell(
            borderRadius: BorderRadius.circular(SeaRadius.pill),
            onTap: d.live
                ? null
                : () {
                    hapticTap();
                    _launchWhatsApp(
                      t(
                        'Hi SEATOO, please notify me when ${d.nameEn} transfers launch!',
                        'สวัสดี SEATOO แจ้งเตือนเมื่อเส้นทาง ${d.nameTh} เปิดให้บริการด้วยนะครับ',
                      ),
                    );
                  },
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: d.live ? SeaColors.navy : SeaColors.surface,
                borderRadius: BorderRadius.circular(SeaRadius.pill),
                border: Border.all(color: d.live ? SeaColors.navy : SeaColors.hairline),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 7,
                    height: 7,
                    decoration: BoxDecoration(
                      color: d.live ? const Color(0xFF34D399) : SeaColors.muted.withValues(alpha: 0.45),
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    app.thai ? d.nameTh : d.nameEn,
                    style: SeaType.style(
                      SeaType.caption,
                      weight: FontWeight.w700,
                      color: d.live ? Colors.white : SeaColors.ink,
                    ),
                  ),
                  if (!d.live) ...[
                    const SizedBox(width: 5),
                    Text(t('Soon', 'เร็วๆ นี้'), style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
                  ],
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildIslandTab(BuildContext context, AppState app) {
    final t = app.t;
    return Scaffold(
      appBar: AppBar(
        title: Text(t('Sea Guide', 'คู่มือทะเล'), style: const TextStyle(fontWeight: FontWeight.w800)),
        actions: [
          TextButton(
            onPressed: () => app.setThai(!app.thai),
            child: Text(app.thai ? 'EN' : 'ไทย', style: const TextStyle(color: Colors.white)),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 36),
        children: [
          Stack(
            children: [
              SizedBox(
                height: 164,
                width: double.infinity,
                child: Image.asset('assets/images/exp-longtail.jpg', fit: BoxFit.cover),
              ),
              Positioned.fill(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [Colors.black.withValues(alpha: 0.15), SeaColors.navy.withValues(alpha: 0.85)],
                    ),
                  ),
                ),
              ),
              Positioned(
                left: 20,
                right: 20,
                bottom: 16,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Pill(t('SEA CONDITIONS · LIVE', 'สภาพทะเล · อัปเดตสด'), color: Colors.white),
                    const SizedBox(height: 8),
                    Text(
                      t('Island sea forecast & local guides', 'เช็กคลื่นลม & คู่มือเที่ยวเกาะ'),
                      style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w800),
                    ),
                    Text(
                      t(
                        'Wave heights, high/monsoon season & curated spots by island.',
                        'ความสูงคลื่น ฤดูกาลท่องเที่ยว และพิกัดคัดสรรแยกตามเกาะ',
                      ),
                      style: const TextStyle(color: Colors.white70, fontSize: 13),
                    ),
                  ],
                ),
              ),
            ],
          ),
          _islandSelectorStrip(app),
          const SizedBox(height: 6),
          const SeaCard(),
          const IslandGuide(),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
              onPressed: _openBook,
              icon: const Icon(Icons.directions_boat),
              label: Text(t('Book HDY → Koh Lipe · ฿3,400', 'จองรถ–เรือ หาดใหญ่ → หลีเป๊ะ · ฿3,400')),
            ),
          ),
        ],
      ),
    );
  }
}

class _PhotoHero extends StatelessWidget {
  const _PhotoHero({required this.onBook, required this.onToggleLang, required this.onAccount});
  final VoidCallback onBook;
  final VoidCallback onToggleLang;
  final VoidCallback onAccount;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final topPad = MediaQuery.paddingOf(context).top;
    return ClipRRect(
      borderRadius: const BorderRadius.vertical(bottom: Radius.circular(24)),
      child: Stack(
        children: [
          Positioned.fill(
            child: Image.asset('assets/images/hero-lipe.jpg', fit: BoxFit.cover, alignment: Alignment.center),
          ),
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  stops: const [0.0, 0.35, 0.72, 1.0],
                  colors: [
                    SeaColors.navy.withValues(alpha: 0.72),
                    SeaColors.navy.withValues(alpha: 0.30),
                    SeaColors.navy.withValues(alpha: 0.78),
                    SeaColors.navy.withValues(alpha: 0.94),
                  ],
                ),
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.fromLTRB(18, topPad + 8, 18, 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Translucent brand bar floating over the island photo
                Row(
                  children: [
                    const Text(
                      'SEATOO',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 19,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 3,
                      ),
                    ),
                    const SizedBox(width: 4),
                    Container(
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(color: SeaColors.coral, shape: BoxShape.circle),
                    ),
                    const Spacer(),
                    InkWell(
                      onTap: onToggleLang,
                      borderRadius: BorderRadius.circular(SeaRadius.pill),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.18),
                          borderRadius: BorderRadius.circular(SeaRadius.pill),
                          border: Border.all(color: Colors.white24),
                        ),
                        child: Text(
                          app.thai ? 'EN' : 'ไทย',
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Material(
                      color: Colors.white.withValues(alpha: 0.18),
                      shape: const CircleBorder(),
                      child: IconButton(
                        visualDensity: VisualDensity.compact,
                        tooltip: app.user == null ? seaLabel('action.sign_in', thai: app.thai) : t('Account', 'บัญชี'),
                        icon: Icon(
                          app.user == null ? Icons.login : Icons.account_circle,
                          color: Colors.white,
                          size: 20,
                        ),
                        onPressed: onAccount,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                RouteStrip(thai: app.thai, light: true),
                const SizedBox(height: 10),
                Text(
                  t('Hat Yai to Koh Lipe,\ndoor to beach.', 'หาดใหญ่ถึงเกาะหลีเป๊ะ\nครบจบในใบเดียว'),
                  style: const TextStyle(color: Colors.white, fontSize: 25, fontWeight: FontWeight.w800, height: 1.15),
                ),
                const SizedBox(height: 6),
                Text(
                  t(
                    'VIP airport van, speedboat & cashless longtail — with Missed-Boat Guarantee.',
                    'รถตู้ VIP สนามบิน สปีดโบ๊ท และเรือหางยาวไร้เงินสด พร้อมประกันตกรอบเรือ',
                  ),
                  style: const TextStyle(color: Colors.white70, fontSize: 13.5, height: 1.35),
                ),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    key: const Key('book-cta'),
                    style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                    onPressed: onBook,
                    icon: const Icon(Icons.directions_boat),
                    label: Text(t('Book Package · ฿3,400 Round Trip', 'จองแพ็กเกจ · ฿3,400 ไป–กลับ')),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _FlagshipPackageCard extends StatelessWidget {
  const _FlagshipPackageCard({required this.onBook});
  final VoidCallback onBook;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final perks = [
      (Icons.airport_shuttle_outlined, t('HDY Gate 4 VIP Van', 'รถตู้ VIP รับที่ Gate 4')),
      (Icons.directions_boat_outlined, t('Pak Bara Speedboat', 'สปีดโบ๊ท + Pier Host')),
      (Icons.sailing_outlined, t('Cashless Longtail', 'เรือหางยาวส่งถึงหาด')),
      (Icons.verified_user_outlined, t('Missed-Boat Guarantee', 'รับประกันตกรอบเรือ')),
    ];
    return Card(
      key: const Key('pkg-flagship'),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onBook,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                SizedBox(
                  height: 144,
                  width: double.infinity,
                  child: Image.asset('assets/images/dest-koh-lipe.jpg', fit: BoxFit.cover),
                ),
                Positioned(
                  top: 10,
                  left: 10,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(color: SeaColors.ok, borderRadius: BorderRadius.circular(SeaRadius.pill)),
                    child: Text(
                      t('INSTANT BOOK', 'จองและยืนยันทันที'),
                      style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
                Positioned(
                  bottom: 10,
                  right: 10,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: SeaColors.navy.withValues(alpha: 0.9),
                      borderRadius: BorderRadius.circular(SeaRadius.pill),
                    ),
                    child: Text(
                      app.thai ? '฿3,400 / ท่าน · ไป–กลับ' : '฿3,400 (~US\$95) · round trip',
                      style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    t('Seamless HDY Airport ↔ Koh Lipe Pass', 'แพ็กเกจเดินทางครบวงจร หาดใหญ่ ↔ เกาะหลีเป๊ะ'),
                    style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [for (final (icon, label) in perks) Pill(label, color: SeaColors.sea, icon: icon)],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          t(
                            'Hold seats 30 min · No cash needed at pier',
                            'กันที่นั่ง 30 นาที · ไม่ต้องพกเงินสดจ่ายเพิ่มที่ท่า',
                          ),
                          style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: SeaColors.coral,
                          minimumSize: const Size(96, 40),
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                        ),
                        onPressed: onBook,
                        child: Text(t('Book now', 'จองเลย')),
                      ),
                    ],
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

class _ResortBundleCard extends StatelessWidget {
  const _ResortBundleCard({required this.bundle, required this.onTap});
  final ResortBundle bundle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    return SizedBox(
      width: 244,
      child: Card(
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  SizedBox(
                    height: 132,
                    width: double.infinity,
                    child: Image.asset(bundle.asset, fit: BoxFit.cover),
                  ),
                  Positioned(
                    top: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: SeaColors.navy.withValues(alpha: 0.82),
                        borderRadius: BorderRadius.circular(SeaRadius.pill),
                      ),
                      child: Text(
                        app.thai ? bundle.beachTh : bundle.beachEn,
                        style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                  Positioned(
                    top: 8,
                    right: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.92),
                        borderRadius: BorderRadius.circular(SeaRadius.pill),
                      ),
                      child: Text(
                        '★ ${bundle.rating}',
                        style: const TextStyle(color: SeaColors.navy, fontSize: 11, fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ],
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        bundle.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        app.thai ? bundle.summaryTh : bundle.summaryEn,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                      ),
                      const Spacer(),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              '${t('Transfer', 'รถ–เรือ')} ฿3,400 · ${t('Stay', 'พัก')} ${baht(bundle.pricePerNight)}+',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.sea),
                            ),
                          ),
                          const Icon(Icons.chevron_right, size: 18, color: SeaColors.navy),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ExperienceCard extends StatelessWidget {
  const _ExperienceCard({required this.exp, required this.onTap});
  final ExperiencePackage exp;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    return SizedBox(
      width: 216,
      child: Card(
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  SizedBox(
                    height: 112,
                    width: double.infinity,
                    child: Image.asset(exp.asset, fit: BoxFit.cover),
                  ),
                  Positioned(
                    bottom: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.65),
                        borderRadius: BorderRadius.circular(SeaRadius.pill),
                      ),
                      child: Text(
                        app.thai ? exp.durationTh : exp.durationEn,
                        style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                ],
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(11),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        app.thai ? exp.titleTh : exp.titleEn,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        app.thai ? exp.subtitleTh : exp.subtitleEn,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                      ),
                      const Spacer(),
                      Text(
                        '${t('From', 'เริ่มต้น')} ${baht(exp.priceFrom)} ${app.thai ? exp.unitTh : exp.unitEn}',
                        style: SeaType.style(SeaType.caption, weight: FontWeight.w800, color: SeaColors.coral),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HowItWorksCard extends StatelessWidget {
  const _HowItWorksCard();

  @override
  Widget build(BuildContext context) {
    final t = AppScope.of(context).t;
    final steps = [
      (
        '1',
        Icons.flight_land,
        t('Land at Hat Yai (HDY) Gate 4', 'ลงเครื่องหาดใหญ่ (HDY) ออก Gate 4'),
        t(
          'Driver & van plate sent on WhatsApp · ~2 h VIP van ride',
          'ส่งชื่อคนขับและทะเบียนรถทาง WhatsApp · รถตู้ VIP ~2 ชม.',
        ),
      ),
      (
        '2',
        Icons.anchor,
        t('Fast-Track at Pak Bara Counter B', 'Fast-Track ท่าเรือปากบารา Counter B'),
        t(
          'Our Pier Host checks you in & boards your speedboat (~1.5 h)',
          'Pier Host ต้อนรับ พาเช็กอินขึ้นสปีดโบ๊ทไม่ต้องต่อคิว (~1.5 ชม.)',
        ),
      ),
      (
        '3',
        Icons.beach_access,
        t('Step onto Koh Lipe Beach', 'ส่งตรงถึงหน้าหาดเกาะหลีเป๊ะ'),
        t(
          'Cashless longtail included · Resort alerted 15 min before arrival',
          'รวมเรือหางยาวไร้เงินสด · แจ้งรีสอร์ตรับล่วงหน้า 15 นาที',
        ),
      ),
    ];
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          children: [
            for (final (idx, icon, title, sub) in steps)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    CircleAvatar(
                      radius: 17,
                      backgroundColor: SeaColors.seaLight,
                      child: Icon(icon, size: 18, color: SeaColors.navy),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '$idx. $title',
                            style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
                          ),
                          const SizedBox(height: 2),
                          Text(sub, style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
                        ],
                      ),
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

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title, this.subtitle, this.actionLabel, this.onAction});
  final String title;
  final String? subtitle;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 18, 16, 8),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
              ),
              if (subtitle != null)
                Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Text(subtitle!, style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
                ),
            ],
          ),
        ),
        if (actionLabel != null && onAction != null)
          TextButton(
            onPressed: onAction,
            style: TextButton.styleFrom(visualDensity: VisualDensity.compact),
            child: Text(actionLabel!),
          ),
      ],
    ),
  );
}

class _TripCard extends StatelessWidget {
  const _TripCard({required this.booking, required this.onTap, this.dim = false});
  final GuestBooking booking;
  final VoidCallback onTap;
  final bool dim;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final b = booking;
    final (label, color) = statusOf(b, app);
    return Opacity(
      opacity: dim ? 0.6 : 1,
      child: Card(
        key: Key('trip-${b.code}'),
        child: ListTile(
          onTap: onTap,
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          leading: const CircleAvatar(
            backgroundColor: SeaColors.sand,
            child: Icon(Icons.directions_boat, color: SeaColors.navy),
          ),
          title: Text(
            '${prettyDate(b.date, thai: app.thai)} · ${b.flightCode}',
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
          subtitle: Text(
            '${b.code} · ${b.pax} ${app.t(b.pax == 1 ? 'traveller' : 'travellers', 'ท่าน')} · ${app.t('boat', 'เรือ')} ${b.boat}',
          ),
          trailing: Pill(label, color: color),
        ),
      ),
    );
  }
}

/// Status word + colour from the shared tokens (same as the website). An unpaid hold that timed out reads "Expired".
(String, Color) statusOf(GuestBooking b, AppState app) {
  final key = b.status == 'cancelled' && b.cancelReason == 'payment_timeout' ? 'expired' : b.status;
  final label = seaLabel('booking.$key', thai: app.thai);
  return (label == 'booking.$key' ? b.status : label, seaTone('booking', b.status));
}

class _ReviewCard extends StatelessWidget {
  const _ReviewCard({required this.review});
  final GuestReview review;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    return SizedBox(
      width: 276,
      child: Card(
        margin: EdgeInsets.zero,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Text('★★★★★', style: TextStyle(color: Color(0xFFE09F3E), fontSize: 12, letterSpacing: 1)),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      review.stay,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: SeaColors.sea),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Expanded(
                child: Text(
                  '“${app.thai ? review.quoteTh : review.quoteEn}”',
                  maxLines: 4,
                  overflow: TextOverflow.ellipsis,
                  style: SeaType.style(SeaType.small, color: SeaColors.ink),
                ),
              ),
              const SizedBox(height: 6),
              Text(
                '${review.name} · ${review.origin}',
                style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.muted),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _TrustGuaranteeCard extends StatelessWidget {
  const _TrustGuaranteeCard();

  @override
  Widget build(BuildContext context) {
    final t = AppScope.of(context).t;
    final items = [
      (Icons.verified_user_outlined, t('TAT Licensed Tour Operator', 'จดทะเบียนใบอนุญาต ททท. ถูกต้อง')),
      (Icons.event_available_outlined, t('Free date change ≥48 h prior', 'เลื่อนวันเดินทางฟรี ล่วงหน้า ≥48 ชม.')),
      (Icons.hotel_outlined, t('Missed-boat hotel & rebooking covered', 'คุ้มครองเลื่อนเรือ + ที่พักหากไฟลท์ดีเลย์')),
      (Icons.lock_outline, t('Stripe encrypted payment · THB', 'ชำระเงินปลอดภัยผ่าน Stripe (บาท)')),
    ];
    return Card(
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      color: SeaColors.sand,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t('Book with total peace of mind', 'จองได้อย่างสบายใจ 100%'),
              style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
            ),
            const SizedBox(height: 8),
            for (final (icon, text) in items)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 3),
                child: Row(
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
