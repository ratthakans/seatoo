import 'dart:async';

import 'package:flutter/services.dart' show Clipboard, ClipboardData;
import 'package:material_ui/material_ui.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_state.dart';
import '../enquire.dart';
import '../ticket_rules.dart';
import '../ui.dart';
import 'home_screen.dart' show statusOf;
import 'login_sheet.dart';
import 'trip_info.dart';

/// One trip: refund notice, payment (hold countdown from the server), QR ticket, van pickup, return boat,
/// journey timeline from Host check-ins, guarantee status. Same rules and words as the website ticket page.
class TripScreen extends StatefulWidget {
  const TripScreen({super.key, required this.code});
  final String code;
  @override
  State<TripScreen> createState() => _TripScreenState();
}

class _TripScreenState extends State<TripScreen> with WidgetsBindingObserver {
  BookingView? _view;
  ApiException? _error;
  bool _offline = false;
  DateTime? _cachedAt;

  /// The view came from the network now (not the phone cache) — only then is `holdSecondsLeft` current.
  bool _fresh = false;

  /// Masked view: the phone the guest typed to prove the booking is theirs (kept for this screen only).
  String? _proofPhone;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  /// Coming back from the browser after paying → refresh.
  @override
  void didChangeAppLifecycleState(AppLifecycleState s) {
    if (s == AppLifecycleState.resumed) _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_view == null && _error == null) _load();
  }

  Future<void> _load() async {
    final app = AppScope.of(context);
    if (_view == null) {
      final cached = await app.loadCachedBookingView(widget.code);
      if (cached != null && mounted) {
        setState(() {
          _view = cached.view;
          _cachedAt = cached.savedAt;
        });
      }
    }
    try {
      final v = await app.api.booking(widget.code, guestKey: app.guestKeyFor(widget.code));
      await app.cacheBookingView(v);
      if (mounted) {
        setState(() {
          _view = v;
          _error = null;
          _offline = false;
          _fresh = true;
          _cachedAt = DateTime.now();
        });
      }
    } on ApiException catch (e) {
      if (mounted) {
        if (_view != null) {
          setState(() {
            _offline = true;
            _fresh = false;
          });
        } else {
          setState(() => _error = e);
        }
      }
    }
  }

  bool _paying = false;

  /// Card / PromptPay chosen on the pay card (only used when the app can start Stripe Checkout itself).
  String _payMethod = 'card';

  /// The guest key on this phone for [widget.code], if any.
  String? _guestKey(AppState app) => app.guestKeyFor(widget.code) ?? _view?.booking.guestKey;

  /// With the guest key (or as the signed-in owner) the app asks the API for Stripe Checkout and opens
  /// `checkoutUrl` — the server also lets the guest switch card ↔ PromptPay. Without proof, or when `pay`
  /// fails for another reason, it opens the web pay page `/booking/[code]?k=KEY` as before.
  /// Card details are never entered in this app.
  Future<void> _pay() async {
    final app = AppScope.of(context);
    if (_paying) return;
    final key = _guestKey(app);
    final owner = _view?.isOwner ?? false;
    if (key != null || owner) {
      setState(() => _paying = true);
      try {
        final r = await app.api.pay(widget.code, method: _payMethod, guestKey: key);
        if (!mounted) return;
        final checkout = r.checkoutUrl;
        if (checkout != null && checkout.isNotEmpty) {
          final ok = await app.openExternal(Uri.parse(checkout));
          if (!ok && mounted) {
            showSnack(context, app.t('Couldn’t open the payment page.', 'เปิดหน้าชำระเงินไม่ได้'), error: true);
          }
          return;
        }
        if (r.status == 'successful') {
          await _load(); // sandbox server: paid at once → the QR ticket appears
          return;
        }
      } on ApiException catch (e) {
        if (!mounted) return;
        // Someone is already paying / switching method needs proof: tell the guest, don't open another page.
        if (e.code == 'pay_in_progress' || e.code == 'owner_only') {
          showSnack(context, seaErrorText(e.code, thai: app.thai), error: true);
          return;
        }
      } finally {
        if (mounted) setState(() => _paying = false);
      }
      if (!mounted) return;
    }
    // R-18: `?k=KEY` so the web page opens as the owner (full details, can pay).
    final ok = await app.openExternal(app.bookingPageUrl(widget.code));
    if (!ok && mounted) {
      showSnack(context, app.t('Couldn’t open the payment page.', 'เปิดหน้าชำระเงินไม่ได้'), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final v = _view;
    final notice = v == null ? null : ticketNotice(v.booking, thai: app.thai);
    final proof = (phone: _proofPhone, onPhone: (String p) => setState(() => _proofPhone = p));
    return Scaffold(
      appBar: AppBar(title: Text(widget.code)),
      body: RefreshIndicator(
        onRefresh: _load,
        child: v == null
            ? _error == null
                  ? ListView(
                      padding: const EdgeInsets.only(top: 16),
                      children: const [
                        SeaSkeletonCard(height: 140),
                        SeaSkeletonCard(height: 110),
                        SeaSkeletonCard(height: 90),
                      ],
                    )
                  : ListView(
                      children: [
                        const SizedBox(height: 120),
                        Center(child: Text(errorText(_error!, app))),
                        Center(
                          child: TextButton(
                            onPressed: _load,
                            child: Text(seaLabel('action.retry', thai: app.thai)),
                          ),
                        ),
                      ],
                    )
            : SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.only(bottom: 32),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _Header(view: v),
                    if (_offline)
                      Container(
                        key: const Key('offline-banner'),
                        margin: const EdgeInsets.fromLTRB(16, 12, 16, 2),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                        decoration: BoxDecoration(
                          color: SeaColors.warn.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(SeaRadius.md),
                          border: Border.all(color: SeaColors.warn.withValues(alpha: 0.35)),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.cloud_off, size: 18, color: SeaColors.warn),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                app.t(
                                  'Offline ticket${_cachedAt != null ? ' · Saved ${hhmm(_cachedAt!)}' : ''} — your QR works without signal. Pull down to refresh when online.',
                                  'โหมดออฟไลน์${_cachedAt != null ? ' · บันทึกเมื่อ ${hhmm(_cachedAt!)} น.' : ''} — แสดง QR ขึ้นรถ–เรือได้โดยไม่ต้องใช้เน็ต ดึงลงเพื่ออัปเดตเมื่อมีสัญญาณ',
                                ),
                                style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: SeaColors.ink),
                              ),
                            ),
                          ],
                        ),
                      ),
                    if (!v.isOwner || looksMasked(v.booking))
                      _MaskedNotice(
                        code: v.booking.code,
                        phone: _proofPhone,
                        onPhone: proof.onPhone,
                        onSignedIn: _load,
                      ),
                    if (notice != null) _TicketNoticeCard(notice: notice),
                    if (v.booking.isPending)
                      _PayCard(
                        booking: v.booking,
                        // Only a fresh server answer carries a current `holdSecondsLeft` (never the phone clock).
                        holdSecondsLeft: _fresh ? v.booking.holdSecondsLeft : null,
                        syncKey: v,
                        onPay: _paying ? null : _pay,
                        onRefresh: _load,
                        // The method picker only matters when the app opens Stripe Checkout itself.
                        method: (_guestKey(app) != null || v.isOwner) ? _payMethod : null,
                        onMethod: (m) => setState(() => _payMethod = m),
                      ),
                    if (v.booking.isConfirmed) _Ticket(view: v),
                    if (v.booking.isConfirmed)
                      _DispatchCard(view: v, proofPhone: _proofPhone, onPhone: proof.onPhone, onRefresh: _load),
                    if (v.booking.isConfirmed) const _WayfindingCard(),
                    if ((v.booking.isConfirmed || v.booking.isPending) &&
                        v.booking.returnDate.compareTo(bangkokToday()) >= 0)
                      _ReturnBoatCard(
                        booking: v.booking,
                        isOwner: v.isOwner,
                        proofPhone: _proofPhone,
                        onPhone: proof.onPhone,
                        onRefresh: _load,
                      ),
                    if (v.guarantee != null) _GuaranteeCard(view: v),
                    if (v.booking.isConfirmed) _Timeline(view: v),
                    _Details(booking: v.booking),
                    // V-6: each loads on its own and hides itself if its call fails.
                    const SeaCard(),
                    const IslandGuide(),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(SeaSpace.lg, SeaSpace.md, SeaSpace.lg, 0),
                      child: OutlinedButton.icon(
                        key: const Key('whatsapp-support'),
                        onPressed: () => launchUrl(
                          seatooWhatsAppUri('SEATOO ${v.booking.code}'),
                          mode: LaunchMode.externalApplication,
                        ),
                        icon: const Icon(Icons.chat_bubble_outline, size: 18, color: SeaColors.ok),
                        label: Text(app.t('Message SEATOO on WhatsApp', 'ติดต่อ SEATOO ทาง WhatsApp')),
                      ),
                    ),
                  ],
                ),
              ),
      ),
    );
  }
}

