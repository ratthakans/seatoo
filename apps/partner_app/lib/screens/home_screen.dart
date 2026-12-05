import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';
import 'cases_screen.dart';
import 'driver_screen.dart';
import 'host_today_screen.dart';
import 'resort_screen.dart';
import 'returns_screen.dart';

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
    ],
    UserRole.resort => [_Tab(app.t('แขกที่กำลังมา', 'Arrivals'), Icons.hotel, const ResortScreen())],
    _ => [_Tab(app.t('งานวันนี้', 'Runs'), Icons.local_taxi, const DriverScreen())],
  };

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
            Text(tabs[i].label),
            Text(widget.user.name, style: SeaType.style(SeaType.caption, color: Colors.white70)),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              hapticTap();
              app.setThai(!app.thai);
            },
            child: Text(app.thai ? 'EN' : 'ไทย', style: const TextStyle(color: Colors.white)),
          ),
          if (pending > 0)
            Padding(
              padding: const EdgeInsets.only(right: 4),
              child: Center(
                child: Pill(app.t('รอส่ง $pending', 'Queued $pending'), color: SeaColors.coral, icon: Icons.cloud_off),
              ),
            ),
          PopupMenuButton<String>(
            icon: const Icon(Icons.account_circle),
            onSelected: (v) async {
              if (v == 'logout') await app.signOut();
            },
            itemBuilder: (_) => [
              PopupMenuItem(
                enabled: false,
                child: Text('${widget.user.name}\n${widget.user.phone}\n${roleLabel(widget.user.role)}'),
              ),
              PopupMenuItem(
                value: 'logout',
                child: Text(seaLabel('action.sign_out', thai: app.thai)),
              ),
            ],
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
