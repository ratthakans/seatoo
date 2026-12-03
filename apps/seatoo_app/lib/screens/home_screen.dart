import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';
import 'book_screen.dart';
import 'login_sheet.dart';
import 'trip_screen.dart';

/// My trips: bookings of the signed-in user plus codes remembered on this phone,
/// "find a booking by code", and the Book CTA.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _code = TextEditingController();
  Map<String, GuestBooking> _trips = {};
  bool _loading = false;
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

  Future<void> _find() async {
    final app = AppScope.of(context);
    final code = _codeValue;
    if (code.isEmpty) return;
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    try {
      await app.api.booking(code);
      _code.clear();
      await _open(code);
    } on ApiException catch (e) {
      if (mounted) showSnack(context, errorText(e, app), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final today = bangkokToday();
    final trips = _trips.values.toList()..sort((a, b) => a.date.compareTo(b.date));
    final upcoming = trips.where((b) => b.returnDate.compareTo(today) >= 0 && b.status != 'cancelled').toList();
    final past = trips.where((b) => !upcoming.contains(b)).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('SEATOO', style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 3)),
        actions: [
          TextButton(
            onPressed: () => app.setThai(!app.thai),
            child: Text(app.thai ? 'EN' : 'ไทย', style: const TextStyle(color: Colors.white)),
          ),
          IconButton(
            tooltip: app.user == null ? seaLabel('action.sign_in', thai: app.thai) : t('Account', 'บัญชี'),
            icon: Icon(app.user == null ? Icons.login : Icons.account_circle),
            onPressed: () async {
              if (app.user == null) {
                await showLoginSheet(context);
              } else {
                final out = await showDialog<bool>(
                  context: context,
                  builder: (_) => AlertDialog(
                    title: Text(app.user!.phone),
                    actions: [
                      TextButton(
                        onPressed: () => Navigator.pop(context, false),
                        child: Text(seaLabel('action.close', thai: app.thai)),
                      ),
                      TextButton(
                        onPressed: () => Navigator.pop(context, true),
                        child: Text(seaLabel('action.sign_out', thai: app.thai)),
                      ),
                    ],
                  ),
                );
                if (out == true) await app.signOut();
              }
              _load();
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.only(bottom: 32),
          children: [
            _Hero(
              onBook: () async {
                ScaffoldMessenger.of(context).clearSnackBars();
                final code = await Navigator.of(context)
                    .push<String>(MaterialPageRoute(builder: (_) => const BookScreen()));
                if (code != null) await _open(code);
              },
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      key: const Key('find-code'),
                      controller: _code,
                      textCapitalization: TextCapitalization.characters,
                      decoration: InputDecoration(
                        labelText: t('Booking code', 'รหัสการจอง'),
                        hintText: 'ST-XXXXXX',
                        prefixIcon: const Icon(Icons.confirmation_number_outlined),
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
                    style: seaPrimaryButton(),
                    onPressed: _codeValue.isEmpty ? null : _find,
                    child: Text(t('Find', 'ค้นหา')),
                  ),
                ],
              ),
            ),
            _SectionTitle(t('Upcoming trips', 'ทริปที่กำลังจะถึง')),
            if (_loading && trips.isEmpty)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: CircularProgressIndicator()),
              ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Text(_error!, style: const TextStyle(color: SeaColors.danger)),
              ),
            if (!_loading && upcoming.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: Text(
                  app.user == null
                      ? t(
                          'No trips yet. Book one, enter your booking code, or sign in with the phone number you booked with.',
                          'ยังไม่มีทริป จองใหม่ ใส่รหัสการจอง หรือเข้าสู่ระบบด้วยเบอร์ที่ใช้จอง',
                        )
                      : t('No upcoming trips.', 'ยังไม่มีทริปที่กำลังจะถึง'),
                  style: const TextStyle(color: SeaColors.muted),
                ),
              ),
            for (final b in upcoming) _TripCard(booking: b, onTap: () => _open(b.code)),
            if (past.isNotEmpty) ...[
              _SectionTitle(t('Past & cancelled', 'ที่ผ่านมา / ยกเลิก')),
              for (final b in past) _TripCard(booking: b, onTap: () => _open(b.code), dim: true),
            ],
          ],
        ),
      ),
    );
  }
}

class _Hero extends StatelessWidget {
  const _Hero({required this.onBook});
  final VoidCallback onBook;
  @override
  Widget build(BuildContext context) {
    final t = AppScope.of(context).t;
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [SeaColors.navy, SeaColors.sea],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            t('Hat Yai airport → Koh Lipe', 'สนามบินหาดใหญ่ → เกาะหลีเป๊ะ'),
            style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 6),
          Text(
            t(
              'Van, speedboat and beach longtail in one booking. A SEATOO Host at every hand-off, and the Seamless Arrival Guarantee.',
              'รถตู้ สปีดโบ๊ท และเรือหางยาวส่งหน้าหาดในการจองเดียว มี SEATOO Host ดูแลทุกจุด พร้อม Seamless Arrival Guarantee',
            ),
            style: const TextStyle(color: Colors.white70),
          ),
          const SizedBox(height: 14),
          FilledButton.icon(
            key: const Key('book-cta'),
            style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
            onPressed: onBook,
            icon: const Icon(Icons.directions_boat),
            label: Text(t('Book · ฿3,400 per person, round trip', 'จอง · ฿3,400/ท่าน ไป–กลับ')),
          ),
        ],
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.text);
  final String text;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 20, 16, 6),
    child: Text(
      text,
      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16, color: SeaColors.navy),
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