/// R-18 proof for a guest action: the saved guest key, else the signed-in owner's session,
/// else the phone the guest typed in the masked notice, else ask for it now. Never the phone read from
/// `GET /bookings` (it may be masked). Returns null when the guest cancels.
Future<({String? guestKey, String? phone})?> _guestProof(
  BuildContext context,
  GuestBooking booking, {
  required bool isOwner,
  String? typedPhone,
}) async {
  final app = AppScope.of(context);
  final key = app.guestKeyFor(booking.code) ?? booking.guestKey;
  if (key != null) return (guestKey: key, phone: null);
  if (app.user != null && isOwner) return (guestKey: null, phone: null);
  if (typedPhone != null && typedPhone.isNotEmpty) return (guestKey: null, phone: typedPhone);
  final phone = await _askContactPhone(context);
  if (phone == null) return null;
  return (guestKey: null, phone: phone);
}

Future<String?> _askContactPhone(BuildContext context) {
  final app = AppScope.of(context);
  final t = app.t;
  final ctrl = TextEditingController();
  return showDialog<String>(
    context: context,
    builder: (ctx) => AlertDialog(
      key: const Key('proof-phone-dialog'),
      title: Text(t('Confirm it’s your booking', 'ยืนยันว่าเป็นการจองของคุณ')),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            t('Type the contact phone number used for this booking.', 'พิมพ์เบอร์โทรผู้ติดต่อที่ใช้ตอนจอง'),
            style: SeaType.style(SeaType.small, color: SeaColors.muted),
          ),
          const SizedBox(height: SeaSpace.sm),
          TextField(
            key: const Key('proof-phone'),
            controller: ctrl,
            autofocus: true,
            keyboardType: TextInputType.phone,
            decoration: InputDecoration(labelText: t('Contact phone', 'เบอร์โทรผู้ติดต่อ'), hintText: '+66…'),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(ctx),
          child: Text(seaLabel('action.back', thai: app.thai)),
        ),
        FilledButton(
          key: const Key('proof-phone-ok'),
          onPressed: () {
            final v = ctrl.text.trim();
            if (v.isNotEmpty) Navigator.pop(ctx, v);
          },
          child: Text(seaLabel('action.confirm', thai: app.thai)),
        ),
      ],
    ),
  );
}

/// R-18 / A2: opened with the code only (no key on this phone, not signed in as the owner) → some details are
/// hidden. Explains how to unlock: sign in, or type the phone you booked with (used as proof for actions).
class _MaskedNotice extends StatefulWidget {
  const _MaskedNotice({required this.code, required this.phone, required this.onPhone, required this.onSignedIn});
  final String code;
  final String? phone;
  final ValueChanged<String> onPhone;
  final Future<void> Function() onSignedIn;

  @override
  State<_MaskedNotice> createState() => _MaskedNoticeState();
}

