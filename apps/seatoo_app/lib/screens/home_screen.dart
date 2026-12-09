import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_state.dart';
import '../packages_catalog.dart';
import '../ui.dart';
import 'book_screen.dart';
import 'cart_screen.dart';
import 'item_detail_screen.dart';
import 'login_sheet.dart';
import 'order_wallet_screen.dart';
import 'trip_info.dart';
import 'trip_screen.dart';

/// Main guest shell:
/// - Explore: Island-first selector → Live island packages, resorts (with beach filter) & experiences,
///   or Coming Soon island route preview, live sea forecast & real Waitlist signup.
/// - My Trips: Upcoming & past boarding passes + sign-in.
/// - Sea Guide: Multi-island live wave forecast & island guide synced with the selected island.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _code = TextEditingController();
  Map<String, GuestBooking> _trips = {};
  int _tab = 0;
  String _selectedIslandId = 'lipe';
  String _categoryFilter = 'all'; // 'all' | 'transfer' | 'activity' | 'stay'
  String _beachFilter = 'all';
  List<CatalogItem> _catalog = const [];
  bool _catalogLoaded = false;
  bool _loading = false;
  bool _finding = false;
  String? _error;

  IslandDestination get _selectedIsland =>
      seatooIslandsRoadmap.firstWhere((d) => d.routeId == _selectedIslandId, orElse: () => seatooIslandsRoadmap.first);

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
    if (!_catalogLoaded) {
      _catalogLoaded = true;
      _loadCatalog();
    }
  }

  Future<void> _loadCatalog() async {
    final routeId = _selectedIslandId;
    try {
      final items = await AppScope.of(context).api.catalog(route: routeId);
      if (mounted && routeId == _selectedIslandId) {
        setState(() => _catalog = items);
      }
    } catch (_) {
      /* keep bundled fallback when offline or in minimal test stubs */
    }
  }

  Future<void> _openCatalogItem(CatalogItem item) async {
    hapticTap();
    ScaffoldMessenger.of(context).clearSnackBars();
    final code = await Navigator.of(context)
        .push<String>(MaterialPageRoute(builder: (_) => ItemDetailScreen(item: item)));
    if (code != null) await _open(code);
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
                      (u.name.isNotEmpty ? u.name.characters.first : 'S').toUpperCase(),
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
                    t('Hi SEATOO, I need help with my island trip.', 'สวัสดี SEATOO ต้องการสอบถามทริปเที่ยวเกาะครับ'),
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

  void _showWaitlistSheet(IslandDestination island) {
    if (!island.takesWaitlist) return; // info-only islands take no waitlist (API answers 409 waitlist_closed)
    hapticTap();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: SeaColors.surface,
      builder: (_) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
            child: _WaitlistForm(island: island, closeOnSuccess: true),
          ),
        ),
      ),
    );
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
        floatingActionButton: app.cart.isEmpty
            ? null
            : FloatingActionButton.extended(
                key: const Key('floating-cart-pill'),
                backgroundColor: SeaColors.navy,
                foregroundColor: Colors.white,
                onPressed: () {
                  hapticTap();
                  Navigator.of(context).push(MaterialPageRoute(builder: (_) => const CartScreen()));
                },
                icon: Badge(
                  backgroundColor: SeaColors.coral,
                  label: Text('${app.cart.length}'),
                  child: const Icon(Icons.shopping_bag_outlined),
                ),
                label: Text(
                  '${t('Trip Cart', 'ตะกร้าทริป')} · ${app.money(app.cartTotal)}${app.cartBundleDiscount > 0 ? ' (-${(app.cartBundleRate * 100).round()}%)' : ''}',
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ),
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
            indicatorColor: const Color(0xFFF3ECE2),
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
    final island = _selectedIsland;
    bool matchesZone(CatalogItem c) =>
        _beachFilter == 'all' ||
        c.zoneId == _beachFilter ||
        c.zoneIds.contains(_beachFilter) ||
        c.beachKey == _beachFilter;
    final liveTransfers = _catalog.where((c) => c.routeId == island.routeId && c.kind == 'transfer').toList();
    final extraTransfers = liveTransfers.where((c) => c.slug != 'hdy-lipe-roundtrip').toList();
    final liveActivities = _catalog
        .where((c) => c.routeId == island.routeId && c.kind == 'activity' && matchesZone(c))
        .toList();
    final liveStays = _catalog.where((c) => c.routeId == island.routeId && c.kind == 'stay' && matchesZone(c)).toList();
    final islandResorts = seatooResortBundles
        .where((r) => r.routeId == island.routeId && (_beachFilter == 'all' || r.beachKey == _beachFilter))
        .toList();
    final islandExperiences = seatooExperiences.where((e) => e.routeId == island.routeId).toList();

    return RefreshIndicator(
      onRefresh: () async {
        await _load();
        await _loadCatalog();
      },
      child: ListView(
        padding: const EdgeInsets.only(bottom: 36),
        children: [
          _PhotoHero(
            island: island,
            onPrimaryAction: island.live
                ? _openBook
                : island.takesWaitlist
                ? () => _showWaitlistSheet(island)
                : null,
            onToggleLang: () => app.setThai(!app.thai),
            onAccount: _openAccount,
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
          // STEP 1: Choose Your Island (photo-backed selector — compact rhythm so packages appear above the fold!)
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
            child: Row(
              children: [
                Text(
                  t('Choose your island', 'เลือกเกาะที่อยากไป'),
                  style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                ),
                const Spacer(),
                Text(
                  t('8 Thai islands', '8 เกาะไทย'),
                  style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: SeaColors.muted),
                ),
              ],
            ),
          ),
          _islandCardPicker(app),
          // STEP 2: Island Zone / Beach selector (e.g. Pattaya / Sunrise / Sunset on Koh Lipe; White Sand / Kai Bae on Koh Chang)
          if (island.zones.isNotEmpty && !island.isInfoOnly) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
              child: Text(
                t('Zones on ${island.nameEn}', 'โซน / หาดบน${island.nameTh}'),
                style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.muted),
              ),
            ),
            SizedBox(
              height: 36,
              child: ListView(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                scrollDirection: Axis.horizontal,
                children: [
                  ChoiceChip(
                    key: const Key('zone-all'),
                    showCheckmark: false,
                    label: Text(t('All zones', 'ทุกโซน')),
                    selected: _beachFilter == 'all',
                    onSelected: (_) {
                      hapticTap();
                      setState(() => _beachFilter = 'all');
                    },
                  ),
                  const SizedBox(width: 8),
                  for (final z in island.zones) ...[
                    ChoiceChip(
                      key: Key('zone-${z.id}'),
                      showCheckmark: false,
                      label: Text(app.thai ? z.nameTh : z.nameEn),
                      selected: _beachFilter == z.id,
                      onSelected: (_) {
                        hapticTap();
                        setState(() => _beachFilter = _beachFilter == z.id ? 'all' : z.id);
                      },
                    ),
                    const SizedBox(width: 8),
                  ],
                ],
              ),
            ),
          ],
          if (island.live) ...[
            // Category Tabs (Klook-grade 3 pillars: Transfers · Diving & Boats · Stays)
            SizedBox(
              height: 44,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                scrollDirection: Axis.horizontal,
                children: [
                  for (final (key, icon, label) in [
                    ('all', Icons.explore_outlined, t('All', 'ทั้งหมด')),
                    ('transfer', Icons.directions_boat_outlined, t('Transfers', 'ตั๋วรถ–เรือ')),
                    ('activity', Icons.scuba_diving, t('Diving & Boats', 'ดำน้ำ & เรือ')),
                    ('stay', Icons.hotel_outlined, t('Stays', 'ที่พักติดหาด')),
                  ]) ...[
                    ChoiceChip(
                      key: Key('cat-$key'),
                      showCheckmark: false,
                      avatar: Icon(icon, size: 15, color: _categoryFilter == key ? Colors.white : SeaColors.muted),
                      label: Text(label),
                      selected: _categoryFilter == key,
                      onSelected: (_) {
                        hapticTap();
                        setState(() => _categoryFilter = key);
                      },
                    ),
                    const SizedBox(width: 8),
                  ],
                ],
              ),
            ),
            // Smart Zone Ordering: when a specific zone/beach is picked, lift Stays & Sea Trips on that beach to the top!
            ...() {
              final zoneObj = _beachFilter == 'all'
                  ? null
                  : island.zones.where((z) => z.id == _beachFilter).firstOrNull;
              final zoneLabel = zoneObj == null ? null : (app.thai ? zoneObj.nameTh : zoneObj.nameEn);
              final transfersBlock = <Widget>[
                if (_categoryFilter == 'all' || _categoryFilter == 'transfer') ...[
                  _SectionHeader(
                    title: zoneLabel != null
                        ? t('Transfers serving $zoneLabel', 'รถ–เรือที่เชื่อมต่อถึง$zoneLabel')
                        : t('Transfers & boat tickets', 'ตั๋วรถ–เรือ & รับส่งสนามบิน'),
                    subtitle: t(
                      'Door-to-beach round trip, airport vans, speedboats & island ferries',
                      'รถ–เรือครบวงจร รถตู้สนามบิน สปีดโบ๊ท และเรือข้ามเกาะ',
                    ),
                  ),
                  _FlagshipPackageCard(island: island, onBook: _openBook),
                  if (extraTransfers.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    SizedBox(
                      height: 164,
                      child: ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        scrollDirection: Axis.horizontal,
                        itemCount: extraTransfers.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 10),
                        itemBuilder: (_, i) => _CatalogTransferCard(
                          item: extraTransfers[i],
                          onTap: () => _openCatalogItem(extraTransfers[i]),
                        ),
                      ),
                    ),
                  ],
                ],
              ];
              final activitiesBlock = <Widget>[
                if ((_categoryFilter == 'all' || _categoryFilter == 'activity') &&
                    (liveActivities.isNotEmpty || islandExperiences.isNotEmpty)) ...[
                  _SectionHeader(
                    title: zoneLabel != null
                        ? t('Sea trips around $zoneLabel', 'ทริปดำน้ำ & ล่องเรือโซน$zoneLabel')
                        : t('Diving, boats & sea experiences', 'แพ็กเกจดำน้ำ ล่องเรือ & กิจกรรมทางน้ำ'),
                    subtitle: t(
                      'Vetted local captains & dive centers — with Weather Promise',
                      'กัปตันและร้านดำน้ำคัดสรร พร้อมรับประกันสภาพอากาศ',
                    ),
                  ),
                  if (liveActivities.isNotEmpty)
                    SizedBox(
                      height: 266,
                      child: ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        scrollDirection: Axis.horizontal,
                        itemCount: liveActivities.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 12),
                        itemBuilder: (_, i) => _CatalogActivityCard(
                          item: liveActivities[i],
                          onTap: () => _openCatalogItem(liveActivities[i]),
                        ),
                      ),
                    )
                  else if (islandExperiences.isNotEmpty)
                    SizedBox(
                      height: 256,
                      child: ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        scrollDirection: Axis.horizontal,
                        itemCount: islandExperiences.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 12),
                        itemBuilder: (_, i) => _ExperienceCard(
                          exp: islandExperiences[i],
                          onTap: () => _showExperienceSheet(islandExperiences[i]),
                        ),
                      ),
                    ),
                ],
              ];
              final staysBlock = <Widget>[
                if ((_categoryFilter == 'all' || _categoryFilter == 'stay') &&
                    (liveStays.isNotEmpty || islandResorts.isNotEmpty)) ...[
                  _SectionHeader(
                    title: zoneLabel != null
                        ? t('Stays on $zoneLabel', 'ที่พักติดหาด · $zoneLabel')
                        : t('Curated coastal stays on ${island.nameEn}', 'ที่พักสายทะเลบน${island.nameTh}'),
                    subtitle: t(
                      'Pick your beach & resort — longtail drops you right on the sand',
                      'เลือกหาดและรีสอร์ตที่ใช่ เรือหางยาวเทียบส่งถึงหน้าหาด',
                    ),
                  ),
                  if (liveStays.isNotEmpty)
                    SizedBox(
                      height: 286,
                      child: ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        scrollDirection: Axis.horizontal,
                        itemCount: liveStays.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 12),
                        itemBuilder: (_, i) =>
                            _CatalogStayCard(item: liveStays[i], onTap: () => _openCatalogItem(liveStays[i])),
                      ),
                    )
                  else
                    SizedBox(
                      height: 286,
                      child: ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        scrollDirection: Axis.horizontal,
                        itemCount: islandResorts.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 12),
                        itemBuilder: (_, i) => _ResortBundleCard(
                          bundle: islandResorts[i],
                          onTap: () => _showResortBundleSheet(islandResorts[i]),
                        ),
                      ),
                    ),
                ],
              ];
              return zoneObj != null
                  ? [...staysBlock, ...activitiesBlock, ...transfersBlock]
                  : [...transfersBlock, ...activitiesBlock, ...staysBlock];
            }(),
            // How SEATOO Works
            _SectionHeader(title: t('How it works', 'เดินทางกับ SEATOO ง่ายใน 3 ขั้นตอน')),
            const _HowItWorksCard(),
            // Verified Traveller Reviews & Trust Strip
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
          ] else if (island.isInfoOnly) ...[
            // INFO-ONLY ISLAND VIEW (Koh Chang): travel info only — no booking, no waitlist.
            _SectionHeader(
              title: t('Getting to ${island.nameEn}', 'การเดินทางไป${island.nameTh}'),
              subtitle: app.thai ? island.provinceTh : island.provinceEn,
            ),
            _InfoIslandCard(island: island),
            SeaCard(key: ValueKey('explore-sea-${island.routeId}'), route: island.routeId),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
              child: OutlinedButton.icon(
                key: const Key('info-explore-lipe'),
                onPressed: () {
                  hapticTap();
                  setState(() {
                    _selectedIslandId = 'lipe';
                    _beachFilter = 'all';
                  });
                },
                icon: const Icon(Icons.directions_boat_outlined, size: 18),
                label: Text(t('Looking to book? Explore Koh Lipe', 'อยากจองทริป? ดูเกาะหลีเป๊ะ')),
              ),
            ),
          ] else ...[
            // COMING SOON ISLAND VIEW: Route preview + Live Sea Forecast + Real Waitlist signup!
            _SectionHeader(
              title: t('2 · Planned route to ${island.nameEn}', '2 · เส้นทางสู่${island.nameTh} (กำลังเปิดให้บริการ)'),
              subtitle: app.thai ? island.provinceTh : island.provinceEn,
            ),
            Card(
              key: Key('soon-route-${island.routeId}'),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        Pill(
                          app.thai ? island.bestSeasonTh : island.bestSeasonEn,
                          color: SeaColors.sea,
                          icon: Icons.wb_sunny_outlined,
                        ),
                        Pill(
                          seaLabel('route.soon', thai: app.thai),
                          color: seaTone('route', 'soon'),
                          icon: Icons.schedule,
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      app.thai ? island.summaryTh : island.summaryEn,
                      style: SeaType.style(SeaType.body, color: SeaColors.ink),
                    ),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: SeaColors.background,
                        borderRadius: BorderRadius.circular(SeaRadius.md),
                        border: Border.all(color: SeaColors.hairline),
                      ),
                      child: Column(
                        children: [
                          _RouteRow(
                            icon: Icons.flight_land,
                            label: t('Usual airport', 'สนามบินหลัก'),
                            value: app.thai ? island.airportTh : island.airportEn,
                          ),
                          const SizedBox(height: 6),
                          _RouteRow(
                            icon: Icons.anchor,
                            label: t('Mainland pier', 'ท่าเรือหลัก'),
                            value: app.thai ? island.pierTh : island.pierEn,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      t(
                        'Resorts, boat schedules and pricing go live once our local Pier Host and speedboat contracts are verified on site.',
                        'รายชื่อรีสอร์ต ตารางเรือ และราคาจะเปิดแสดงเมื่อทีม Pier Host และสัญญารถ–เรือหน้างานพร้อม 100%',
                      ),
                      style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                    ),
                  ],
                ),
              ),
            ),
            // Live Sea Forecast for this Coming Soon island!
            SeaCard(key: ValueKey('explore-sea-${island.routeId}'), route: island.routeId),
            // Real Waitlist Form (POST /api/v1/waitlist)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: _WaitlistForm(key: ValueKey('waitlist-${island.routeId}'), island: island),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
              child: OutlinedButton.icon(
                onPressed: () {
                  hapticTap();
                  setState(() {
                    _selectedIslandId = 'lipe';
                    _beachFilter = 'all';
                  });
                },
                icon: const Icon(Icons.directions_boat_outlined, size: 18),
                label: Text(
                  t(
                    'Travelling soon? Explore Koh Lipe (Live now)',
                    'อยากไปเที่ยวตอนนี้เลย? ดูเกาะหลีเป๊ะ (เปิดจองแล้ว)',
                  ),
                ),
              ),
            ),
          ],
          // Live Sea & Island Guide teaser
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
                              t(
                                'Live ${island.nameEn} sea forecast & guide',
                                'เช็กคลื่นลมวันนี้ & คู่มือ${island.nameTh}',
                              ),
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

  /// Photo-backed visual Island Picker cards (Choose island first!).
  Widget _islandCardPicker(AppState app) {
    return SizedBox(
      height: 108,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        itemCount: seatooIslandsRoadmap.length,
        separatorBuilder: (_, _) => const SizedBox(width: 10),
        itemBuilder: (_, i) {
          final d = seatooIslandsRoadmap[i];
          final active = d.routeId == _selectedIslandId;
          return SizedBox(
            width: 136,
            child: InkWell(
              key: Key('island-${d.routeId}'),
              borderRadius: BorderRadius.circular(SeaRadius.lg),
              onTap: () {
                hapticTap();
                setState(() {
                  _selectedIslandId = d.routeId;
                  _beachFilter = 'all';
                });
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(SeaRadius.lg),
                  border: Border.all(color: active ? SeaColors.coral : SeaColors.hairline, width: active ? 2.5 : 1),
                ),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    _IslandVisual(asset: d.cardAsset),
                    DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            Colors.black.withValues(alpha: 0.15),
                            SeaColors.navy.withValues(alpha: active ? 0.88 : 0.78),
                          ],
                        ),
                      ),
                    ),
                    Positioned(
                      top: 8,
                      left: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: seaTone('route', d.status),
                          borderRadius: BorderRadius.circular(SeaRadius.pill),
                        ),
                        child: Text(
                          seaLabel('route.${d.status}', thai: app.thai),
                          key: Key('island-badge-${d.routeId}'),
                          style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800),
                        ),
                      ),
                    ),
                    if (active)
                      const Positioned(
                        top: 8,
                        right: 8,
                        child: CircleAvatar(
                          radius: 10,
                          backgroundColor: SeaColors.coral,
                          child: Icon(Icons.check, size: 13, color: Colors.white),
                        ),
                      ),
                    Positioned(
                      left: 10,
                      right: 10,
                      bottom: 10,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            app.thai ? d.nameTh : d.nameEn,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w800),
                          ),
                          Text(
                            app.thai ? d.bestSeasonTh : d.bestSeasonEn,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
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
            // Ticket lookup card belongs inside My Trips so Explore stays clean & conversion-focused.
            Card(
              margin: const EdgeInsets.fromLTRB(16, 0, 16, 10),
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
                                'Sign in with the phone number you booked with, or pick an island to book.',
                                'เข้าสู่ระบบด้วยเบอร์ที่ใช้จอง เพื่อดึงตั๋วอัตโนมัติ หรือเลือกเกาะเพื่อจองใหม่ได้เลย',
                              )
                            : t(
                                'Ready for turquoise water? Pick an island and book your seamless transfer.',
                                'พร้อมไปทะเลใสแล้วหรือยัง? เลือกเกาะและจองแพ็กเกจรถ–เรือได้เลย',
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
            if (app.savedOrderCodes.isNotEmpty) ...[
              _SectionHeader(title: t('SEATOO Trip Wallets (QR)', 'กระเป๋าตั๋วทริป SEATOO (QR)')),
              for (final orderCode in app.savedOrderCodes)
                Card(
                  margin: const EdgeInsets.fromLTRB(16, 4, 16, 8),
                  child: ListTile(
                    leading: const CircleAvatar(
                      backgroundColor: SeaColors.navy,
                      child: Icon(Icons.qr_code_2, color: Colors.white, size: 20),
                    ),
                    title: Text(
                      orderCode,
                      style: const TextStyle(
                        fontFamily: 'monospace',
                        fontWeight: FontWeight.w800,
                        color: SeaColors.navy,
                      ),
                    ),
                    subtitle: Text(
                      t('Color-Coded Offline QR Wallet & Briefing', 'กระเป๋าตั๋ว QR แยกสี (ใช้งานออฟไลน์ได้)'),
                      style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                    ),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () {
                      hapticTap();
                      Navigator.of(context).push(MaterialPageRoute(builder: (_) => OrderWalletScreen(code: orderCode)));
                    },
                  ),
                ),
            ],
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

  Widget _islandSelectorPills(AppState app) {
    return SizedBox(
      height: 44,
      child: ListView.separated(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
        scrollDirection: Axis.horizontal,
        itemCount: seatooIslandsRoadmap.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final d = seatooIslandsRoadmap[i];
          final active = d.routeId == _selectedIslandId;
          return InkWell(
            borderRadius: BorderRadius.circular(SeaRadius.pill),
            onTap: () {
              hapticTap();
              setState(() {
                _selectedIslandId = d.routeId;
                _beachFilter = 'all';
              });
            },
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: active ? SeaColors.navy : SeaColors.surface,
                borderRadius: BorderRadius.circular(SeaRadius.pill),
                border: Border.all(color: active ? SeaColors.navy : SeaColors.hairline),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 7,
                    height: 7,
                    decoration: BoxDecoration(color: seaTone('route', d.status), shape: BoxShape.circle),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    app.thai ? d.nameTh : d.nameEn,
                    style: SeaType.style(
                      SeaType.caption,
                      weight: FontWeight.w700,
                      color: active ? Colors.white : SeaColors.ink,
                    ),
                  ),
                  if (!d.live) ...[
                    const SizedBox(width: 5),
                    Text(
                      seaLabel('route.${d.status}', thai: app.thai),
                      style: SeaType.style(SeaType.caption, color: active ? Colors.white70 : SeaColors.muted),
                    ),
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
    final island = _selectedIsland;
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
                child: _IslandVisual(asset: island.cardAsset),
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
                    Pill(
                      '${(app.thai ? island.provinceTh : island.provinceEn).toUpperCase()} · ${app.thai ? island.bestSeasonTh : island.bestSeasonEn}',
                      color: Colors.white,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      t('${island.nameEn} sea forecast & guide', 'สภาพทะเล & คู่มือ${island.nameTh}'),
                      style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w800),
                    ),
                    Text(
                      t(
                        'Live wave heights, season status & curated spots by island.',
                        'ความสูงคลื่นแบบสด ฤดูกาลท่องเที่ยว และพิกัดคัดสรรแยกตามเกาะ',
                      ),
                      style: const TextStyle(color: Colors.white70, fontSize: 13),
                    ),
                  ],
                ),
              ),
            ],
          ),
          _islandSelectorPills(app),
          const SizedBox(height: 6),
          SeaCard(key: ValueKey('guide-sea-${island.routeId}'), route: island.routeId),
          IslandGuide(key: ValueKey('guide-list-${island.routeId}'), route: island.routeId),
          if (!island.isInfoOnly)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: FilledButton.icon(
                style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                onPressed: island.live ? _openBook : () => _showWaitlistSheet(island),
                icon: Icon(island.live ? Icons.directions_boat : Icons.notifications_active_outlined),
                label: Text(
                  island.live
                      ? t('Book HDY → Koh Lipe · ฿3,400', 'จองรถ–เรือ หาดใหญ่ → หลีเป๊ะ · ฿3,400')
                      : t('Notify me when ${island.nameEn} opens', 'แจ้งเตือนฉันเมื่อเปิดจอง${island.nameTh}'),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _PhotoHero extends StatelessWidget {
  const _PhotoHero({
    required this.island,
    required this.onPrimaryAction,
    required this.onToggleLang,
    required this.onAccount,
  });
  final IslandDestination island;

  /// Null for info-only islands: nothing to book and no waitlist, so no CTA.
  final VoidCallback? onPrimaryAction;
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
          Positioned.fill(child: _IslandVisual(asset: island.heroAsset)),
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  stops: const [0.0, 0.35, 0.72, 1.0],
                  colors: [
                    SeaColors.navy.withValues(alpha: 0.80),
                    SeaColors.navy.withValues(alpha: 0.42),
                    SeaColors.navy.withValues(alpha: 0.82),
                    SeaColors.navy.withValues(alpha: 0.95),
                  ],
                ),
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.fromLTRB(18, topPad + 6, 18, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Translucent brand bar floating over the island photo
                Row(
                  children: [
                    Image.asset('assets/images/seatoo-mark-dark.png', width: 32, height: 32),
                    const SizedBox(width: 9),
                    const Text(
                      'SEATOO',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 2.6,
                      ),
                    ),
                    const Spacer(),
                    InkWell(
                      key: const Key('currency-pill'),
                      onTap: () {
                        hapticTap();
                        app.cycleCurrency();
                      },
                      borderRadius: BorderRadius.circular(SeaRadius.pill),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.18),
                          borderRadius: BorderRadius.circular(SeaRadius.pill),
                          border: Border.all(color: Colors.white24),
                        ),
                        child: Text(
                          app.currency,
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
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
                const SizedBox(height: 12),
                if (island.routeId == 'lipe')
                  RouteStrip(thai: app.thai, light: true)
                else
                  Text(
                    '${app.thai ? island.airportTh : island.airportEn}  →  ${app.thai ? island.nameTh : island.nameEn}',
                    style: const TextStyle(color: Colors.white70, fontSize: 12.5, fontWeight: FontWeight.w700),
                  ),
                const SizedBox(height: 8),
                Text(
                  island.live
                      ? t('Koh Lipe, sorted.', 'เกาะหลีเป๊ะ ครบจบในแอปเดียว')
                      : island.isInfoOnly
                      ? t('${island.nameEn} travel info', 'ข้อมูลการเดินทาง${island.nameTh}')
                      : t('${island.nameEn}, coming soon.', '${island.nameTh} เปิดเร็วๆ นี้'),
                  style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800, height: 1.15),
                ),
                const SizedBox(height: 4),
                Text(
                  island.live
                      ? t(
                          'Transfers, beachfront stays & vetted diving — one seamless trip.',
                          'รถ–เรือสนามบิน ที่พักติดหาด และทริปดำน้ำคัดพิเศษ จองครบในใบเดียว',
                        )
                      : (app.thai ? island.summaryTh : island.summaryEn),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(color: Colors.white70, fontSize: 13, height: 1.3),
                ),
                if (onPrimaryAction != null) ...[
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      key: const Key('book-cta'),
                      style: FilledButton.styleFrom(backgroundColor: SeaColors.coral, minimumSize: const Size(64, 46)),
                      onPressed: onPrimaryAction,
                      icon: Icon(island.live ? Icons.directions_boat : Icons.notifications_active_outlined, size: 18),
                      label: Text(
                        island.live
                            ? t('Book Transfer · ฿3,400 Round Trip', 'จองรถ–เรือ · ฿3,400 ไป–กลับ')
                            : t('Notify me when ${island.nameEn} opens', 'แจ้งเตือนเมื่อเปิดจอง${island.nameTh}'),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Island photo, or a neutral SeaColors block when we have no honest photo (e.g. Koh Chang).
class _IslandVisual extends StatelessWidget {
  const _IslandVisual({required this.asset});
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
      child: Center(child: Icon(Icons.landscape_outlined, color: Colors.white24, size: 40)),
    );
  }
}

/// Info-only island (Koh Chang): how to get there, zones and best season. No booking, no waitlist.
class _InfoIslandCard extends StatelessWidget {
  const _InfoIslandCard({required this.island});
  final IslandDestination island;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    return Card(
      key: Key('info-route-${island.routeId}'),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                Pill(
                  seaLabel('route.info', thai: app.thai),
                  color: seaTone('route', 'info'),
                  icon: Icons.info_outline,
                ),
                Pill(
                  app.thai ? island.bestSeasonTh : island.bestSeasonEn,
                  color: SeaColors.sea,
                  icon: Icons.wb_sunny_outlined,
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              app.thai ? island.summaryTh : island.summaryEn,
              style: SeaType.style(SeaType.body, color: SeaColors.ink),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: SeaColors.background,
                borderRadius: BorderRadius.circular(SeaRadius.md),
                border: Border.all(color: SeaColors.hairline),
              ),
              child: Column(
                children: [
                  _RouteRow(
                    icon: Icons.flight_land,
                    label: t('Usual airport', 'สนามบินหลัก'),
                    value: app.thai ? island.airportTh : island.airportEn,
                  ),
                  const SizedBox(height: 6),
                  _RouteRow(
                    icon: Icons.anchor,
                    label: t('Mainland pier', 'ท่าเรือหลัก'),
                    value: app.thai ? island.pierTh : island.pierEn,
                  ),
                ],
              ),
            ),
            if (island.zones.isNotEmpty) ...[
              const SizedBox(height: 14),
              Text(
                t('Beaches & zones', 'หาดและโซนบนเกาะ'),
                style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.muted),
              ),
              const SizedBox(height: 6),
              for (final z in island.zones)
                Padding(
                  key: Key('info-zone-${z.id}'),
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Padding(
                        padding: EdgeInsets.only(top: 2),
                        child: Icon(Icons.beach_access_outlined, size: 16, color: SeaColors.sea),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text.rich(
                          TextSpan(
                            children: [
                              TextSpan(
                                text: app.thai ? z.nameTh : z.nameEn,
                                style: const TextStyle(fontWeight: FontWeight.w700),
                              ),
                              TextSpan(text: ' · ${app.thai ? z.vibeTh : z.vibeEn}'),
                            ],
                          ),
                          style: SeaType.style(SeaType.caption, color: SeaColors.ink),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
            const SizedBox(height: 6),
            Text(
              t(
                'Travel information only — SEATOO does not sell trips here. You can drive onto the island by car ferry.',
                'ข้อมูลการเดินทางเท่านั้น SEATOO ไม่ได้ขายทริปเกาะนี้ ขับรถขึ้นเรือเฟอร์รี่ข้ามไปเองได้',
              ),
              style: SeaType.style(SeaType.caption, color: SeaColors.muted),
            ),
          ],
        ),
      ),
    );
  }
}

class _WaitlistForm extends StatefulWidget {
  const _WaitlistForm({super.key, required this.island, this.closeOnSuccess = false});
  final IslandDestination island;
  final bool closeOnSuccess;

  @override
  State<_WaitlistForm> createState() => _WaitlistFormState();
}

class _WaitlistFormState extends State<_WaitlistForm> {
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
      setState(() => _error = app.t('Enter your email or phone / WhatsApp.', 'กรอกอีเมลหรือเบอร์โทร / WhatsApp'));
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    final isEmail = raw.contains('@');
    try {
      await app.api.joinWaitlist(
        route: widget.island.routeId,
        email: isEmail ? raw : null,
        phone: isEmail ? null : raw,
        lang: app.thai ? 'th' : 'en',
        source: 'seatoo_app',
      );
      if (!mounted) return;
      setState(() => _done = true);
      showSnack(
        context,
        app.t(
          'You’re on the ${widget.island.nameEn} waitlist!',
          'ลงชื่อรับแจ้งเตือน${widget.island.nameTh}เรียบร้อยแล้ว!',
        ),
      );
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
    final name = app.thai ? widget.island.nameTh : widget.island.nameEn;
    if (_done) {
      return Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: SeaColors.seaLight, borderRadius: BorderRadius.circular(SeaRadius.md)),
        child: Row(
          children: [
            const Icon(Icons.check_circle, color: SeaColors.ok),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                t(
                  'Saved! We’ll message you as soon as $name opens.',
                  'บันทึกแล้ว! เราจะแจ้งคุณทันทีที่เปิดเส้นทาง$name',
                ),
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
          t('Get notified when $name opens', 'รับแจ้งเตือนเมื่อเปิดจอง$name'),
          style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
        ),
        const SizedBox(height: 4),
        Text(
          t(
            'Leave your WhatsApp, phone or email — one message on launch day, zero spam.',
            'ฝากเบอร์โทร, WhatsApp หรืออีเมลไว้ — เราส่งแจ้งเตือนเฉพาะวันเปิดเส้นทาง ไม่มีสแปม',
          ),
          style: SeaType.style(SeaType.caption, color: SeaColors.muted),
        ),
        const SizedBox(height: 12),
        TextField(
          key: Key('waitlist-input-${widget.island.routeId}'),
          controller: _contact,
          decoration: InputDecoration(
            labelText: t('Email or Phone / WhatsApp', 'อีเมล หรือ เบอร์โทร / WhatsApp'),
            hintText: 'you@example.com / 081-234-5678',
            prefixIcon: const Icon(Icons.notifications_none),
          ),
          onSubmitted: (_) => _submit(),
        ),
        if (_error != null)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text(_error!, style: const TextStyle(color: SeaColors.danger, fontSize: 12)),
          ),
        const SizedBox(height: 12),
        FilledButton.icon(
          key: Key('waitlist-submit-${widget.island.routeId}'),
          style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
          onPressed: _busy ? null : _submit,
          icon: _busy
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              : const Icon(Icons.notifications_active_outlined, size: 18),
          label: Text(t('Join $name waitlist', 'ลงชื่อรอรับแจ้งเตือน$name')),
        ),
      ],
    );
  }
}

