import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';

/// Optional sign-in with the phone number used to book. Returns true when signed in.
Future<bool?> showLoginSheet(BuildContext context) => showModalBottomSheet<bool>(
  context: context,
  isScrollControlled: true,
  showDragHandle: true,
  backgroundColor: SeaColors.surface,
  builder: (_) => const _LoginSheet(),
);

class _LoginSheet extends StatefulWidget {
  const _LoginSheet();
  @override
  State<_LoginSheet> createState() => _LoginSheetState();
}

class _LoginSheetState extends State<_LoginSheet> {
  final _phone = TextEditingController();
  final _otp = TextEditingController();
  bool _sent = false;
  bool _busy = false;
  String? _mode;
  String? _error;

  @override
  void dispose() {
    _phone.dispose();
    _otp.dispose();
    super.dispose();
  }

  Future<void> _go() async {
    final app = AppScope.of(context);
    setState(() {
      _busy = true;
      _error = null;
    });
    if (!_sent) {
      try {
        _mode = await app.api.requestOtp(_phone.text.trim());
        setState(() => _sent = true);
      } on ApiException catch (e) {
        setState(() => _error = errorText(e, app));
      }
    } else {
      final err = await app.signIn(_phone.text.trim(), _otp.text.trim());
      if (!mounted) return;
      if (err == null) {
        Navigator.of(context).pop(true);
        return;
      }
      setState(() => _error = err);
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _resend() async {
    final app = AppScope.of(context);
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      _mode = await app.api.requestOtp(_phone.text.trim());
      _otp.clear();
    } on ApiException catch (e) {
      setState(() => _error = errorText(e, app));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                t('Sign in to see your trips', 'เข้าสู่ระบบเพื่อดูทริปของคุณ'),
                style: SeaType.style(SeaType.lead, weight: FontWeight.w800),
              ),
              const SizedBox(height: 4),
              Text(
                t(
                  'Use the phone number you booked with. We’ll text you a code.',
                  'ใช้เบอร์ที่ใช้จอง ระบบจะส่งรหัสทาง SMS',
                ),
                style: const TextStyle(color: SeaColors.muted),
              ),
              const SizedBox(height: 16),
              TextField(
                key: const Key('login-phone'),
                controller: _phone,
                enabled: !_sent,
                keyboardType: TextInputType.phone,
                decoration: InputDecoration(
                  labelText: t('Phone number', 'เบอร์โทร'),
                  hintText: '081-234-5678 / +66…',
                  prefixIcon: const Icon(Icons.phone),
                ),
              ),
              if (_sent) ...[
                const SizedBox(height: 12),
                TextField(
                  key: const Key('login-otp'),
                  controller: _otp,
                  autofocus: true,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  decoration: InputDecoration(
                    labelText: t('6-digit code', 'รหัส 6 หลัก'),
                    helperText: _mode == 'sandbox' ? t('Test mode: use 123456', 'โหมดทดสอบ: ใช้ 123456') : null,
                  ),
                  onSubmitted: (_) => _go(),
                ),
              ],
              if (_error != null)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(_error!, style: const TextStyle(color: SeaColors.danger)),
                ),
              const SizedBox(height: 16),
              FilledButton(
                key: const Key('login-go'),
                onPressed: _busy ? null : _go,
                child: Text(seaLabel(_sent ? 'action.sign_in' : 'action.send_code', thai: app.thai)),
              ),
              if (_sent)
                Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  spacing: 8,
                  children: [
                    TextButton(
                      onPressed: _busy ? null : _resend,
                      child: Text(t('Resend code', 'ส่งรหัสใหม่')),
                    ),
                    TextButton(
                      onPressed: _busy
                          ? null
                          : () => setState(() {
                              _sent = false;
                              _otp.clear();
                              _error = null;
                            }),
                      child: Text(t('Change phone number', 'เปลี่ยนเบอร์โทร')),
                    ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }
}