class _MaskedNoticeState extends State<_MaskedNotice> {
  late final _ctrl = TextEditingController(text: widget.phone ?? '');

  @override
  void didUpdateWidget(covariant _MaskedNotice old) {
    super.didUpdateWidget(old);
    // The server rejected the typed phone → empty the field too.
    if ((widget.phone ?? '').isEmpty && (old.phone ?? '').isNotEmpty) _ctrl.clear();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  void _save() {
    final v = _ctrl.text.trim();
    if (v.isEmpty) return;
    FocusScope.of(context).unfocus();
    widget.onPhone(v);
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final saved = widget.phone != null && widget.phone!.isNotEmpty;
    return Container(
      key: const Key('public-view-hint'),
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 2),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: SeaColors.surface,
        borderRadius: BorderRadius.circular(SeaRadius.md),
        border: Border.all(color: SeaColors.hairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.lock_outline, size: 18, color: SeaColors.sea),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  t(
                    'Some details are hidden for privacy. Sign in to see everything, or type the phone you booked with to manage your trip.',
                    'เพื่อความเป็นส่วนตัว เราซ่อนรายละเอียดบางส่วนไว้ เข้าสู่ระบบเพื่อดูทั้งหมด หรือกรอกเบอร์โทรที่ใช้จองเพื่อจัดการทริปของคุณ',
                  ),
                  style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: SeaColors.ink),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: TextField(
                  key: const Key('masked-phone'),
                  controller: _ctrl,
                  keyboardType: TextInputType.phone,
                  decoration: InputDecoration(
                    labelText: t('Phone you booked with', 'เบอร์โทรที่ใช้จอง'),
                    hintText: '+66…',
                    isDense: true,
                  ),
                  onSubmitted: (_) => _save(),
                ),
              ),
              const SizedBox(width: 8),
              OutlinedButton(
                key: const Key('masked-phone-save'),
                onPressed: _save,
                child: Text(seaLabel('action.confirm', thai: app.thai)),
              ),
            ],
          ),
          if (saved)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Text(
                t('We\'ll use this phone to confirm your changes.', 'เราจะใช้เบอร์นี้ยืนยันการเปลี่ยนแปลงของคุณ'),
                key: const Key('masked-phone-saved'),
                style: SeaType.style(SeaType.caption, color: SeaColors.muted),
              ),
            ),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              key: const Key('masked-sign-in'),
              onPressed: () async {
                await showLoginSheet(context);
                await widget.onSignedIn();
              },
              icon: const Icon(Icons.login, size: 16),
              label: Text(seaLabel('action.sign_in', thai: app.thai)),
            ),
          ),
        ],
      ),
    );
  }
}

/// A2: refund / cancellation card from `payment.refundReason` + `refundDueThb` (and `cancelReason: too_late_today`).
class _TicketNoticeCard extends StatelessWidget {
  const _TicketNoticeCard({required this.notice});
  final TicketNotice notice;

  @override
  Widget build(BuildContext context) => Container(
    key: Key(notice.kind == 'cancelled_too_late' ? 'cancelled-too-late' : 'refund-due'),
    margin: const EdgeInsets.fromLTRB(16, 12, 16, 2),
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: SeaColors.surface,
      borderRadius: BorderRadius.circular(SeaRadius.md),
      border: Border.all(color: notice.color),
    ),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(Icons.receipt_long_outlined, size: 20, color: notice.color),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            key: Key('refund-reason-${notice.kind}'),
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                notice.title,
                style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: notice.color),
              ),
              const SizedBox(height: 2),
              Text(notice.body, style: SeaType.style(SeaType.caption, color: SeaColors.ink)),
            ],
          ),
        ),
      ],
    ),
  );
}

class _DispatchCard extends StatefulWidget {
  const _DispatchCard({required this.view, required this.proofPhone, required this.onPhone, required this.onRefresh});
  final BookingView view;
  final String? proofPhone;
  final ValueChanged<String> onPhone;
  final Future<void> Function() onRefresh;

  @override
  State<_DispatchCard> createState() => _DispatchCardState();
}

class _DispatchCardState extends State<_DispatchCard> {
  bool _busy = false;

  /// Answer to the last "Can't find driver" (null = not sent yet).
  ({bool opsNotified, bool alreadyAlerted})? _help;

