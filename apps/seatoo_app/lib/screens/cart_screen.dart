import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_state.dart';
import '../ui.dart';
import 'order_wallet_screen.dart';

/// Native Unified Trip Cart & 1-Checkout Screen (SEATOO v10.1 Phase 2):
/// - Smart 5-Day Tarutao Park-Fee Deduplication Banner
/// - Time-Conflict Guard with 1-tap "+1 Day" fix
/// - Automatic 5% / 8% Multi-Pillar Bundle Discount
/// - Single guest contact form + PromptPay / Card Checkout → Color-Coded Offline QR Wallet
class CartScreen extends StatefulWidget {
  const CartScreen({super.key});

  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _email = TextEditingController();
  String _method = 'promptpay';
  bool _usePoints = false;
  bool _busy = false;
  bool _prefilled = false;

  ({int pointsUsed, int discountThb}) _pointsRedemption(AppState app) {
    if (!_usePoints) return (pointsUsed: 0, discountThb: 0);
    final avail = app.user?.points ?? 0;
    final maxDiscount = (app.cartTotal * 0.1).floor();
    final usable = avail < maxDiscount * 10 ? avail : maxDiscount * 10;
    final disc = usable ~/ 10;
    return (pointsUsed: disc * 10, discountThb: disc);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_prefilled) {
      _prefilled = true;
      final u = AppScope.of(context).user;
      if (u != null) {
        _name.text = u.name;
        _phone.text = u.phone;
      }
    }
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _email.dispose();
    super.dispose();
  }

  String _nextDay(String iso) {
    final d = DateTime.tryParse(iso);
    if (d == null) return iso;
    final n = d.add(const Duration(days: 1));
    return '${n.year.toString().padLeft(4, '0')}-${n.month.toString().padLeft(2, '0')}-${n.day.toString().padLeft(2, '0')}';
  }

  List<({String lineId, String date, String nextDate, String textEn, String textTh})> _findConflicts(
    List<CartLineDraft> items,
  ) {
    final out = <({String lineId, String date, String nextDate, String textEn, String textTh})>[];
    final transfers = items.where((e) => e.kind == 'transfer').toList();
    final morningActs = items.where((e) => e.kind == 'activity' && !e.itemSlug.contains('sunset')).toList();
    for (final tr in transfers) {
      for (final act in morningActs) {
        if (act.date == tr.date) {
          final nd = _nextDay(act.date);
          out.add((
            lineId: act.id,
            date: act.date,
            nextDate: nd,
            textEn: 'Inbound transfer on ${act.date} arrives after 09:30 snorkel departure. Move sea trip to $nd.',
            textTh: 'วันเดินทางถึง (${act.date}) ไม่ทันรอบดำน้ำเช้า 09:30 น. แนะนำเลื่อนทริปดำน้ำเป็นวันที่ $nd',
          ));
        }
      }
    }
    return out;
  }

  Future<void> _checkout() async {
    final app = AppScope.of(context);
    if (app.cart.isEmpty) return;
    if (_name.text.trim().length < 2 || _phone.text.replaceAll(RegExp(r'\D'), '').length < 8) {
      showSnack(
        context,
        app.t('Please enter your name and phone number.', 'กรุณากรอกชื่อและเบอร์โทรศัพท์ให้ครบ'),
        error: true,
      );
      return;
    }

    setState(() => _busy = true);
    try {
      final red = _pointsRedemption(app);
      final created = await app.api.createOrder(
        items: app.cart,
        contactName: _name.text.trim(),
        contactPhone: _phone.text.trim(),
        email: _email.text.trim().isEmpty ? null : _email.text.trim(),
        redeemPoints: red.pointsUsed,
      );
      await app.rememberOrderCode(created.code);

      final pay = await app.api.payOrder(created.code, method: _method);
      if (pay.checkoutUrl != null) {
        app.clearCart();
        await launchUrl(Uri.parse(pay.checkoutUrl!), mode: LaunchMode.externalApplication);
        if (mounted) Navigator.of(context).pop();
        return;
      }

      if (pay.status == 'successful') {
        final confirmed = await app.api.order(created.code);
        await app.cacheOrder(confirmed);
        app.clearCart();
        if (mounted) {
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder: (_) => OrderWalletScreen(code: confirmed.code, initialOrder: confirmed),
            ),
          );
        }
        return;
      }

      if (mounted) {
        showSnack(context, pay.failureMessage ?? app.t('Payment failed.', 'การชำระเงินไม่สำเร็จ'), error: true);
      }
    } on ApiException catch (e) {
      if (mounted) showSnack(context, errorText(e, app), error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final lang = app.thai ? 'th' : 'en';
    final items = app.cart;
    final parkCount = items.where((e) => e.usesParkPass).length;
    final conflicts = _findConflicts(items);
    final availPts = app.user?.points ?? 0;
    final red = _pointsRedemption(app);
    final payableThb = (app.cartTotal - red.discountThb).clamp(0, 99999999);

    return Scaffold(
      appBar: AppBar(title: Text(t('Unified Trip Cart', 'ตะกร้าทริปของฉัน'))),
      body: items.isEmpty
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.shopping_bag_outlined, size: 54, color: SeaColors.muted),
                    const SizedBox(height: 12),
                    Text(
                      t('Your Trip Cart is empty', 'ตะกร้าทริปยังว่างอยู่'),
                      style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      t(
                        'Add transfers, diving trips & island stays to unlock up to 8% Bundle Savings.',
                        'หยิบตั๋วรถ–เรือ ทริปดำน้ำ และที่พักรวมกันเพื่อรับส่วนลด Bundle สูงสุด 8%',
                      ),
                      textAlign: TextAlign.center,
                      style: SeaType.style(SeaType.small, color: SeaColors.muted),
                    ),
                  ],
                ),
              ),
            )
          : ListView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 36),
              children: [
                if (parkCount >= 2)
                  Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: SeaColors.seaLight,
                      borderRadius: BorderRadius.circular(SeaRadius.md),
                      border: Border.all(color: SeaColors.sea.withValues(alpha: 0.35)),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(Icons.verified_outlined, size: 18, color: SeaColors.sea),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            t(
                              'Smart Park-Fee Dedup: 1 Tarutao 5-day pass covers all $parkCount trips here (no repeat fee!).',
                              'หักซ้ำค่าอุทยาน 5 วันอัตโนมัติ: จ่ายครั้งเดียวใช้ได้ครบทั้ง $parkCount รายการ ไม่เสียซ้ำ!',
                            ),
                            style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.navy),
                          ),
                        ),
                      ],
                    ),
                  ),

                for (final c in conflicts)
                  Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: SeaColors.warn.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(SeaRadius.md),
                      border: Border.all(color: SeaColors.warn.withValues(alpha: 0.4)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          t('Schedule Overlap Detected', 'แจ้งเตือนเวลาเดินทางชนกัน'),
                          style: SeaType.style(SeaType.caption, weight: FontWeight.w800, color: SeaColors.navy),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          app.thai ? c.textTh : c.textEn,
                          style: SeaType.style(SeaType.caption, color: SeaColors.ink),
                        ),
                        const SizedBox(height: 8),
                        FilledButton.tonal(
                          onPressed: () => app.updateCartDate(c.lineId, c.nextDate),
                          child: Text(t('Move to ${c.nextDate} (+1 day)', 'เลื่อนเป็น ${c.nextDate} (+1 วัน)')),
                        ),
                      ],
                    ),
                  ),

                for (final line in items)
                  Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: ListTile(
                      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      leading: CircleAvatar(
                        backgroundColor: line.kind == 'transfer'
                            ? SeaColors.navy
                            : line.kind == 'activity'
                            ? const Color(0xFF0D7377)
                            : const Color(0xFF9A6329),
                        child: Icon(
                          line.kind == 'transfer'
                              ? Icons.directions_boat
                              : line.kind == 'activity'
                              ? Icons.scuba_diving
                              : Icons.beach_access,
                          color: Colors.white,
                          size: 18,
                        ),
                      ),
                      title: Text(line.title.of(lang), maxLines: 2, overflow: TextOverflow.ellipsis),
                      subtitle: Text(
                        '${line.optionName.of(lang)}\n${line.date} · ${line.pax} ${t('pax', 'ท่าน')} · ${baht(line.lineTotalThb)}',
                      ),
                      isThreeLine: true,
                      trailing: IconButton(
                        onPressed: () => app.removeFromCart(line.id),
                        icon: const Icon(Icons.delete_outline, color: SeaColors.danger),
                      ),
                    ),
                  ),

                const SizedBox(height: 8),
                Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(t('Subtotal', 'ยอดรวม')),
                            Text(app.money(app.cartSubtotal), style: const TextStyle(fontWeight: FontWeight.w700)),
                          ],
                        ),
                        if (app.cartBundleDiscount > 0) ...[
                          const SizedBox(height: 6),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                t(
                                  'Trip Bundle (-${(app.cartBundleRate * 100).round()}%)',
                                  'ส่วนลด Bundle (-${(app.cartBundleRate * 100).round()}%)',
                                ),
                                style: const TextStyle(color: SeaColors.ok, fontWeight: FontWeight.w700),
                              ),
                              Text(
                                '-${app.money(app.cartBundleDiscount)}',
                                style: const TextStyle(color: SeaColors.ok, fontWeight: FontWeight.w800),
                              ),
                            ],
                          ),
                        ],
                        if (availPts >= 100) ...[
                          const SizedBox(height: 6),
                          CheckboxListTile(
                            dense: true,
                            contentPadding: EdgeInsets.zero,
                            value: _usePoints,
                            onChanged: (v) => setState(() => _usePoints = v ?? false),
                            title: Text(
                              t('Redeem SEATOO Points ($availPts pts)', 'ใช้คะแนน SEATOO Points ($availPts แต้ม)'),
                              style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.navy),
                            ),
                            secondary: Text(
                              _usePoints ? '-${app.money(red.discountThb)}' : t('Up to 10%', 'ลดสูงสุด 10%'),
                              style: const TextStyle(color: SeaColors.ok, fontWeight: FontWeight.w800, fontSize: 12),
                            ),
                          ),
                        ],
                        const Divider(height: 20),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              t('Total', 'ยอดชำระสุทธิ'),
                              style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                            ),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                Text(
                                  app.money(payableThb),
                                  style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
                                ),
                                if (app.currency != 'THB')
                                  Text(
                                    'Settled in THB (${baht(payableThb)})',
                                    style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                                  ),
                              ],
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          t(
                            '+${(payableThb ~/ 100) * 10} SEATOO Points earned on this trip',
                            'รับคะแนนสะสม +${(payableThb ~/ 100) * 10} SEATOO Points จากทริปนี้',
                          ),
                          style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.sea),
                        ),
                        const SizedBox(height: 16),
                        TextField(
                          controller: _name,
                          decoration: InputDecoration(labelText: t('Lead traveller name *', 'ชื่อ–นามสกุลผู้จอง *')),
                        ),
                        const SizedBox(height: 10),
                        TextField(
                          controller: _phone,
                          keyboardType: TextInputType.phone,
                          decoration: InputDecoration(labelText: t('Phone / WhatsApp *', 'เบอร์โทร / WhatsApp *')),
                        ),
                        const SizedBox(height: 10),
                        TextField(
                          controller: _email,
                          keyboardType: TextInputType.emailAddress,
                          decoration: InputDecoration(
                            labelText: t('Email (optional)', 'อีเมลรับ QR Wallet (ไม่บังคับ)'),
                          ),
                        ),
                        const SizedBox(height: 14),
                        SegmentedButton<String>(
                          segments: [
                            const ButtonSegment(value: 'promptpay', label: Text('PromptPay')),
                            const ButtonSegment(value: 'express', label: Text('Apple / G Pay')),
                            ButtonSegment(value: 'card', label: Text(t('Card', 'บัตร'))),
                          ],
                          selected: {_method},
                          onSelectionChanged: (s) => setState(() => _method = s.first),
                        ),
                        const SizedBox(height: 16),
                        FilledButton(
                          key: const Key('cart-checkout-btn'),
                          style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                          onPressed: _busy ? null : _checkout,
                          child: Text(
                            _busy
                                ? t('Confirming...', 'กำลังออก QR Wallet...')
                                : t(
                                    'Pay ${app.money(payableThb)} & Issue QR Wallet',
                                    'ชำระเงิน ${app.money(payableThb)} & ออก QR ทันที',
                                  ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}