class _RouteRow extends StatelessWidget {
  const _RouteRow({required this.icon, required this.label, required this.value});
  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Icon(icon, size: 17, color: SeaColors.sea),
      const SizedBox(width: 8),
      Text('$label: ', style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
      Expanded(
        child: Text(
          value,
          style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.navy),
        ),
      ),
    ],
  );
}

class _FlagshipPackageCard extends StatelessWidget {
  const _FlagshipPackageCard({required this.island, required this.onBook});
  final IslandDestination island;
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
                  child: _IslandVisual(asset: island.cardAsset),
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

/// Precision Transfer Card for point-to-point vans, speedboats & island-hopping ferries (v10.1).
class _CatalogTransferCard extends StatelessWidget {
  const _CatalogTransferCard({required this.item, required this.onTap});
  final CatalogItem item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final lang = app.thai ? 'th' : 'en';
    final t = app.t;
    return SizedBox(
      width: 248,
      child: Card(
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          key: Key('catalog-${item.slug}'),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(13),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (item.routeLabel != null)
                  Pill(item.routeLabel!.of(lang), color: SeaColors.sea, icon: Icons.directions_boat_outlined),
                const SizedBox(height: 8),
                Text(
                  item.title.of(lang),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
                ),
                const SizedBox(height: 3),
                Text(
                  item.duration.of(lang),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                ),
                const Spacer(),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        '${t('From', 'เริ่ม')} ${baht(item.priceFrom)}',
                        style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.coral),
                      ),
                    ),
                    const Icon(Icons.arrow_forward_ios, size: 14, color: SeaColors.navy),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Energetic Activity Card for diving, snorkeling, sunset longtails & water sports (v10.1).
class _CatalogActivityCard extends StatelessWidget {
  const _CatalogActivityCard({required this.item, required this.onTap});
  final CatalogItem item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final lang = app.thai ? 'th' : 'en';
    final t = app.t;
    return SizedBox(
      width: 232,
      child: Card(
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          key: Key('catalog-${item.slug}'),
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  SizedBox(
                    height: 122,
                    width: double.infinity,
                    child: Image.asset(catalogAssetPath(item.image), fit: BoxFit.cover),
                  ),
                  Positioned(
                    top: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: item.confirmation == 'instant' ? SeaColors.ok : SeaColors.navy,
                        borderRadius: BorderRadius.circular(SeaRadius.pill),
                      ),
                      child: Text(
                        item.confirmation == 'instant' ? t('Instant', 'ยืนยันทันที') : t('2 h confirm', 'ยืนยัน 2 ชม.'),
                        style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800),
                      ),
                    ),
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
                        item.duration.of(lang),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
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
                        '★ ${item.rating.toStringAsFixed(1)} (${item.reviews})',
                        style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.navy),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        item.title.of(lang),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
                      ),
                      const Spacer(),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              '${t('From', 'เริ่ม')} ${baht(item.priceFrom)} ${item.unit == 'boat' ? t('/ boat', '/ ลำ') : t('/ pax', '/ ท่าน')}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: SeaType.style(SeaType.caption, weight: FontWeight.w800, color: SeaColors.coral),
                            ),
                          ),
                          const Icon(Icons.chevron_right, size: 17, color: SeaColors.navy),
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

/// Editorial Stay Card backed by the live `/api/v1/catalog` feed (v10.1).
class _CatalogStayCard extends StatelessWidget {
  const _CatalogStayCard({required this.item, required this.onTap});
  final CatalogItem item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final lang = app.thai ? 'th' : 'en';
    final t = app.t;
    return SizedBox(
      width: 244,
      child: Card(
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          key: Key('catalog-${item.slug}'),
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  SizedBox(
                    height: 132,
                    width: double.infinity,
                    child: Image.asset(catalogAssetPath(item.image), fit: BoxFit.cover),
                  ),
                  if (item.beachLabel != null)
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
                          item.beachLabel!.of(lang),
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
                        '★ ${item.rating.toStringAsFixed(1)}',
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
                        item.title.of(lang),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        item.summary.of(lang),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                      ),
                      const Spacer(),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              '${t('Stay', 'พัก')} ${baht(item.priceFrom)}+ · ${t('Transfer', 'รถ–เรือ')} ฿3,400',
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