  Widget _helpNote(AppState app) {
    final h = _help!;
    final t = app.t;
    final failed = !h.opsNotified;
    final text = failed
        ? t(
            'Request recorded, but instant Ops alert could not be delivered — please call or message our WhatsApp desk right away.',
            'บันทึกคำขอแล้ว แต่ยังส่งแจ้งทีมอัตโนมัติไม่สำเร็จ กรุณาโทรหรือทัก WhatsApp ทันที',
          )
        : h.alreadyAlerted
        ? t(
            'Ops was already alerted moments ago and is reaching out. For urgent help, call or message WhatsApp.',
            'เราส่งแจ้งทีมปฏิบัติการไปแล้วเมื่อสักครู่ ทีมกำลังติดต่อกลับ หากด่วนโทรหรือทัก WhatsApp ได้ทันที',
          )
        : t(
            'Ops alerted — our team is reaching out on WhatsApp right now.',
            'แจ้งทีมปฏิบัติการด่วนแล้ว ทีมจะติดต่อกลับทาง WhatsApp ทันที',
          );
    final color = failed ? seaTone('guarantee', 'at_risk') : SeaColors.ok;
    return Container(
      key: const Key('gate-help-note'),
      margin: const EdgeInsets.only(top: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(SeaRadius.md),
        border: Border.all(color: color.withValues(alpha: 0.4)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            text,
            style: SeaType.style(SeaType.small, weight: FontWeight.w600, color: SeaColors.ink),
          ),
          if (failed || h.alreadyAlerted) ...[
            const SizedBox(height: 8),
            OutlinedButton.icon(
              key: const Key('gate-help-whatsapp'),
              onPressed: () => openSeatooWhatsApp(
                context,
                t("SEATOO ${_b.code}: I can't find my driver", 'SEATOO ${_b.code}: ยังไม่เจอคนขับ'),
              ),
              icon: const Icon(Icons.chat_bubble_outline, size: 18, color: SeaColors.ok),
              label: Text(seaLabel('action.ask_whatsapp', thai: app.thai)),
            ),
          ],
        ],
      ),
    );
  }

  GuestBooking get _b => widget.view.booking;

  Future<void> _send(String feedback) async {
    hapticTap();
    final app = AppScope.of(context);
    final key = app.guestKeyFor(_b.code) ?? _b.guestKey;
    // A2: "can't find my driver" needs only the code on the trip day — never ask for a phone first.
    var proof = gateFeedbackProof(feedback, guestKey: key, phone: widget.proofPhone);
    if (proof == null) {
      // met_driver without key / typed phone: the signed-in owner's session, else ask for the phone.
      final p = await _guestProof(context, _b, isOwner: widget.view.isOwner);
      if (p == null || !mounted) return;
      proof = p;
    }
    setState(() => _busy = true);
    try {
      final res = await app.api.gateFeedback(_b.code, feedback, guestKey: proof.guestKey, phone: proof.phone);
      if (!mounted) return;
      if (feedback == 'met_driver') {
        showSnack(context, app.t('Confirmed — have a smooth ride to Pak Bara!', 'บันทึกเรียบร้อย ขอให้เดินทางปลอดภัย'));
      } else {
        // Same three answers as the website ticket: alerted now · already alerted · not delivered → call us.
        setState(() => _help = (opsNotified: res.opsNotified, alreadyAlerted: res.alreadyAlerted));
      }
      await widget.onRefresh();
    } on ApiException catch (e) {
      if (e.code == 'phone_mismatch') widget.onPhone(''); // never reuse a phone the server rejected
      if (mounted) showSnack(context, errorText(e, app), error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final d = _b.dispatch;
    final status = d?.status ?? 'unassigned';
    final met = _b.guestMetDriverAt != null;
    final today = bangkokToday();
    final tripDay = _b.date == today || widget.view.effectiveDate == today;
    final helpButton = OutlinedButton.icon(
      key: const Key('cant-find-driver'),
      onPressed: _busy ? null : () => _send('needs_help'),
      icon: Icon(Icons.warning_amber, size: 16, color: seaTone('guarantee', 'at_risk')),
      label: Text(t("Can't find driver", 'ยังไม่เจอคนขับ')),
    );
    return Card(
      key: const Key('dispatch-card'),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.airport_shuttle_outlined, size: 18, color: SeaColors.navy),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    t('Van · HDY airport pickup', 'รถตู้ · จุดรับสนามบินหาดใหญ่'),
                    style: SeaType.style(SeaType.body, weight: FontWeight.w700),
                  ),
                ),
                Pill(seaLabel('dispatch.$status', thai: app.thai), color: SeaColors.sea),
              ],
            ),
            const SizedBox(height: 8),
            if (d != null) ...[
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: SeaColors.background,
                  borderRadius: BorderRadius.circular(SeaRadius.md),
                  border: Border.all(color: SeaColors.hairline),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // A2: the masked view has no driver name / plate — show only what we have.
                          if (d.driverName.isNotEmpty)
                            Text(
                              d.driverName,
                              style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                            ),
                          Text(
                            '${d.vanPlate.isNotEmpty ? '${t('Plate', 'ทะเบียนรถ')}: ${d.vanPlate} · ' : ''}${t('Van', 'รอบรถ')}: ${d.vanTime}',
                            style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: SeaColors.sea),
                          ),
                          Text(
                            t(
                              'Meet at ${d.pickupPoint}, Arrivals (look for the SEATOO sign)',
                              'จุดนัดพบ: ${d.pickupPoint} อาคารผู้โดยสารขาเข้า (มองหาป้าย SEATOO)',
                            ),
                            style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                          ),
                        ],
                      ),
                    ),
                    if (d.driverPhone != null && d.driverPhone!.isNotEmpty)
                      IconButton.outlined(
                        tooltip: t('Call driver', 'โทรหาคนขับ'),
                        onPressed: () async {
                          hapticTap();
                          final tel = Uri(scheme: 'tel', path: d.driverPhone);
                          final ok = await launchUrl(tel);
                          if (!ok && context.mounted) {
                            Clipboard.setData(ClipboardData(text: d.driverPhone!));
                            showSnack(
                              context,
                              t('Copied driver phone: ${d.driverPhone}', 'คัดลอกเบอร์คนขับแล้ว: ${d.driverPhone}'),
                            );
                          }
                        },
                        icon: const Icon(Icons.call, size: 18, color: SeaColors.navy),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  OutlinedButton.icon(
                    key: const Key('met-driver'),
                    onPressed: (_busy || met) ? null : () => _send('met_driver'),
                    icon: Icon(
                      met ? Icons.check_circle : Icons.check_circle_outline,
                      size: 16,
                      color: met ? SeaColors.ok : null,
                    ),
                    label: Text(met ? t('Driver met', 'เจอคนขับแล้ว') : t('Met driver', 'เจอคนขับแล้ว')),
                  ),
                  helpButton,
                ],
              ),
              if (_help != null) _helpNote(app),
            ] else ...[
              Text(
                t(
                  'We\'ll send your driver\'s name, van plate and Gate 4 pickup pin on WhatsApp and here before you land. At Pak Bara pier, meet the SEATOO Host at Counter B.',
                  'เราจะส่งชื่อคนขับ ทะเบียนรถ และจุดนัด Gate 4 ทาง WhatsApp และหน้านี้ก่อนเครื่องลง ที่ท่าเรือปากบาราพบเจ้าหน้าที่ SEATOO ที่ Counter B',
                ),
                style: SeaType.style(SeaType.small, color: SeaColors.muted),
              ),
              // A2: on the trip day the code alone is enough to call for help.
              if (tripDay) ...[const SizedBox(height: 10), helpButton],
              if (_help != null) _helpNote(app),
            ],
          ],
        ),
      ),
    );
  }
}

