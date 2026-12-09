import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import 'ui.dart';

/// W6 / A2: what the trip screen shows and sends — the same words as the website `ticket-rules.ts`.
/// No business rules: the API decides who may do what (`needs_help` with the code alone on the trip day,
/// `met_driver` / return boat with proof) and what is refunded. These helpers only pick the words and the body.

/// The masked (public) view hides the contact phone as `•••• 78`.
bool looksMasked(GuestBooking b) => b.contactPhone.contains('•');

/// Refund / cancellation card at the top of the trip (A2), from `payment.refundReason` + `refundDueThb`
/// and `cancelReason: too_late_today`.
class TicketNotice {
  const TicketNotice({required this.kind, required this.title, required this.body, required this.color});

  /// `duplicate` · `late_paid` · `too_late_today` · `refund_due` · `cancelled_too_late`.
  final String kind;
  final String title;
  final String body;

  /// Colour from the design tokens (`seaTone`) — never a hard-coded amber.
  final Color color;
}

TicketNotice? ticketNotice(GuestBooking b, {required bool thai}) {
  String t(String en, String th) => thai ? th : en;
  final cancelled = seaTone('booking', 'cancelled');
  if (b.refundDue) {
    final amount = (b.refundDueThb ?? 0) > 0 ? baht(b.refundDueThb!) : '';
    if (b.refundReason == 'duplicate') {
      return TicketNotice(
        kind: 'duplicate',
        // the trip is still on: a warning, not an error
        color: seaTone('booking', 'pending_payment'),
        title: t('You paid twice', 'คุณชำระเงินซ้ำ 2 ครั้ง'),
        body: amount.isNotEmpty
            ? t(
                'You paid twice — your trip is still on. We\'ll refund $amount.',
                'คุณชำระเงินซ้ำ 2 ครั้ง ทริปของคุณยังอยู่ตามเดิม เราจะคืนเงิน $amount ให้คุณ',
              )
            : t(
                'You paid twice — your trip is still on. We\'ll refund the extra payment.',
                'คุณชำระเงินซ้ำ 2 ครั้ง ทริปของคุณยังอยู่ตามเดิม เราจะคืนเงินส่วนที่ซ้ำให้คุณ',
              ),
      );
    }
    if (b.refundReason == 'late_paid' || b.refundReason == 'too_late_today') {
      final why = b.refundReason == 'late_paid'
          ? t('paid after the hold ended', 'ชำระเงินหลังหมดเวลากันที่นั่ง')
          : t('too late to arrange today\'s van', 'ชำระเงินช้าเกินกว่าจะจัดรถตู้ของวันนี้ได้ทัน');
      return TicketNotice(
        kind: b.refundReason!,
        color: cancelled,
        title: t('This booking was cancelled', 'การจองนี้ถูกยกเลิก'),
        body: amount.isNotEmpty
            ? t(
                'This booking was cancelled ($why). We\'ll refund $amount in full.',
                'การจองนี้ถูกยกเลิก ($why) เราจะคืนเงิน $amount ให้คุณเต็มจำนวน',
              )
            : t(
                'This booking was cancelled ($why). We\'ll refund you in full.',
                'การจองนี้ถูกยกเลิก ($why) เราจะคืนเงินให้คุณเต็มจำนวน',
              ),
      );
    }
    return TicketNotice(
      kind: 'refund_due',
      color: seaTone('booking', 'pending_payment'),
      title: t('A refund is on its way', 'เรากำลังคืนเงินให้คุณ'),
      body: t(
        'We owe you money back for this booking. The SEATOO team will contact you about the refund — you don\'t need to do anything.',
        'การจองนี้มียอดเงินที่เราต้องคืนให้คุณ ทีม SEATOO จะติดต่อคุณเรื่องการคืนเงิน ไม่ต้องทำอะไรเพิ่ม',
      ),
    );
  }
  if (b.status == 'cancelled' && b.cancelReason == 'too_late_today') {
    return TicketNotice(
      kind: 'cancelled_too_late',
      color: cancelled,
      title: t('This booking was cancelled', 'การจองนี้ถูกยกเลิก'),
      body: t(
        'It was paid too late to arrange today\'s van. See the refund status below.',
        'ชำระเงินช้าเกินกว่าจะจัดรถตู้ของวันนี้ได้ทัน ดูสถานะการคืนเงินได้ด้านล่าง',
      ),
    );
  }
  return null;
}

/// How long pay buttons stay disabled after `pay_in_progress` before the guest may try again.
const payRetry = Duration(seconds: 3);

/// Pay error → the shared words, whether to show "sign in / open your link", and how long to wait.
({String text, bool signInHint, Duration retryAfter}) payErrorView(String code, {required bool thai}) => (
  text: seaErrorText(code, thai: thai),
  signInHint: code == 'owner_only',
  retryAfter: code == 'pay_in_progress' ? payRetry : Duration.zero,
);

/// Proof for `POST /bookings/{code}/gate-feedback`.
/// - `needs_help` ("can't find my driver"): the key when we have it, otherwise nothing — never ask for a phone.
/// - `met_driver`: the key, or the phone the guest typed. `null` = we have neither, ask for the phone.
({String? guestKey, String? phone})? gateFeedbackProof(String feedback, {String? guestKey, String? phone}) {
  if (guestKey != null) return (guestKey: guestKey, phone: null);
  if (feedback == 'needs_help') return (guestKey: null, phone: null);
  final p = phone?.trim();
  return (p == null || p.isEmpty) ? null : (guestKey: null, phone: p);
}

/// A2: time left on the seat hold from the server's `holdSecondsLeft` minus the time since we received it
/// (measured with a monotonic [Stopwatch]). The phone's wall clock is never used. Display only — the API
/// decides when the hold lapses. Null when the server sent no `holdSecondsLeft`.
({bool expired, String text})? holdLeftFromServer(int? secondsLeft, Duration elapsed) {
  if (secondsLeft == null) return null;
  final left = secondsLeft - elapsed.inMilliseconds / 1000;
  if (left <= 0) return (expired: true, text: '0:00');
  final total = left.ceil();
  final h = total ~/ 3600;
  final m = (total % 3600) ~/ 60;
  final s = total % 60;
  String pad(int n) => n.toString().padLeft(2, '0');
  return (expired: false, text: h > 0 ? '$h:${pad(m)}:${pad(s)}' : '$m:${pad(s)}');
}
