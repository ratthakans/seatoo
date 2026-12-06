import 'package:flutter/foundation.dart' show kDebugMode;
import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';

/// Phone → SMS OTP → signed in. Guests are sent to the guest app.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, this.showApiUrl = kDebugMode});

  /// Shows which server the app talks to under the form. Debug builds only — never in release.
  final bool showApiUrl;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _phone = TextEditingController();
  final _otp = TextEditingController();
  bool _otpSent = false;
  bool _busy = false;
  String? _error;
  String? _mode;

  @override
  void dispose() {
    _phone.dispose();
    _otp.dispose();
    super.dispose();
  }

  Future<void> _requestOtp() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      _mode = await AppScope.of(context).api.requestOtp(_phone.text.trim());
      setState(() => _otpSent = true);
    } on ApiException catch (e) {
      setState(() => _error = errorText(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _verify() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    final err = await AppScope.of(context).signIn(_phone.text.trim(), _otp.text.trim());
    if (mounted) {
      setState(() {
        _busy = false;
        _error = err;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final roles = [
      (Icons.anchor, t('Pier Host', 'Pier Host')),
      (Icons.airport_shuttle_outlined, t('คนขับ Gate 4', 'Gate 4 Driver')),
      (Icons.hotel_outlined, t('ฟร้อนท์รีสอร์ต', 'Resort Desk')),
    ];
    return AnnotatedRegion<SystemUiOverlayStyle>(
      // Navy background → white status-bar icons and clock.
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: SeaColors.navy,
        body: DecoratedBox(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [SeaColors.navy, Color(0xFF0A3D58)],
            ),
          ),
          child: SafeArea(
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 0),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      InkWell(
                        onTap: () {
                          hapticTap();
                          app.setThai(!app.thai);
                        },
                        borderRadius: BorderRadius.circular(SeaRadius.pill),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(SeaRadius.pill),
                            border: Border.all(color: Colors.white24),
                          ),
                          child: Text(
                            app.thai ? 'EN' : 'ไทย',
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: Center(
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.fromLTRB(24, 12, 24, 24),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Wrap(
                            crossAxisAlignment: WrapCrossAlignment.center,
                            spacing: 8,
                            runSpacing: 6,
                            children: [
                              const Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    'SEATOO',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 28,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 3,
                                    ),
                                  ),
                                  SizedBox(width: 5),
                                  DecoratedBox(
                                    decoration: BoxDecoration(color: SeaColors.coral, shape: BoxShape.circle),
                                    child: SizedBox(width: 7, height: 7),
                                  ),
                                ],
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                decoration: BoxDecoration(
                                  color: Colors.white.withValues(alpha: 0.14),
                                  borderRadius: BorderRadius.circular(SeaRadius.pill),
                                  border: Border.all(color: Colors.white24),
                                ),
                                child: const Text(
                                  'PARTNER',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 1.4,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              for (final (icon, label) in roles)
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                  decoration: BoxDecoration(
                                    color: Colors.white.withValues(alpha: 0.10),
                                    borderRadius: BorderRadius.circular(SeaRadius.pill),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(icon, size: 14, color: Colors.white70),
                                      const SizedBox(width: 5),
                                      Text(
                                        label,
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: 24),
                          Card(
                            margin: EdgeInsets.zero,
                            child: Padding(
                              padding: const EdgeInsets.all(20),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  Text(
                                    t('เข้าสู่ระบบทีมหน้างาน', 'Partner sign in'),
                                    style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    t(
                                      'ใช้เบอร์โทรศัพท์ที่ลงทะเบียนกับ SEATOO Ops',
                                      'Use the staff phone number registered with SEATOO Ops',
                                    ),
                                    style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                                  ),
                                  const SizedBox(height: 16),
                                  TextField(
                                    key: const Key('phone'),
                                    controller: _phone,
                                    enabled: !_otpSent && !_busy,
                                    keyboardType: TextInputType.phone,
                                    decoration: InputDecoration(
                                      labelText: t('เบอร์โทรศัพท์', 'Phone number'),
                                      hintText: '08x-xxx-xxxx',
                                      prefixIcon: const Icon(Icons.phone),
                                    ),
                                  ),
                                  if (_otpSent) ...[
                                    const SizedBox(height: 12),
                                    TextField(
                                      key: const Key('otp'),
                                      controller: _otp,
                                      enabled: !_busy,
                                      keyboardType: TextInputType.number,
                                      maxLength: 6,
                                      autofocus: true,
                                      decoration: InputDecoration(
                                        labelText: t('รหัส OTP 6 หลัก', '6-digit OTP code'),
                                        prefixIcon: const Icon(Icons.lock_outline),
                                        helperText: _mode == 'sandbox'
                                            ? t('โหมดทดสอบ: ใช้รหัส 123456', 'Test mode: use 123456')
                                            : t('ส่ง SMS ไปที่เบอร์นี้แล้ว', 'SMS code sent to this number'),
                                      ),
                                      onSubmitted: (_) => _verify(),
                                    ),
                                  ],
                                  if (_error != null) ...[
                                    const SizedBox(height: 8),
                                    Text(_error!, style: const TextStyle(color: SeaColors.danger)),
                                  ],
                                  const SizedBox(height: 16),
                                  FilledButton(
                                    key: const Key('submit'),
                                    style: FilledButton.styleFrom(
                                      backgroundColor: _otpSent ? SeaColors.coral : SeaColors.navy,
                                    ),
                                    onPressed: _busy ? null : (_otpSent ? _verify : _requestOtp),
                                    child: _busy
                                        ? const SizedBox(
                                            height: 20,
                                            width: 20,
                                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                          )
                                        : Text(
                                            seaLabel(_otpSent ? 'action.sign_in' : 'action.send_code', thai: app.thai),
                                          ),
                                  ),
                                  if (_otpSent)
                                    TextButton(
                                      onPressed: _busy
                                          ? null
                                          : () => setState(() {
                                              _otpSent = false;
                                              _otp.clear();
                                              _error = null;
                                            }),
                                      child: Text(t('เปลี่ยนเบอร์', 'Change phone number')),
                                    ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 16),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Icon(Icons.cloud_done_outlined, size: 15, color: Colors.white60),
                              const SizedBox(width: 6),
                              Flexible(
                                child: Text(
                                  t(
                                    'รองรับเช็กอินออฟไลน์เมื่อสัญญาณท่าเรืออ่อน',
                                    'Offline check-in queue ready for pier signal drops',
                                  ),
                                  textAlign: TextAlign.center,
                                  style: const TextStyle(color: Colors.white60, fontSize: 12),
                                ),
                              ),
                            ],
                          ),
                          if (widget.showApiUrl) ...[
                            const SizedBox(height: 12),
                            const Text(
                              apiBaseUrl,
                              key: Key('api-base-url'),
                              textAlign: TextAlign.center,
                              style: TextStyle(color: Colors.white38, fontSize: 11),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