class _ReturnBoatCard extends StatefulWidget {
  const _ReturnBoatCard({
    required this.booking,
    required this.isOwner,
    required this.proofPhone,
    required this.onPhone,
    required this.onRefresh,
  });
  final GuestBooking booking;
  final bool isOwner;
  final String? proofPhone;
  final ValueChanged<String> onPhone;
  final Future<void> Function() onRefresh;

  @override
  State<_ReturnBoatCard> createState() => _ReturnBoatCardState();
}

class _ReturnBoatCardState extends State<_ReturnBoatCard> {
  static const _minFlight = {'09:30': '15:30', '11:30': '17:30', '13:30': '19:30'};
  bool _busy = false;

  Future<void> _pick(String boat) async {
    hapticTap();
    final app = AppScope.of(context);
    final proof = await _guestProof(context, widget.booking, isOwner: widget.isOwner, typedPhone: widget.proofPhone);
    if (proof == null || !mounted) return;
    setState(() => _busy = true);
    try {
      await app.api.setReturnBoat(widget.booking.code, boat, guestKey: proof.guestKey, phone: proof.phone);
      if (!mounted) return;
      showSnack(context, app.t('Return boat saved: $boat', 'บันทึกเรือขากลับรอบ $boat แล้ว'));
      await widget.onRefresh();
    } on ApiException catch (e) {
      if (e.code == 'phone_mismatch') widget.onPhone(''); // never reuse a phone the server rejected
      if (mounted) showSnack(context, errorText(e, app), error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final b = widget.booking;
    if (b.returnDate.compareTo(bangkokToday()) < 0) return const SizedBox.shrink();
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              app.t('Return boat from Koh Lipe', 'รอบเรือขากลับจากเกาะหลีเป๊ะ'),
              style: SeaType.style(SeaType.body, weight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            Text(
              app.t(
                'Pick a boat that leaves at least 6 h before your flight out of Hat Yai.',
                'เลือกรอบเรือที่ออกก่อนเที่ยวบินขาออกจากหาดใหญ่อย่างน้อย 6 ชม.',
              ),
              style: SeaType.style(SeaType.caption, color: SeaColors.muted),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final boat in seatooReturnBoats)
                  ChoiceChip(
                    selected: b.returnBoat == boat,
                    label: Text('$boat (${app.t('HDY', 'ไฟล์ท')} ≥ ${_minFlight[boat]})'),
                    onSelected: _busy ? null : (_) => _pick(boat),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.view});
  final BookingView view;
  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final b = view.booking;
    final (label, color) = statusOf(b, app);
    return Container(
      color: SeaColors.navy,
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Lighten the tone so it reads on the navy header.
          Pill(label, color: Color.lerp(color, SeaColors.surface, 0.45)!),
          const SizedBox(height: 12),
          RouteStrip(thai: app.thai, light: true),
          const SizedBox(height: 12),
          Text(
            '${prettyDate(view.effectiveDate, thai: app.thai)} · ${app.t('boat', 'เรือ')} ${view.effectiveBoat}',
            style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800),
          ),
          Text(
            app.t(
              '${b.flightCode} lands ${b.scheduledArrival} · cutoff ${b.cutoff}',
              '${b.flightCode} ลง ${b.scheduledArrival} · เวลาตัดรับ ${b.cutoff}',
            ),
            style: const TextStyle(color: Colors.white70),
          ),
        ],
      ),
    );
  }
}

class _PayCard extends StatelessWidget {
  const _PayCard({
    required this.booking,
    required this.holdSecondsLeft,
    required this.syncKey,
    required this.onPay,
    required this.onRefresh,
    this.method,
    this.onMethod,
  });
  final GuestBooking booking;

  /// `card` | `promptpay` when the app starts the payment itself; null = the web page asks.
  final String? method;
  final ValueChanged<String>? onMethod;

