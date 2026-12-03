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
  Widget build(BuildContext context) => AnnotatedRegion<SystemUiOverlayStyle>(
    // Navy background → white status-bar icons and clock.
    value: SystemUiOverlayStyle.light,
    child: Scaffold(
      backgroundColor: SeaColors.navy,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'SEATOO',
                  style: TextStyle(color: Colors.white, fontSize: 34, fontWeight: FontWeight.w800, letterSpacing: 4),
                ),
                const Text('Partner', style: TextStyle(color: Colors.white70, fontSize: 18)),
                const SizedBox(height: 8),
                Text(
                  'สำหรับ ${[UserRole.pier, UserRole.driver, UserRole.resort].map(roleLabel).join(' · ')}',
                  style: const TextStyle(color: Colors.white60),
                ),
                const SizedBox(height: 32),
                Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        TextField(
                          key: const Key('phone'),
                          controller: _phone,
                          enabled: !_otpSent && !_busy,
                          keyboardType: TextInputType.phone,
                          decoration: const InputDecoration(
                            labelText: 'เบอร์โทรศัพท์',
                            hintText: '08x-xxx-xxxx',
                            prefixIcon: Icon(Icons.phone),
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
                              labelText: 'รหัส OTP 6 หลัก',
                              prefixIcon: const Icon(Icons.lock_outline),
                              helperText: _mode == 'sandbox'
                                  ? 'โหมดทดสอบ: ใช้รหัส 123456'
                                  : 'ส่ง SMS ไปที่เบอร์นี้แล้ว',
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
                          onPressed: _busy ? null : (_otpSent ? _verify : _requestOtp),
                          child: _busy
                              ? const SizedBox(
                                  height: 20,
                                  width: 20,
                                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                )
                              : Text(actionLabel(_otpSent ? 'sign_in' : 'send_code')),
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
                            child: const Text('เปลี่ยนเบอร์'),
                          ),
                      ],
                    ),
                  ),
                ),
                if (widget.showApiUrl) ...[
                  const SizedBox(height: 16),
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
    ),
  );
}
