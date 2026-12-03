import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';
import 'cases_screen.dart';
import 'host_today_screen.dart';
import 'resort_screen.dart';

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

  List<_Tab> _tabs(User u) => switch (u.role) {
    UserRole.pier => const [
      _Tab('วันนี้', Icons.directions_boat, HostTodayScreen()),
      _Tab('เคส Guarantee', Icons.support_agent, CasesScreen()),
    ],
    UserRole.admin => const [
      _Tab('วันนี้', Icons.directions_boat, HostTodayScreen()),
      _Tab('เคส Guarantee', Icons.support_agent, CasesScreen()),
      _Tab('รีสอร์ต', Icons.hotel, ResortScreen(adminPicker: true)),
    ],
    UserRole.resort => const [_Tab('แขกที่กำลังมา', Icons.hotel, ResortScreen())],
    _ => const [_Tab('งานวันนี้', Icons.local_taxi, _DriverSoon())],
  };

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final tabs = _tabs(widget.user);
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
          if (pending > 0)
            Padding(
              padding: const EdgeInsets.only(right: 4),
              child: Center(
                child: Pill('รอส่ง $pending', color: SeaColors.coral, icon: Icons.cloud_off),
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
              PopupMenuItem(value: 'logout', child: Text(actionLabel('sign_out'))),
            ],
          ),
        ],
      ),
      body: IndexedStack(index: i, children: [for (final t in tabs) t.body]),
      bottomNavigationBar: tabs.length < 2
          ? null
          : NavigationBar(
              selectedIndex: i,
              onDestinationSelected: (v) => setState(() => _index = v),
              destinations: [for (final t in tabs) NavigationDestination(icon: Icon(t.icon), label: t.label)],
            ),
    );
  }
}

class _DriverSoon extends StatelessWidget {
  const _DriverSoon();
  @override
  Widget build(BuildContext context) => const MessageView(
    icon: Icons.construction,
    text: 'หน้างานสำหรับคนขับกำลังทำอยู่\nระหว่างนี้ใช้ seatoo.co/dashboard ได้',
  );
}
