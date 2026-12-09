import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';

/// SEATOO v10.1 Phase 3 — Partner Operator QR Voucher Scanner & Daily Guest Roster.
/// Supports scanning/entering Color-Coded QR codes (`SO-XXXXXX-TR1 / AC1 / ST1`),
/// stamping `REDEEMED ✓` in real time, and unlocking Operator Escrow T+1 payouts.
class VouchersScreen extends StatefulWidget {
  const VouchersScreen({super.key});

  @override
  State<VouchersScreen> createState() => _VouchersScreenState();
}

class _VouchersScreenState extends State<VouchersScreen> {
  final _codeCtrl = TextEditingController();
  List<OpsVoucherRow> _vouchers = const [];
  bool _loading = true;
  bool _redeeming = false;
  String? _busyCode;
  String? _lastSuccess;

  @override
  void dispose() {
    _codeCtrl.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_loading && _vouchers.isEmpty) _load();
  }

  Future<void> _load() async {
    final app = AppScope.of(context);
    setState(() => _loading = true);
    try {
      final list = await app.api.opsVouchers();
      if (mounted) setState(() => _vouchers = list);
    } on ApiException catch (e) {
      if (e.isUnauthorized) return app.handleUnauthorized();
    } catch (_) {
      /* gracefully render empty list if offline or older backend */
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _redeem(String rawCode) async {
    final code = rawCode.trim().toUpperCase();
    if (code.isEmpty) return;
    hapticTap();
    final app = AppScope.of(context);
    // R-11: redeeming releases the operator payout — always confirm first.
    if (!await _confirmRedeem(app, code)) return;
    if (!mounted) return;
    setState(() {
      _redeeming = true;
      _busyCode = code;
      _lastSuccess = null;
    });
    try {
      final res = await app.api.redeemVoucher(code);
      if (!mounted) return;
      final msg = res.alreadyRedeemed
          ? app.t('บัตรนี้สแกนใช้งานไปแล้ว · ${res.guestName}', 'Already redeemed · ${res.guestName}')
          : app.t(
              'ตัดสิทธิ์สำเร็จ (REDEEMED ✓) · ${res.guestName} · ปลดล็อกโอนเงิน T+1 แล้ว',
              'Redeemed ✓ · ${res.guestName} · T+1 payout unlocked',
            );
      setState(() => _lastSuccess = '$code — $msg');
      _codeCtrl.clear();
      showSnack(context, msg);
      await _load();
    } on ApiException catch (e) {
      if (e.isUnauthorized) return app.handleUnauthorized();
      if (mounted) showSnack(context, errorText(e), error: true);
    } finally {
      if (mounted) {
        setState(() {
          _redeeming = false;
          _busyCode = null;
        });
      }
    }
  }

  Future<bool> _confirmRedeem(AppState app, String code) async {
    final v = _vouchers.where((x) => x.voucherCode == code).firstOrNull;
    final lang = app.thai ? 'th' : 'en';
    final ok = await showModalBottomSheet<bool>(
      context: context,
      showDragHandle: true,
      backgroundColor: SeaColors.surface,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                app.t('ตัดสิทธิ์ voucher นี้?', 'Redeem this voucher?'),
                style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
              ),
              const SizedBox(height: 6),
              Text(
                code,
                style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w700),
              ),
              if (v != null)
                Text(
                  '${v.guestName} · ${v.pax} ${app.t('ท่าน', 'pax')} · ${v.title.of(lang)}',
                  style: SeaType.style(SeaType.body, color: SeaColors.ink),
                ),
              const SizedBox(height: 6),
              Text(
                app.t(
                  'กดเมื่อแขกใช้บริการแล้วเท่านั้น — ยกเลิกเองไม่ได้ และจะปลดโอนเงินให้ผู้ให้บริการ',
                  'Only when the guest has used it — this can\'t be undone and releases the operator payout.',
                ),
                style: SeaType.style(SeaType.caption, color: SeaColors.muted),
              ),
              const SizedBox(height: 16),
              SizedBox(
                height: 52,
                child: FilledButton(
                  key: const Key('voucher-confirm'),
                  style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                  onPressed: () => Navigator.pop(ctx, true),
                  child: Text(seaLabel('action.confirm', thai: app.thai)),
                ),
              ),
              const SizedBox(height: 6),
              TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: Text(seaLabel('action.back', thai: app.thai)),
              ),
            ],
          ),
        ),
      ),
    );
    return ok == true;
  }

  Color _colorOf(String color) => switch (color) {
    'navy' => SeaColors.navy,
    'teal' => const Color(0xFF0D7377),
    _ => const Color(0xFF9A6329),
  };

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final lang = app.thai ? 'th' : 'en';

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 36),
        children: [
          // QR Scanner / Manual Code Redeem Card
          Card(
            margin: const EdgeInsets.only(bottom: 14),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      const CircleAvatar(
                        backgroundColor: SeaColors.navy,
                        radius: 18,
                        child: Icon(Icons.qr_code_scanner, color: Colors.white, size: 20),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              t('สแกน / กรอกรหัส QR Voucher', 'Scan / Enter QR Voucher'),
                              style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                            ),
                            Text(
                              t(
                                'สแกนตัดสิทธิ์จริงเพื่อประทับตรา REDEEMED ✓ และปลดล็อกโอนเงิน T+1',
                                'Stamp REDEEMED ✓ on guest pass & unlock T+1 operator payout',
                              ),
                              style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    key: const Key('voucher-code-input'),
                    controller: _codeCtrl,
                    textCapitalization: TextCapitalization.characters,
                    decoration: InputDecoration(
                      hintText: 'SO-XXXXXX-AC1',
                      prefixIcon: const Icon(Icons.confirmation_number_outlined),
                    ),
                    onSubmitted: _redeem,
                  ),
                  const SizedBox(height: 10),
                  FilledButton.icon(
                    key: const Key('voucher-redeem-btn'),
                    style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                    onPressed: _redeeming ? null : () => _redeem(_codeCtrl.text),
                    icon: const Icon(Icons.verified_outlined, size: 18),
                    label: Text(
                      _redeeming
                          ? t('กำลังตัดสิทธิ์...', 'Redeeming...')
                          : t('ตัดสิทธิ์ QR Voucher', 'Redeem QR Voucher'),
                    ),
                  ),
                  if (_lastSuccess != null) ...[
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: SeaColors.ok.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(SeaRadius.md),
                        border: Border.all(color: SeaColors.ok.withValues(alpha: 0.4)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.check_circle, size: 18, color: SeaColors.ok),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              _lastSuccess!,
                              style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.navy),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),

          // Roster Header
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  t(
                    'รายชื่อแขกทริป Marketplace (${_vouchers.length})',
                    'Marketplace Guest Roster (${_vouchers.length})',
                  ),
                  style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                ),
                TextButton.icon(
                  onPressed: _load,
                  icon: const Icon(Icons.refresh, size: 16),
                  label: Text(t('รีเฟรช', 'Refresh')),
                ),
              ],
            ),
          ),

          if (_loading && _vouchers.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 32),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_vouchers.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    const Icon(Icons.qr_code_2, size: 40, color: SeaColors.muted),
                    const SizedBox(height: 8),
                    Text(
                      t('ยังไม่มีบัตร QR Marketplace ที่รอรับบริการ', 'No Marketplace QR vouchers scheduled yet'),
                      textAlign: TextAlign.center,
                      style: SeaType.style(SeaType.body, weight: FontWeight.w700, color: SeaColors.navy),
                    ),
                  ],
                ),
              ),
            )
          else
            for (final v in _vouchers)
              Card(
                margin: const EdgeInsets.only(bottom: 10),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Container(
                      color: _colorOf(v.color),
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      child: Row(
                        children: [
                          Text(
                            v.voucherCode,
                            style: const TextStyle(
                              fontFamily: 'monospace',
                              color: Colors.white,
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            v.isRedeemed ? 'REDEEMED ✓' : '${v.date} · ${v.meetingTime}',
                            style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700),
                          ),
                        ],
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(14),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  v.title.of(lang),
                                  style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '${v.guestName} · ${v.pax} ${t('ท่าน', 'pax')} · ${v.optionName.of(lang)}',
                                  style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  v.meetingPoint.of(lang),
                                  style: SeaType.style(SeaType.caption, color: SeaColors.ink),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          if (v.isRedeemed)
                            const Chip(
                              avatar: Icon(Icons.check_circle, color: SeaColors.ok, size: 16),
                              label: Text('REDEEMED', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800)),
                            )
                          else
                            FilledButton(
                              key: Key('redeem-${v.voucherCode}'),
                              style: FilledButton.styleFrom(backgroundColor: SeaColors.navy),
                              onPressed: _busyCode == v.voucherCode ? null : () => _redeem(v.voucherCode),
                              child: Text(t('ตัดสิทธิ์', 'Redeem')),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
        ],
      ),
    );
  }
}
