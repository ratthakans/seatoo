import 'package:material_ui/material_ui.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_state.dart';
import '../ui.dart';

/// Color-Coded Offline QR Trip Wallet + Tomorrow's Briefing (SEATOO v10.1 Phase 2).
/// - Navy (#072A3E) = Transfers & Boats
/// - Teal (#0D7377) = Diving & Sea Trips
/// - Sand (#9A6329) = Island Stays
class OrderWalletScreen extends StatefulWidget {
  const OrderWalletScreen({super.key, required this.code, this.initialOrder});
  final String code;
  final MarketplaceOrder? initialOrder;

  @override
  State<OrderWalletScreen> createState() => _OrderWalletScreenState();
}

class _OrderWalletScreenState extends State<OrderWalletScreen> {
  MarketplaceOrder? _order;
  bool _offline = false;
  bool _loading = false;
  String? _busyResched;
  final Set<String> _reviewedCodes = {};

  @override
  void initState() {
    super.initState();
    _order = widget.initialOrder;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_loading) _load();
  }

  Future<void> _load() async {
    final app = AppScope.of(context);
    _loading = true;
    if (_order == null) {
      final cached = await app.loadCachedOrder(widget.code);
      if (cached != null && mounted) {
        setState(() => _order = cached.order);
      }
    }
    try {
      final fresh = await app.api.order(widget.code);
      await app.cacheOrder(fresh);
      if (mounted) {
        setState(() {
          _order = fresh;
          _offline = false;
        });
      }
    } catch (_) {
      if (mounted && _order != null) {
        setState(() => _offline = true);
      }
    } finally {
      _loading = false;
    }
  }

  Color _headerColor(String color) => switch (color) {
    'navy' => SeaColors.navy,
    'teal' => const Color(0xFF0D7377),
    _ => const Color(0xFF9A6329),
  };

  String _badgeLabel(String color, bool thai) => switch (color) {
    'navy' => thai ? 'ตั๋วรถ–เรือ · NAVY PASS' : 'TRANSFER · NAVY PASS',
    'teal' => thai ? 'ดำน้ำ & กิจกรรม · TEAL PASS' : 'SEA TRIP · TEAL PASS',
    _ => thai ? 'ที่พักริมทะเล · SAND PASS' : 'ISLAND STAY · SAND PASS',
  };

  String _nextDay(String iso) {
    final d = DateTime.tryParse(iso);
    if (d == null) return iso;
    final n = d.add(const Duration(days: 1));
    return '${n.year.toString().padLeft(4, '0')}-${n.month.toString().padLeft(2, '0')}-${n.day.toString().padLeft(2, '0')}';
  }

  Future<void> _weatherReschedule(OrderVoucher v) async {
    final app = AppScope.of(context);
    final nextDate = _nextDay(v.date);
    setState(() => _busyResched = v.voucherCode);
    try {
      final updated = await app.api.rescheduleVoucher(widget.code, v.voucherCode, nextDate);
      await app.cacheOrder(updated);
      if (mounted) {
        setState(() => _order = updated);
        showSnack(
          context,
          app.t('Rescheduled free to $nextDate (Weather Promise)', 'เลื่อนวันฟรีเป็น $nextDate เรียบร้อย'),
        );
      }
    } catch (_) {
      if (mounted) {
        showSnack(context, app.t('Could not reschedule right now.', 'เลื่อนวันไม่สำเร็จในขณะนี้'), error: true);
      }
    } finally {
      if (mounted) setState(() => _busyResched = null);
    }
  }

  Future<void> _openReviewDialog(OrderVoucher v) async {
    final app = AppScope.of(context);
    final t = app.t;
    var rating = 5;
    final ctrl = TextEditingController();
    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          title: Text(t('Rate this trip (+100 pts)', 'ให้คะแนนทริปนี้ (+100 แต้ม)')),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  for (var s = 1; s <= 5; s++)
                    IconButton(
                      onPressed: () => setDlg(() => rating = s),
                      icon: Icon(s <= rating ? Icons.star : Icons.star_border, color: const Color(0xFFF59E0B)),
                    ),
                ],
              ),
              TextField(
                controller: ctrl,
                maxLines: 3,
                decoration: InputDecoration(
                  hintText: t('Share your experience (3+ chars)...', 'เล่าความประทับใจสั้นๆ...'),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t('Cancel', 'ยกเลิก'))),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: SeaColors.navy),
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(t('Submit (+100 pts)', 'ส่งรีวิว (+100 แต้ม)')),
            ),
          ],
        ),
      ),
    );
    final comment = ctrl.text.trim();
    ctrl.dispose();
    if (submitted != true || comment.length < 3 || !mounted) return;
    try {
      final pts = await app.api.submitReview(
        orderCode: widget.code,
        voucherCode: v.voucherCode,
        rating: rating,
        comment: comment,
      );
      if (mounted) {
        setState(() => _reviewedCodes.add(v.voucherCode));
        showSnack(context, t('Thank you! +$pts SEATOO Points awarded.', 'ขอบคุณสำหรับรีวิว! รับโบนัส +$pts แต้มแล้ว'));
      }
    } on ApiException catch (e) {
      if (mounted) {
        if (e.code == 'already_reviewed') {
          setState(() => _reviewedCodes.add(v.voucherCode));
          showSnack(context, t('You already reviewed this pass.', 'คุณได้รีวิวรายการนี้แล้ว'));
        } else {
          showSnack(context, errorText(e, app), error: true);
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final lang = app.thai ? 'th' : 'en';
    final order = _order;

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.code, style: const TextStyle(fontWeight: FontWeight.w800)),
        actions: [IconButton(tooltip: t('Refresh', 'รีเฟรช'), onPressed: _load, icon: const Icon(Icons.refresh))],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: order == null
            ? ListView(
                padding: const EdgeInsets.only(top: 16),
                children: const [SeaSkeletonCard(height: 150), SeaSkeletonCard(height: 180)],
              )
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 36),
                children: [
                  if (_offline)
                    Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: SeaColors.warn.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(SeaRadius.md),
                        border: Border.all(color: SeaColors.warn.withValues(alpha: 0.4)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.cloud_off, size: 18, color: SeaColors.warn),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              t(
                                'Offline Trip Wallet — every QR pass below scans without signal.',
                                'โหมดออฟไลน์ — แสดง QR Wallet ทั้งหมดโดยไม่ต้องมีสัญญาณอินเทอร์เน็ต',
                              ),
                              style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.ink),
                            ),
                          ),
                        ],
                      ),
                    ),

                  // Order Summary Header
                  Card(
                    margin: const EdgeInsets.only(bottom: 14),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                decoration: BoxDecoration(
                                  color: order.isConfirmed ? SeaColors.ok : SeaColors.warn,
                                  borderRadius: BorderRadius.circular(SeaRadius.pill),
                                ),
                                child: Text(
                                  order.isConfirmed
                                      ? t('CONFIRMED · OFFLINE READY', 'ยืนยันแล้ว · พร้อมใช้งานออฟไลน์')
                                      : t('PENDING PAYMENT', 'รอชำระเงิน'),
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Text(
                            t('SEATOO Trip Wallet', 'กระเป๋าตั๋วทริป SEATOO'),
                            style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${order.contactName} · ${order.contactPhone} · ${baht(order.totalThb)}',
                            style: SeaType.style(SeaType.small, color: SeaColors.muted),
                          ),
                          if (order.bundleDiscountThb > 0) ...[
                            const SizedBox(height: 6),
                            Text(
                              t(
                                'Bundle Savings Applied: -${baht(order.bundleDiscountThb)}',
                                'รับส่วนลด Trip Bundle แล้ว -${baht(order.bundleDiscountThb)}',
                              ),
                              style: SeaType.style(SeaType.caption, weight: FontWeight.w800, color: SeaColors.ok),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),

                  // Tomorrow's Briefing Card
                  if (order.vouchers.isNotEmpty) ...[
                    _BriefingCard(voucher: order.vouchers.first, lang: lang, t: t),
                    const SizedBox(height: 14),
                  ],

                  // Smart Park Pass Reminder
                  if (order.parkPassDedup.applies)
                    Container(
                      margin: const EdgeInsets.only(bottom: 14),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: SeaColors.seaLight,
                        borderRadius: BorderRadius.circular(SeaRadius.md),
                        border: Border.all(color: SeaColors.sea.withValues(alpha: 0.3)),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(Icons.verified_outlined, size: 18, color: SeaColors.sea),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              t(
                                '5-Day Tarutao Park Pass covers all ${order.parkPassDedup.coveredItemCount} passes below — pay once at pier!',
                                'บัตรอุทยานตะรุเตา 5 วันครอบคลุมทั้ง ${order.parkPassDedup.coveredItemCount} รายการด้านล่าง — จ่ายครั้งเดียวที่ท่าเรือ!',
                              ),
                              style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.navy),
                            ),
                          ),
                        ],
                      ),
                    ),

                  // Color-Coded QR Vouchers
                  for (final v in order.vouchers)
                    Card(
                      margin: const EdgeInsets.only(bottom: 16),
                      clipBehavior: Clip.antiAlias,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Container(
                            color: _headerColor(v.color),
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    _badgeLabel(v.color, app.thai),
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(SeaRadius.pill),
                                  ),
                                  child: Text(
                                    v.status == 'redeemed' ? 'REDEEMED ✓' : 'ISSUED ✓',
                                    style: TextStyle(
                                      color: _headerColor(v.color),
                                      fontSize: 10,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(16),
                            child: Column(
                              children: [
                                Text(
                                  v.title.of(lang),
                                  textAlign: TextAlign.center,
                                  style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: SeaColors.navy),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${v.optionName.of(lang)} · ${v.date} · ${v.briefing.meetingTime}',
                                  textAlign: TextAlign.center,
                                  style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                                ),
                                const SizedBox(height: 14),
                                Container(
                                  padding: const EdgeInsets.all(12),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(SeaRadius.md),
                                    border: Border.all(color: SeaColors.hairline),
                                  ),
                                  child: QrImageView(
                                    data: v.voucherCode,
                                    version: QrVersions.auto,
                                    size: 164,
                                    eyeStyle: const QrEyeStyle(eyeShape: QrEyeShape.square, color: SeaColors.navy),
                                    dataModuleStyle: const QrDataModuleStyle(
                                      dataModuleShape: QrDataModuleShape.square,
                                      color: SeaColors.navy,
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  v.voucherCode,
                                  style: const TextStyle(
                                    fontFamily: 'monospace',
                                    fontSize: 13,
                                    fontWeight: FontWeight.w800,
                                    color: SeaColors.navy,
                                  ),
                                ),
                                const SizedBox(height: 10),
                                Text(
                                  v.meetingPoint.of(lang),
                                  textAlign: TextAlign.center,
                                  style: SeaType.style(SeaType.caption, color: SeaColors.ink),
                                ),
                                if (v.kind == 'activity' && v.status == 'issued') ...[
                                  const SizedBox(height: 12),
                                  OutlinedButton.icon(
                                    onPressed: _busyResched == v.voucherCode ? null : () => _weatherReschedule(v),
                                    icon: const Icon(Icons.refresh, size: 16),
                                    label: Text(
                                      t(
                                        'Weather Promise: Move free to ${_nextDay(v.date)}',
                                        'Weather Promise: เลื่อนฟรีเป็น ${_nextDay(v.date)}',
                                      ),
                                    ),
                                  ),
                                ],
                                const SizedBox(height: 8),
                                if (_reviewedCodes.contains(v.voucherCode))
                                  Text(
                                    t('Verified review submitted · +100 pts ✓', 'ส่งรีวิวแล้ว · รับ +100 แต้ม ✓'),
                                    style: SeaType.style(SeaType.caption, weight: FontWeight.w800, color: SeaColors.ok),
                                  )
                                else
                                  TextButton.icon(
                                    onPressed: () => _openReviewDialog(v),
                                    icon: const Icon(Icons.star_outline, size: 16, color: Color(0xFFD97706)),
                                    label: Text(
                                      t('Write verified review (+100 pts)', 'เขียนรีวิวยืนยันตัวตน (+100 แต้ม)'),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
      ),
    );
  }
}

class _BriefingCard extends StatelessWidget {
  const _BriefingCard({required this.voucher, required this.lang, required this.t});
  final OrderVoucher voucher;
  final String lang;
  final String Function(String en, String th) t;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [SeaColors.navy, Color(0xFF0B4B5F)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(SeaRadius.lg),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            t("TOMORROW'S BRIEFING · UP NEXT", 'TOMORROW\'S BRIEFING · ภารกิจถัดไป'),
            style: const TextStyle(
              color: Color(0xFFFFB4A2),
              fontSize: 11,
              fontWeight: FontWeight.w800,
              letterSpacing: 1,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            voucher.title.of(lang),
            style: SeaType.style(SeaType.lead, weight: FontWeight.w800, color: Colors.white),
          ),
          const SizedBox(height: 4),
          Text(
            '${voucher.date} · ${voucher.briefing.meetingTime} · ${voucher.briefing.pickupSpot.of(lang)}',
            style: SeaType.style(SeaType.caption, color: Colors.white70),
          ),
          const SizedBox(height: 10),
          for (final item in voucher.briefing.checklist)
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.check_circle, size: 14, color: Color(0xFF6EE7B7)),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(item.of(lang), style: SeaType.style(SeaType.caption, color: Colors.white)),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              foregroundColor: Colors.white,
              side: const BorderSide(color: Colors.white38),
            ),
            onPressed: () {
              launchUrl(Uri.parse(voucher.briefing.conciergeWhatsapp), mode: LaunchMode.externalApplication);
            },
            icon: const Icon(Icons.chat_bubble_outline, size: 16),
            label: Text(t('Message SEATOO on WhatsApp', 'ติดต่อ SEATOO ทาง WhatsApp')),
          ),
        ],
      ),
    );
  }
}
