import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';
import 'cases_screen.dart';
import 'host_today_screen.dart';
import 'no_access_screen.dart';
import 'resort_screen.dart';
import 'returns_screen.dart';
import 'vouchers_screen.dart';

/// Tabs depend on the role: Host (pier) and admin get Today + Cases; resort gets Arrivals.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, required this.user});
  final User user;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _Tab {
  final String label;
  final IconData icon;
  final Widget body;
  const _Tab(this.label, this.icon, this.body);
}

class _HomeScreenState extends State<HomeScreen> {
  int _index = 0;

  /// One main tool per role (owner, 2026-12-09): Pier Host works here; drivers use the trip link;
  /// resort desks use the Backoffice (read-only arrivals here); admin tabs are for support only.
  /// Vouchers stay hidden for Hosts and resorts until a boat/dive operator is signed (R-11).
  List<_Tab> _tabs(User u, AppState app) => switch (u.role) {
    UserRole.pier => [
      _Tab(app.t('วันนี้', 'Today'), Icons.directions_boat, const HostTodayScreen()),
      _Tab(app.t('ขากลับ', 'Returns'), Icons.swap_horiz, const ReturnsScreen()),
      _Tab(app.t('เคส Guarantee', 'Cases'), Icons.support_agent, const CasesScreen()),
    ],
    UserRole.admin => [
      _Tab(app.t('วันนี้', 'Today'), Icons.directions_boat, const HostTodayScreen()),
      _Tab(app.t('ขากลับ', 'Returns'), Icons.swap_horiz, const ReturnsScreen()),
      _Tab(app.t('เคส Guarantee', 'Cases'), Icons.support_agent, const CasesScreen()),
      _Tab(app.t('รีสอร์ต', 'Resort'), Icons.hotel, const ResortScreen(adminPicker: true)),
      _Tab(app.t('ตั๋ว QR', 'Vouchers'), Icons.qr_code_scanner, const VouchersScreen()),
    ],
    UserRole.resort => [_Tab(app.t('แขกที่กำลังมา', 'Arrivals'), Icons.hotel, const ResortScreen())],
    UserRole.driver => [_Tab(app.t('คนขับ Gate 4', 'Gate 4 driver'), Icons.link, const DriverLinkScreen())],
    _ => [_Tab(app.t('ไม่มีสิทธิ์', 'No access'), Icons.lock_outline, const NoAccessScreen())],
  };

  Future<void> _openAccountSheet(BuildContext context, AppState app) async {
    hapticTap();
    final u = widget.user;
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
                    backgroundColor: SeaColors.navy,
                    child: Text(
                      (u.name.isNotEmpty ? u.name.characters.first : 'P').toUpperCase(),
                      style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          u.name,
                          style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                        ),
                        Text(
                          '${u.phone} · ${roleLabel(u.role)}',
                          style: SeaType.style(SeaType.small, color: SeaColors.muted),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              const Divider(),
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
    if (out == true) await app.signOut();
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final tabs = _tabs(widget.user, app);
    final i = _index.clamp(0, tabs.length - 1);
    final pending = app.queue.items.length;
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(tabs[i].label, style: const TextStyle(fontWeight: FontWeight.w800)),
            Text(
              '${widget.user.name} · ${roleLabel(widget.user.role)}',
              style: SeaType.style(SeaType.caption, color: Colors.white70),
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: InkWell(
              onTap: () {
                hapticTap();
                app.setThai(!app.thai);
              },
              borderRadius: BorderRadius.circular(SeaRadius.pill),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(SeaRadius.pill),
                ),
                child: Text(
                  app.thai ? 'EN' : 'ไทย',
                  style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700),
                ),
              ),
            ),
          ),
          if (pending > 0)
            Padding(
              padding: const EdgeInsets.only(left: 6),
              child: Center(
                child: Pill(app.t('รอส่ง $pending', 'Queued $pending'), color: SeaColors.coral, icon: Icons.cloud_off),
              ),
            ),
          IconButton(
            tooltip: app.t('บัญชี', 'Account'),
            icon: const Icon(Icons.account_circle),
            onPressed: () => _openAccountSheet(context, app),
          ),
        ],
      ),
      body: Column(
        children: [
          if (pending > 0)
            Material(
              color: SeaColors.warn.withValues(alpha: 0.12),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: SeaSpace.md, vertical: 6),
                child: Row(
                  children: [
                    const Icon(Icons.cloud_upload_outlined, size: 18, color: SeaColors.warn),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        app.t(
                          'มีเช็กอินรอส่ง $pending รายการ (โหมดออฟไลน์)',
                          '$pending offline check-in(s) waiting to sync',
                        ),
                        style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: SeaColors.warn),
                      ),
                    ),
                    TextButton(
                      onPressed: () async {
                        hapticTap();
                        await app.queue.flush();
                      },
                      child: Text(app.t('ส่งซ้ำตอนนี้', 'Sync now')),
                    ),
                  ],
                ),
              ),
            ),
          Expanded(
            child: IndexedStack(index: i, children: [for (final t in tabs) t.body]),
          ),
        ],
      ),
      bottomNavigationBar: tabs.length < 2
          ? null
          : Container(
              decoration: const BoxDecoration(
                border: Border(top: BorderSide(color: SeaColors.hairline)),
              ),
              child: NavigationBar(
                selectedIndex: i,
                backgroundColor: SeaColors.surface,
                indicatorColor: SeaColors.seaLight,
                elevation: 0,
                onDestinationSelected: (v) {
                  hapticTap();
                  setState(() => _index = v);
                },
                destinations: [for (final t in tabs) NavigationDestination(icon: Icon(t.icon), label: t.label)],
              ),
            ),
    );
  }
}
