import 'dart:async';

import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../ui.dart';

/// Signed in on this phone, but the account isn't saved yet (session from an older version) and
/// there is no signal. Keep the session and wait — never drop to the login screen for weak signal.
class WaitingForSignalScreen extends StatefulWidget {
  const WaitingForSignalScreen({super.key});

  @override
  State<WaitingForSignalScreen> createState() => _WaitingForSignalScreenState();
}

class _WaitingForSignalScreenState extends State<WaitingForSignalScreen> {
  Timer? _timer;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final app = AppScope.of(context);
    _timer ??= Timer.periodic(const Duration(seconds: 20), (_) => app.refreshUser());
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.dark,
      child: Scaffold(
        body: SafeArea(
          child: ListView(
            key: const Key('waiting-for-signal'),
            padding: const EdgeInsets.fromLTRB(28, 96, 28, 28),
            children: [
              const Icon(Icons.cloud_off, size: 56, color: SeaColors.muted),
              const SizedBox(height: 16),
              Text(
                seaErrorText('network', thai: app.thai),
                textAlign: TextAlign.center,
                style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
              ),
              const SizedBox(height: 8),
              Text(
                app.t(
                  'ยังเข้าสู่ระบบอยู่ — จะเปิดให้อัตโนมัติเมื่อมีสัญญาณ',
                  'You are still signed in — this opens as soon as there is signal.',
                ),
                textAlign: TextAlign.center,
                style: SeaType.style(SeaType.body, color: SeaColors.muted),
              ),
              const SizedBox(height: 24),
              SizedBox(
                height: 52,
                child: FilledButton.icon(
                  key: const Key('waiting-retry'),
                  onPressed: app.checking ? null : app.refreshUser,
                  icon: app.checking
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Icon(Icons.refresh),
                  label: Text(seaLabel('action.retry', thai: app.thai)),
                ),
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: app.signOut,
                child: Text(seaLabel('action.sign_out', thai: app.thai)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