  /// `booking.holdSecondsLeft` from a fresh API answer (A2); null = not sent / cached view.
  final int? holdSecondsLeft;
  final Object syncKey;
  final VoidCallback? onPay;
  final Future<void> Function() onRefresh;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final hold = booking.holdExpiresAt;
    return Card(
      color: SeaColors.sand,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '${t('Total', 'ยอดชำระ')} ${baht(booking.total)}',
              style: SeaType.style(SeaType.title, weight: FontWeight.w800),
            ),
            if (holdSecondsLeft != null)
              HoldCountdown(secondsLeft: holdSecondsLeft!, syncKey: syncKey, onExpired: onRefresh)
            else if (hold != null)
              Text(
                t(
                  'Seats held until ${hhmm(hold)} — pay to confirm.',
                  'กันที่นั่งไว้ถึง ${hhmm(hold)} น. — ชำระเพื่อยืนยัน',
                ),
                style: TextStyle(color: seaTone('booking', 'pending_payment')),
              ),
            const SizedBox(height: 12),
            if (method != null) ...[
              SegmentedButton<String>(
                key: const Key('pay-method'),
                segments: [
                  ButtonSegment(
                    value: 'card',
                    label: Text(t('Card', 'บัตร'), key: const Key('pay-method-card')),
                  ),
                  ButtonSegment(
                    value: 'promptpay',
                    label: Text(t('PromptPay', 'พร้อมเพย์'), key: const Key('pay-method-promptpay')),
                  ),
                ],
                selected: {method!},
                onSelectionChanged: (s) => onMethod?.call(s.first),
              ),
              const SizedBox(height: 10),
            ],
            FilledButton.icon(
              key: const Key('pay'),
              style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
              onPressed: onPay,
              icon: const Icon(Icons.lock),
              label: Text(
                method == null
                    ? '${seaLabel('action.pay', thai: app.thai)} · ${t('card / PromptPay', 'บัตร / พร้อมเพย์')}'
                    : seaLabel('action.pay', thai: app.thai),
              ),
            ),
            const SizedBox(height: 6),
            Text(
              method == null
                  ? t(
                      'Opens the Stripe payment page on seatoo.co. Come back here after paying — your QR ticket appears.',
                      'เปิดหน้าชำระเงิน Stripe บน seatoo.co จ่ายเสร็จแล้วกลับมาที่แอป ตั๋ว QR จะขึ้นที่นี่',
                    )
                  : t(
                      'Opens Stripe’s secure payment page. Come back here after paying — your QR ticket appears.',
                      'เปิดหน้าชำระเงิน Stripe จ่ายเสร็จแล้วกลับมาที่แอป ตั๋ว QR จะขึ้นที่นี่',
                    ),
              style: SeaType.style(SeaType.caption, color: SeaColors.muted),
            ),
            const SizedBox(height: 6),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.verified_user_outlined, size: 14, color: SeaColors.ok),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    t(
                      'Free cancellation up to 48 hours before · ${seaLabel('guarantee.name', thai: false)} on eligible flights (terms on seatoo.co)',
                      'ยกเลิกฟรีล่วงหน้า 48 ชั่วโมง · ${seaLabel('guarantee.name', thai: true)}สำหรับเที่ยวบินที่เข้าเงื่อนไข (ดูเงื่อนไขที่ seatoo.co)',
                    ),
                    style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: SeaColors.navy),
                  ),
                ),
              ],
            ),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton.icon(
                onPressed: onRefresh,
                icon: const Icon(Icons.refresh, size: 16),
                label: Text(t("I've paid · Refresh", 'ชำระแล้ว · รีเฟรช')),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// R-22 / A2 pay step: "Pay within 14:32 to keep your seats". Counts down from the server's `holdSecondsLeft`
/// with a monotonic [Stopwatch] (never the phone clock) and restarts whenever [syncKey] changes (a refetch).
/// At zero it calls [onExpired] once — the API then reports the booking as cancelled / payment_timeout.
class HoldCountdown extends StatefulWidget {
  const HoldCountdown({super.key, required this.secondsLeft, required this.syncKey, this.onExpired});
  final int secondsLeft;
  final Object syncKey;
  final Future<void> Function()? onExpired;

  @override
  State<HoldCountdown> createState() => _HoldCountdownState();
}

class _HoldCountdownState extends State<HoldCountdown> {
  final _watch = Stopwatch()..start();
  Timer? _timer;
  bool _expiredSent = false;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
  }

  @override
  void didUpdateWidget(covariant HoldCountdown old) {
    super.didUpdateWidget(old);
    if (old.secondsLeft != widget.secondsLeft || !identical(old.syncKey, widget.syncKey)) {
      _watch
        ..reset()
        ..start();
      _expiredSent = false;
    }
  }

  void _tick() {
    if (!mounted) return;
    setState(() {});
    final left = holdLeftFromServer(widget.secondsLeft, _watch.elapsed);
    if ((left?.expired ?? false) && !_expiredSent) {
      _expiredSent = true;
      widget.onExpired?.call();
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final left = holdLeftFromServer(widget.secondsLeft, _watch.elapsed)!;
    final color = left.expired ? seaTone('booking', 'pending_payment') : SeaColors.navy;
    return Padding(
      padding: const EdgeInsets.only(top: 6),
      child: Row(
        key: const Key('hold-countdown'),
        children: [
          Icon(Icons.timer_outlined, size: 16, color: color),
          const SizedBox(width: 6),
          Expanded(
            child: left.expired
                ? Text(
                    app.t(
                      'Your seat hold has ended. Refresh to see the latest status.',
                      'หมดเวลากันที่นั่งแล้ว กดรีเฟรชเพื่อดูสถานะล่าสุด',
                    ),
                    style: SeaType.style(SeaType.small, weight: FontWeight.w600, color: color),
                  )
                : Text.rich(
                    TextSpan(
                      children: [
                        TextSpan(text: app.t('Pay within ', 'ชำระเงินภายใน ')),
                        TextSpan(
                          text: left.text,
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontFeatures: [FontFeature.tabularFigures()],
                          ),
                        ),
                        TextSpan(text: app.t(' to keep your seats', ' เพื่อเก็บที่นั่งของคุณไว้')),
                      ],
                    ),
                    key: const Key('hold-countdown-text'),
                    style: SeaType.style(SeaType.small, color: color),
                  ),
          ),
        ],
      ),
    );
  }
}

