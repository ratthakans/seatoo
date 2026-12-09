import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../ui.dart';

/// Shown for roles this app has no tools for (e.g. boat/dive operators before a partner is signed).
/// Never falls through to another role's screen.
class NoAccessScreen extends StatelessWidget {
  const NoAccessScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    return _InfoView(
      key: const Key('no-access'),
      icon: Icons.lock_outline,
      title: seaErrorText('forbidden', thai: app.thai),
      body: app.t(
        'บัญชีนี้ยังไม่มีเครื่องมือในแอป Partner ติดต่อทีม SEATOO Ops เพื่อเปิดสิทธิ์',
        'This account has no tools in the Partner app yet. Ask SEATOO Ops to set up your access.',
      ),
    );
  }
}

/// Gate 4 drivers record their steps with the per-trip magic link, not in this app (owner, 2026-12-09).
class DriverLinkScreen extends StatelessWidget {
  const DriverLinkScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    return _InfoView(
      key: const Key('driver-link'),
      icon: Icons.link,
      title: seaErrorText('use_driver_link', thai: app.thai),
      body: app.t(
        'SEATOO ส่งลิงก์ให้ทาง LINE หรือ WhatsApp ทุกเที่ยว — เปิดลิงก์นั้นแล้วกดบันทึกแต่ละขั้น ไม่ต้องใช้แอปนี้',
        'SEATOO sends you a link for each trip on LINE or WhatsApp — open it to record each step. You don\'t need this app.',
      ),
    );
  }
}

class _InfoView extends StatelessWidget {
  const _InfoView({super.key, required this.icon, required this.title, required this.body});
  final IconData icon;
  final String title;
  final String body;

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.fromLTRB(28, 96, 28, 28),
    children: [
      CircleAvatar(
        radius: 36,
        backgroundColor: SeaColors.seaLight,
        child: Icon(icon, size: 36, color: SeaColors.navy),
      ),
      const SizedBox(height: 20),
      Text(
        title,
        textAlign: TextAlign.center,
        style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
      ),
      const SizedBox(height: 10),
      Text(
        body,
        textAlign: TextAlign.center,
        style: SeaType.style(SeaType.body, color: SeaColors.muted),
      ),
    ],
  );
}
