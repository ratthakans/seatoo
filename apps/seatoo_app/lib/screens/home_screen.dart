import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../enquire.dart';
import '../packages_catalog.dart';
import '../ui.dart';
import 'book_screen.dart';
import 'cart_screen.dart';
import 'island_view.dart';
import 'item_detail_screen.dart';
import 'login_sheet.dart';
import 'order_wallet_screen.dart';
import 'trip_info.dart';
import 'trip_screen.dart';

/// Main guest shell (W6 — same island flow as the website):
/// - Explore: pick an island (`GET /routes`, status live | soon | info) → that island, in the website order.
/// - My Trips: upcoming & past tickets, find by code, sign in.
/// - Sea Guide: sea forecast & island guide for the chosen island.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _code = TextEditingController();
  Map<String, GuestBooking> _trips = {};
  int _tab = 0;

  /// The island on screen: the first one the API lists (live first) until the guest picks another.
  String? _selectedIslandId;

  /// Islands from the API. Null while loading or when the call failed ([_routesError]).
  List<IslandRoute>? _routes;
  bool _routesError = false;
  bool _routesLoading = false;

  /// Catalog per island (loaded for live islands only).
  final Map<String, List<CatalogItem>> _catalog = {};

  /// R-10: the catalog failed to load → error + retry + WhatsApp, never bundled stand-ins.
  bool _catalogError = false;
  bool _catalogLoading = false;
  bool _started = false;
  bool _loading = false;
  bool _finding = false;
  String? _error;

  IslandRoute? get _island {
    final routes = _routes;
    if (routes == null || routes.isEmpty) return null;
    return routes.where((r) => r.id == _selectedIslandId).firstOrNull ?? routes.first;
  }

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
    if (_started) return;
    _started = true;
    _load();
    _loadRoutes();
  }

  @override
  void dispose() {
    _code
      ..removeListener(_onCodeChanged)
      ..dispose();
    super.dispose();
  }

  Future<void> _loadRoutes() async {
    final app = AppScope.of(context);
    setState(() => _routesLoading = true);
    try {
      final routes = orderedRoutes(await app.api.routes());
      if (!mounted) return;
      setState(() {
        _routes = routes;
        _routesError = false;
        if (routes.isNotEmpty && !routes.any((r) => r.id == _selectedIslandId)) _selectedIslandId = routes.first.id;
      });
      await _loadCatalog();
    } catch (_) {
      if (mounted) setState(() => _routesError = true);
    } finally {
      if (mounted) setState(() => _routesLoading = false);
    }
  }

  /// Trips for a live island (the guest view of the catalog: unsigned items have no price).
  Future<void> _loadCatalog() async {
    final island = _island;
    if (island == null || !island.isLive) return;
    final routeId = island.id;
    final app = AppScope.of(context);
    setState(() => _catalogLoading = true);
    try {
      final items = await app.api.catalog(route: routeId);
      app.noteCatalog(items);
      if (mounted) {
        setState(() {
          _catalog[routeId] = items.where((i) => i.routeId == routeId).toList();
          if (routeId == _selectedIslandId) _catalogError = false;
        });
      }
    } catch (_) {
      if (mounted && routeId == _selectedIslandId) setState(() => _catalogError = true);
    } finally {
      if (mounted) setState(() => _catalogLoading = false);
    }
  }

  void _selectIsland(String id) {
    hapticTap();
    setState(() {
      _selectedIslandId = id;
      _catalogError = false;
    });
    if (!_catalog.containsKey(id)) _loadCatalog();
  }

  Future<void> _openCatalogItem(CatalogItem item) async {
    hapticTap();
    ScaffoldMessenger.of(context).clearSnackBars();
    final code = await Navigator.of(context)
        .push<String>(MaterialPageRoute(builder: (_) => ItemDetailScreen(item: item)));
    if (code != null) await _open(code);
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
          found[code] = (await app.api.booking(code, guestKey: app.guestKeyFor(code))).booking;
        } on ApiException catch (e) {
          if (e.code == 'not_found') await app.forgetCode(code);
          if (e.isNetwork) rethrow;
        }
      }
      if (mounted) setState(() => _trips = found);
    } on ApiException catch (e) {
      // Session expired: drop the token but keep the trips saved on this phone.
      if (e.isUnauthorized) await app.expireSession();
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

  Future<void> _openBook() async {
    hapticTap();
    ScaffoldMessenger.of(context).clearSnackBars();
    final code = await Navigator.of(context).push<String>(MaterialPageRoute(builder: (_) => const BookScreen()));
    if (code != null) await _open(code);
  }

  Future<void> _find() async {
    final app = AppScope.of(context);
    final code = _codeValue;
    if (code.isEmpty || _finding) return;
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    setState(() => _finding = true);
    try {
      final v = await app.api.booking(code, guestKey: app.guestKeyFor(code));
      if (v.booking.guestKey case final key?) await app.rememberGuestKey(code, key);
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
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: CircleAvatar(
                  radius: 24,
                  backgroundColor: SeaColors.seaLight,
                  child: Text(
                    (u.name.isNotEmpty ? u.name.characters.first : 'S').toUpperCase(),
                    style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                  ),
                ),
                title: Text(
                  u.name.isNotEmpty ? u.name : t('SEATOO traveller', 'สมาชิก SEATOO'),
                  style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                ),
                subtitle: Text(u.phone, style: SeaType.style(SeaType.small, color: SeaColors.muted)),
              ),
              const Divider(),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.chat_bubble_outline, color: SeaColors.ok),
                title: Text(t('Message SEATOO on WhatsApp', 'ติดต่อ SEATOO ทาง WhatsApp')),
                subtitle: Text(t('Questions about flights, boats or stays', 'สอบถามเที่ยวบิน เรือ หรือที่พัก')),
                trailing: const Icon(Icons.open_in_new, size: 18),
                onTap: () {
                  Navigator.pop(ctx, false);
                  openSeatooWhatsApp(
                    context,
                    t('Hi SEATOO, I need help with my island trip.', 'สวัสดี SEATOO ต้องการสอบถามทริปเที่ยวเกาะ'),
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

  void _showWaitlistSheet(IslandRoute island) {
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
            child: WaitlistForm(route: island, closeOnSuccess: true),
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
    Widget badgeIcon(IconData icon) => Badge(
      isLabelVisible: upcoming.isNotEmpty,
      backgroundColor: SeaColors.coral,
      label: Text('${upcoming.length}'),
      child: Icon(icon),
    );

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
                  '${t('Trip cart', 'ตะกร้าทริป')} · ${app.money(app.cartTotal)}${app.cartBundleDiscount > 0 ? ' (-${(app.cartBundleRate * 100).round()}%)' : ''}',
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ),
        body: IndexedStack(
          index: _tab,
          children: [_buildExploreTab(app, upcoming), _buildTripsTab(app, upcoming, past), _buildGuideTab(app)],
        ),
        bottomNavigationBar: DecoratedBox(
          decoration: const BoxDecoration(
            color: SeaColors.surface,
            border: Border(top: BorderSide(color: SeaColors.hairline)),
          ),
          child: NavigationBar(
            selectedIndex: _tab,
            backgroundColor: SeaColors.surface,
            indicatorColor: SeaColors.sand,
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
                icon: badgeIcon(Icons.confirmation_number_outlined),
                selectedIcon: badgeIcon(Icons.confirmation_number),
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

  Widget _buildExploreTab(AppState app, List<GuestBooking> upcoming) {
    final t = app.t;
    final island = _island;
    final items = island == null ? const <CatalogItem>[] : (_catalog[island.id] ?? const <CatalogItem>[]);
    final transfer = island == null ? null : bookableTransfer(items, island.id);
    final catalogFailed = _catalogError && items.isEmpty;

    return RefreshIndicator(
      onRefresh: () async {
        await _load();
        if (_routes == null) {
          await _loadRoutes();
        } else {
          await _loadCatalog();
        }
      },
      child: ListView(
        padding: const EdgeInsets.only(bottom: 36),
        children: [
          // Header: name, province, sea, badge, one-line summary (website island hero).
          _IslandHero(island: island, onToggleLang: () => app.setThai(!app.thai), onAccount: _openAccount),
          if (upcoming.isNotEmpty) ...[
            _SectionHeader(
              title: t('Your next trip', 'ทริปถัดไปของคุณ'),
              actionLabel: t('All (${upcoming.length})', 'ทั้งหมด (${upcoming.length})'),
              onAction: () => setState(() => _tab = 1),
            ),
            _TripCard(booking: upcoming.first, onTap: () => _open(upcoming.first.code)),
          ],
          if (_routes == null && _routesError)
            LoadErrorCard(
              key: const Key('routes-error'),
              loading: _routesLoading,
              onRetry: _loadRoutes,
              retryKey: const Key('routes-retry'),
            )
          else if (_routes == null)
            const SeaSkeletonCard(height: 120)
          else ...[
            _SectionHeader(
              title: t('Choose your island', 'เลือกเกาะ'),
              actionLabel: null,
              subtitle: t('${_routes!.length} islands', '${_routes!.length} เกาะ'),
            ),
            _IslandPicker(routes: _routes!, selected: island?.id, onSelect: _selectIsland),
          ],
          if (island != null) ...[
            IslandGettingThere(key: ValueKey('getting-there-${island.id}'), route: island),
            IslandZones(key: ValueKey('zones-${island.id}'), route: island),
            IslandSeason(key: ValueKey('season-${island.id}'), route: island),
            SeaCard(key: ValueKey('explore-sea-${island.id}'), route: island.id),
            IslandAction(key: ValueKey('action-${island.id}'), route: island, onBook: _openBook),
            if (island.isLive) ...[
              if (catalogFailed)
                LoadErrorCard(
                  key: const Key('catalog-error'),
                  loading: _catalogLoading,
                  onRetry: _loadCatalog,
                  retryKey: const Key('catalog-retry'),
                  whatsappKey: const Key('catalog-ask-whatsapp'),
                ),
              IslandTrips(
                key: ValueKey('trips-${island.id}'),
                route: island,
                items: items,
                onOpen: _openCatalogItem,
                onBook: _openBook,
              ),
              // Only when the server says the bookable transfer carries the arrival guarantee (HDY → Koh Lipe)
              // and sends the live offer (the room cap comes from it).
              if ((transfer?.arrivalGuarantee ?? false) && liveOfferOf(island) != null)
                GuaranteeSummary(offer: liveOfferOf(island)!),
            ],
          ],
        ],
      ),
    );
  }

  Widget _buildTripsTab(AppState app, List<GuestBooking> upcoming, List<GuestBooking> past) {
    final t = app.t;
    final trips = [...upcoming, ...past];
    return Scaffold(
      appBar: AppBar(
        title: Text(t('My Trips', 'ทริปของฉัน'), style: const TextStyle(fontWeight: FontWeight.w800)),
        actions: [
          _LangButton(app: app),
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
                      const Icon(Icons.confirmation_number_outlined, size: 32, color: SeaColors.sea),
                      const SizedBox(height: 12),
                      Text(
                        t('No upcoming trips yet', 'ยังไม่มีทริปที่กำลังจะถึง'),
                        style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        app.user == null
                            ? t(
                                'Sign in with the phone you booked with, or pick an island to book.',
                                'เข้าสู่ระบบด้วยเบอร์ที่ใช้จอง หรือเลือกเกาะเพื่อจอง',
                              )
                            : t('Pick an island to book your trip.', 'เลือกเกาะเพื่อจองทริป'),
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
                            onPressed: () => setState(() => _tab = 0),
                            icon: const Icon(Icons.explore_outlined, size: 18),
                            label: Text(t('Choose an island', 'เลือกเกาะ')),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            if (app.savedOrderCodes.isNotEmpty) ...[
              _SectionHeader(title: t('Trip wallets (QR)', 'กระเป๋าตั๋วทริป (QR)')),
              for (final orderCode in app.savedOrderCodes)
                Card(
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
                      t('QR vouchers, also offline', 'ตั๋ว QR ใช้ได้แม้ไม่มีเน็ต'),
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

  Widget _buildGuideTab(AppState app) {
    final t = app.t;
    final island = _island;
    final routes = _routes ?? const <IslandRoute>[];
    return Scaffold(
      appBar: AppBar(
        title: Text(t('Sea Guide', 'คู่มือทะเล'), style: const TextStyle(fontWeight: FontWeight.w800)),
        actions: [_LangButton(app: app)],
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 36),
        children: [
          SizedBox(
            height: 48,
            child: ListView.separated(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
              scrollDirection: Axis.horizontal,
              itemCount: routes.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (_, i) {
                final r = routes[i];
                return ChoiceChip(
                  key: Key('guide-island-${r.id}'),
                  showCheckmark: false,
                  avatar: CircleAvatar(radius: 4, backgroundColor: seaTone('route', r.status)),
                  label: Text(r.island.of(app.thai ? 'th' : 'en')),
                  selected: r.id == island?.id,
                  onSelected: (_) => _selectIsland(r.id),
                );
              },
            ),
          ),
          if (island != null) ...[
            SeaCard(key: ValueKey('guide-sea-${island.id}'), route: island.id),
            IslandGuide(key: ValueKey('guide-list-${island.id}'), route: island.id),
            if (!island.isInfoOnly)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                  onPressed: island.isLive ? _openBook : () => _showWaitlistSheet(island),
                  icon: Icon(island.isLive ? Icons.arrow_forward : Icons.notifications_active_outlined),
                  label: Text(
                    island.isLive
                        ? seaLabel('action.book_now', thai: app.thai)
                        : t('Tell me when it opens', 'แจ้งฉันเมื่อเปิดจอง'),
                  ),
                ),
              ),
          ],
        ],
      ),
    );
  }
}

class _LangButton extends StatelessWidget {
  const _LangButton({required this.app});
  final AppState app;

  @override
  Widget build(BuildContext context) => TextButton(
    onPressed: () => app.setThai(!app.thai),
    child: Text(app.thai ? 'EN' : 'ไทย', style: const TextStyle(color: Colors.white)),
  );
}

/// Explore header: brand bar, then the chosen island (badge, name, province · sea, summary) over its photo
/// or the sea gradient.
class _IslandHero extends StatelessWidget {
  const _IslandHero({required this.island, required this.onToggleLang, required this.onAccount});
  final IslandRoute? island;
  final VoidCallback onToggleLang;
  final VoidCallback onAccount;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final lang = app.thai ? 'th' : 'en';
    final r = island;
    final topPad = MediaQuery.paddingOf(context).top;
    Widget chip(String text, {Key? key, VoidCallback? onTap}) => InkWell(
      key: key,
      onTap: onTap,
      borderRadius: BorderRadius.circular(SeaRadius.pill),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.18),
          borderRadius: BorderRadius.circular(SeaRadius.pill),
          border: Border.all(color: Colors.white24),
        ),
        child: Text(
          text,
          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12),
        ),
      ),
    );
    return ClipRRect(
      key: const Key('island-hero'),
      borderRadius: const BorderRadius.vertical(bottom: Radius.circular(24)),
      child: Stack(
        children: [
          Positioned.fill(child: IslandVisual(asset: r == null ? null : islandHeroAsset(r.id))),
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [SeaColors.navy.withValues(alpha: 0.75), SeaColors.navy.withValues(alpha: 0.92)],
                ),
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.fromLTRB(18, topPad + 6, 18, 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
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
                    chip(
                      app.currency,
                      key: const Key('currency-pill'),
                      onTap: () {
                        hapticTap();
                        app.cycleCurrency();
                      },
                    ),
                    const SizedBox(width: 6),
                    chip(app.thai ? 'EN' : 'ไทย', onTap: onToggleLang),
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
                const SizedBox(height: 28),
                if (r != null) ...[
                  IslandBadge(status: r.status, solid: true, textKey: const Key('island-hero-badge')),
                  const SizedBox(height: 8),
                  Text(
                    r.island.of(lang),
                    key: const Key('island-hero-name'),
                    style: const TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w800, height: 1.1),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${r.province.of(lang)} · ${t('Sea', 'ทะเล')}: ${regionName(r.region, thai: app.thai)}',
                    style: const TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    r.summary.of(lang),
                    key: const Key('island-hero-summary'),
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: Colors.white, fontSize: 14, height: 1.35),
                  ),
                ] else
                  const SizedBox(height: 80),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Island cards: real photo or sea gradient, status badge from the tokens.
class _IslandPicker extends StatelessWidget {
  const _IslandPicker({required this.routes, required this.selected, required this.onSelect});
  final List<IslandRoute> routes;
  final String? selected;
  final void Function(String id) onSelect;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final lang = app.thai ? 'th' : 'en';
    return SizedBox(
      height: 108,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        itemCount: routes.length,
        separatorBuilder: (_, _) => const SizedBox(width: 10),
        itemBuilder: (_, i) {
          final r = routes[i];
          final active = r.id == selected;
          return SizedBox(
            width: 136,
            child: InkWell(
              key: Key('island-${r.id}'),
              borderRadius: BorderRadius.circular(SeaRadius.lg),
              onTap: () => onSelect(r.id),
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
                    IslandVisual(asset: islandCardAsset(r.id)),
                    DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [Colors.black.withValues(alpha: 0.1), SeaColors.navy.withValues(alpha: 0.85)],
                        ),
                      ),
                    ),
                    Positioned(
                      top: 8,
                      left: 8,
                      child: IslandBadge(status: r.status, solid: true, textKey: Key('island-badge-${r.id}')),
                    ),
                    Positioned(
                      left: 10,
                      right: 10,
                      bottom: 10,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            r.island.of(lang),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w800),
                          ),
                          Text(
                            r.province.of(lang),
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
          child: Text(
            title,
            style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
          ),
        ),
        if (subtitle != null) Text(subtitle!, style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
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