class _Ticket extends StatelessWidget {
  const _Ticket({required this.view});
  final BookingView view;
  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final b = view.booking;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          Container(
            width: double.infinity,
            color: SeaColors.navy,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
            child: Row(
              children: [
                const Icon(Icons.confirmation_number_outlined, color: Colors.white, size: 17),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    t('SEATOO BOARDING PASS', 'บัตรโดยสาร SEATOO'),
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.4,
                    ),
                  ),
                ),
                Text(
                  'HDY → LIPE',
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.8),
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
            child: Column(
              children: [
                Text(
                  t(
                    'Show this QR to your driver and the SEATOO Host at Pak Bara',
                    'แสดง QR นี้ให้คนขับรถตู้และเจ้าหน้าที่ SEATOO ที่ท่าเรือปากบารา',
                  ),
                  style: SeaType.style(SeaType.small, weight: FontWeight.w700, color: SeaColors.navy),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(SeaRadius.md),
                    border: Border.all(color: SeaColors.hairline),
                  ),
                  child: QrImageView(
                    key: const Key('ticket-qr'),
                    data: b.code,
                    size: 196,
                    backgroundColor: Colors.white,
                  ),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    for (var i = 0; i < 24; i++)
                      Expanded(
                        child: Container(
                          height: 1.5,
                          margin: const EdgeInsets.symmetric(horizontal: 2),
                          color: SeaColors.hairline,
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      b.code,
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 2,
                        color: SeaColors.navy,
                      ),
                    ),
                    const SizedBox(width: 6),
                    IconButton(
                      tooltip: t('Copy code', 'คัดลอกรหัส'),
                      visualDensity: VisualDensity.compact,
                      onPressed: () {
                        hapticTap();
                        Clipboard.setData(ClipboardData(text: b.code));
                        showSnack(context, t('Copied ${b.code}', 'คัดลอกรหัส ${b.code} แล้ว'));
                      },
                      icon: const Icon(Icons.copy, size: 18, color: SeaColors.sea),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  '${b.flightCode} · ${t('Boat', 'เรือ')} ${view.effectiveBoat} · ${b.pax} ${t(b.pax == 1 ? 'traveller' : 'travellers', 'ท่าน')}',
                  style: SeaType.style(SeaType.small, weight: FontWeight.w600, color: SeaColors.muted),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _GuaranteeCard extends StatelessWidget {
  const _GuaranteeCard({required this.view});
  final BookingView view;
  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final g = view.guarantee!;
    final text = switch (g.status) {
      'at_risk' => t(
        'Your flight may be delayed. Our team is watching it and will update you on WhatsApp.',
        'เที่ยวบินของคุณอาจล่าช้า ทีมงานกำลังติดตามและจะแจ้งคุณทาง WhatsApp',
      ),
      'rebooked' => t(
        'We\'ve moved you to the ${g.newBoat ?? ''} boat${g.newBoatDate != null ? ' on ${prettyDate(g.newBoatDate!)}' : ''}.',
        'เราเลื่อนรอบเรือให้คุณแล้ว: ${g.newBoat ?? ''}${g.newBoatDate != null ? ' วันที่ ${prettyDate(g.newBoatDate!, thai: true)}' : ''}',
      ),
      'overnight_provided' => t(
        'We\'ve arranged one night near the pier${g.overnight != null ? ' at ${g.overnight}' : ''} and the morning boat${g.newBoat != null ? ' at ${g.newBoat}' : ''}${g.newBoatDate != null ? ' on ${prettyDate(g.newBoatDate!)}' : ''}.',
        'เราจัดที่พักใกล้ท่าเรือให้ 1 คืน${g.overnight != null ? ' ที่ ${g.overnight}' : ''} และเรือรอบเช้า${g.newBoat != null ? ' ${g.newBoat}' : ''}${g.newBoatDate != null ? ' วันที่ ${prettyDate(g.newBoatDate!, thai: true)}' : ''}',
      ),
      'force_majeure' => t(
        'Boats are suspended by the authorities. We\'ll rebook your van and boat for free; accommodation is paid by guests. Our team will contact you.',
        'มีประกาศงดเดินเรือ เราจะเลื่อนรอบรถ–เรือให้โดยไม่มีค่าใช้จ่าย ค่าที่พักผู้เดินทางชำระเอง ทีมงานจะติดต่อคุณ',
      ),
      'resolved' => t('This has been resolved.', 'เรื่องนี้ได้รับการดูแลเรียบร้อยแล้ว'),
      _ => t('Your flight is on track.', 'เที่ยวบินของคุณเป็นไปตามกำหนด'),
    };
    return Card(
      key: const Key('guarantee'),
      color: SeaColors.seaLight,
      child: ListTile(
        leading: const Icon(Icons.verified_user, color: SeaColors.sea),
        title: Row(
          children: [
            Flexible(
              child: Text(
                seaLabel('guarantee.name', thai: app.thai),
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
            if (seaLabel('guarantee.${g.status}', thai: app.thai) case final word
                when word != 'guarantee.${g.status}') ...[
              const SizedBox(width: SeaSpace.sm),
              Pill(word, color: seaTone('guarantee', g.status)),
            ],
          ],
        ),
        subtitle: Text(text),
      ),
    );
  }
}

class _Timeline extends StatelessWidget {
  const _Timeline({required this.view});
  final BookingView view;
  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final ci = view.booking.checkIn;
    final dStatus = view.booking.dispatch?.status;
    final airportDone =
        ci[CheckInPoint.airport] != null ||
        dStatus == 'picked_up' ||
        dStatus == 'arrived_pier' ||
        view.booking.guestMetDriverAt != null;
    final pierDone = ci[CheckInPoint.pier] != null || dStatus == 'arrived_pier';
    final beachDone = ci[CheckInPoint.beach] != null || view.booking.status == 'completed';
    final steps = [
      (
        CheckInPoint.airport,
        Icons.flight_land,
        airportDone,
        t('Picked up at HDY Gate 4', 'รับที่สนามบินหาดใหญ่ Gate 4'),
        t('Van to Pak Bara', 'รถตู้ไปท่าเรือปากบารา'),
      ),
      (
        CheckInPoint.pier,
        Icons.anchor,
        pierDone,
        t(
          'Check in with the SEATOO Host at Pak Bara (Counter B)',
          'เช็กอินกับเจ้าหน้าที่ SEATOO ที่ท่าเรือปากบารา (Counter B)',
        ),
        t('Speedboat at ${view.effectiveBoat}', 'สปีดโบ๊ทรอบ ${view.effectiveBoat}'),
      ),
      (
        CheckInPoint.beach,
        Icons.beach_access,
        beachDone,
        t('Landed on Koh Lipe', 'ถึงเกาะหลีเป๊ะ'),
        // R-24: only partner resorts get the 15-min alert — say it only when booked through one.
        view.booking.resortSlug != null
            ? t(
                'Longtail included · Your resort is told 15 min before you arrive',
                'รวมเรือหางยาว · แจ้งรีสอร์ตของคุณล่วงหน้า 15 นาที',
              )
            : t('Longtail included', 'รวมเรือหางยาว'),
      ),
    ];
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(t('Your journey', 'การเดินทางของคุณ'), style: const TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            for (final (point, icon, done, title, sub) in steps)
              ListTile(
                key: Key('step-${point.name}'),
                contentPadding: EdgeInsets.zero,
                leading: CircleAvatar(
                  backgroundColor: done ? SeaColors.ok : SeaColors.muted.withValues(alpha: 0.15),
                  foregroundColor: done ? Colors.white : SeaColors.navy,
                  child: Icon(done ? Icons.check : icon, size: 20),
                ),
                title: Text(title, style: TextStyle(fontWeight: done ? FontWeight.w700 : FontWeight.w500)),
                subtitle: Text(
                  ci[point] != null
                      ? '${seaLabel('checkin.${point.name}', thai: app.thai)} ${hhmm(ci[point]!.at)} · ${ci[point]!.by}'
                      : done
                      ? seaLabel('checkin.${point.name}', thai: app.thai)
                      : sub,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _Details extends StatelessWidget {
  const _Details({required this.booking});
  final GuestBooking booking;
  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final b = booking;
    Widget row(String k, String v) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(k, style: const TextStyle(color: SeaColors.muted)),
          ),
          Expanded(child: Text(v)),
        ],
      ),
    );
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(t('Booking details', 'รายละเอียดการจอง'), style: const TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            row(t('Travellers', 'ผู้เดินทาง'), b.passengers.map((p) => '${p.fullName} (${p.idNumber})').join('\n')),
            if (b.roomNumber != null) row(t('Stay / Room', 'ที่พัก / ห้องพัก'), b.roomNumber!),
            row(
              t('Return', 'ขากลับ'),
              '${prettyDate(b.returnDate, thai: app.thai)} · ${b.returnBoat != null ? t('${b.returnBoat} boat', 'เรือ ${b.returnBoat}') : t('choose boat above', 'เลือกรอบเรือด้านบน')}',
            ),
            row(
              b.isConfirmed ? t('Paid', 'ชำระแล้ว') : t('Price', 'ราคา'),
              '${baht(b.total)} (${b.pax} × ${baht(b.pricePerPerson)})',
            ),
            row(
              t('Pay on site', 'ชำระหน้างาน'),
              '${baht(b.parkFeeDueOnSite)} ${t('Tarutao park fee', 'ค่าอุทยานตะรุเตา')}',
            ),
          ],
        ),
      ),
    );
  }
}

/// Visual meeting-point guide + 1-tap Maps links for HDY Gate 4 and Pak Bara Pier Counter B.
class _WayfindingCard extends StatelessWidget {
  const _WayfindingCard();

  Future<void> _openMaps(BuildContext context, String query) async {
    hapticTap();
    final app = AppScope.of(context);
    final url = Uri.parse('https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(query)}');
    var ok = false;
    try {
      ok = await launchUrl(url, mode: LaunchMode.externalApplication);
    } catch (_) {}
    if (!ok && context.mounted) {
      showSnack(context, app.t('Couldn’t open Maps.', 'เปิดแผนที่ไม่ได้'), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    Widget spot({
      required IconData icon,
      required String title,
      required String badge,
      required String directions,
      required String mapQuery,
      required String mapLabel,
    }) => Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: SeaColors.background,
        borderRadius: BorderRadius.circular(SeaRadius.md),
        border: Border.all(color: SeaColors.hairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: SeaColors.sea),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  title,
                  style: SeaType.style(SeaType.small, weight: FontWeight.w800, color: SeaColors.navy),
                ),
              ),
              Pill(badge, color: SeaColors.sea),
            ],
          ),
          const SizedBox(height: 6),
          Text(directions, style: SeaType.style(SeaType.caption, color: SeaColors.ink)),
          const SizedBox(height: 8),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(minimumSize: const Size(44, 36)),
            onPressed: () => _openMaps(context, mapQuery),
            icon: const Icon(Icons.map_outlined, size: 16),
            label: Text(mapLabel),
          ),
        ],
      ),
    );

    return Card(
      key: const Key('wayfinding-card'),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.place_outlined, size: 19, color: SeaColors.navy),
                const SizedBox(width: 8),
                Text(
                  t('Meeting points & maps', 'จุดนัดพบและแผนที่เดินทาง'),
                  style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                ),
              ],
            ),
            const SizedBox(height: 10),
            spot(
              icon: Icons.flight_land,
              title: t('Hat Yai Airport (HDY) · Gate 4', 'สนามบินหาดใหญ่ (HDY) · ประตู 4'),
              badge: t('Stop 1', 'จุดที่ 1'),
              directions: t(
                'Collect your bags, walk out of the domestic arrivals hall and turn right to Exit Gate 4. Your driver holds a SEATOO sign by the outer curb.',
                'รับกระเป๋าแล้วเดินออกโถงผู้โดยสารขาเข้า เลี้ยวขวาไปทางประตู 4 (Gate 4) คนขับจะถือป้าย SEATOO สีกรมท่ารอรับริมถนนด้านนอก',
              ),
              mapQuery: 'Hat Yai International Airport',
              mapLabel: t('Open HDY Airport in Maps', 'เปิดแผนที่สนามบินหาดใหญ่'),
            ),
            const SizedBox(height: 10),
            spot(
              icon: Icons.anchor,
              title: t('Pak Bara Pier · SEATOO Counter B', 'ท่าเรือปากบารา · SEATOO Counter B'),
              badge: t('Stop 2', 'จุดที่ 2'),
              directions: t(
                'Your van stops in front of the Pak Bara terminal. Meet the SEATOO Host at Counter B on the right and show your QR code to check in.',
                'รถตู้จะจอดส่งหน้าอาคารท่าเรือปากบารา พบเจ้าหน้าที่ SEATOO ที่ Counter B ด้านขวา แล้วแสดง QR เพื่อเช็กอิน',
              ),
              mapQuery: 'Pak Bara Pier Satun',
              mapLabel: t('Open Pak Bara Pier in Maps', 'เปิดแผนที่ท่าเรือปากบารา'),
            ),
          ],
        ),
      ),
    );
  }
}
