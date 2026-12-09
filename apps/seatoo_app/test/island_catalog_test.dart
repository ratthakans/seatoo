import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_app/packages_catalog.dart';
import 'package:seatoo_app/ticket_rules.dart';
import 'package:seatoo_tokens/seatoo_tokens.dart';

import 'flows/fake_api.dart';

/// Every route id the website knows (`packages/domain/src/routes.ts`).
const _allRouteIds = ['lipe', 'chang', 'phangan', 'tao', 'kood', 'mak', 'phiphi', 'yaonoi'];

/// Slug an island id the way our photo files are named.
const _photoSlug = {'lipe': 'lipe', 'tao': 'koh-tao', 'phiphi': 'phi-phi'};

IslandRoute _route(String id, String status, {String region = 'andaman'}) =>
    IslandRoute.fromJson(routeJson(id, en: id, th: id, status: status, region: region, offer: lipeOfferJson()));

GuestBooking _booking({String status = 'confirmed', String? cancelReason, Map<String, Object?>? payment}) =>
    GuestBooking.fromJson({...bookingJson('ST-1', status: status, cancelReason: cancelReason), 'payment': ?payment});

void main() {
  group('W6 island extras (only what the API does not send)', () {
    test('every island photo really shows that island and is bundled; the rest get the sea gradient', () {
      for (final id in _allRouteIds) {
        for (final asset in [islandHeroAsset(id), islandCardAsset(id)]) {
          if (asset == null) continue;
          expect(asset, contains(_photoSlug[id]!), reason: '$id uses another island\'s photo: $asset');
          expect(File(asset).existsSync(), isTrue, reason: '$asset is not bundled');
        }
      }
      for (final id in ['chang', 'phangan', 'kood', 'mak', 'yaonoi']) {
        expect(islandHeroAsset(id), isNull, reason: id);
        expect(islandCardAsset(id), isNull, reason: id);
      }
    });

    test('no status, price or name is kept locally — status comes from IslandRoute', () {
      final src = File('lib/packages_catalog.dart').readAsStringSync();
      for (final s in [
        "status: 'live'",
        "status: 'soon'",
        "status: 'info'",
        '3,400',
        '3400',
        'Seamless',
        // W6-API: airport names, seasons, times, park name and the room cap come from the API.
        'Hat Yai',
        'HDY',
        'Tarutao',
        '1,500',
        '1500',
        'vanMin: 1',
        "'Feb–Sep'",
      ]) {
        expect(src.contains(s), isFalse, reason: s);
      }
      // The same island id reads live / soon / info purely from what the API says.
      for (final status in ['live', 'soon', 'info']) {
        final r = _route('lipe', status);
        expect(r.isLive, status == 'live');
        expect(r.takesWaitlist, status == 'soon');
        expect(r.isInfoOnly, status == 'info');
        expect(
          liveOfferOf(r) != null,
          status == 'live',
          reason: 'offer (price, times, park fee) only for a live island',
        );
      }
    });

    test('orderedRoutes: live → soon → info, API order inside a group', () {
      final routes = routesJson().map(IslandRoute.fromJson).toList();
      expect(orderedRoutes(routes).map((r) => r.id), ['lipe', 'tao', 'kood', 'phiphi', 'chang']);
    });

    test('airports, sea and best season read like the website', () {
      final tao = IslandRoute.fromJson(routesJson().firstWhere((r) => r['id'] == 'tao'));
      expect(airportNames(tao, thai: false), 'Chumphon (CJM) / Samui (USM)');
      expect(airportNames(tao, thai: true), 'ชุมพร (CJM) / สมุย (USM)');
      expect(regionName('gulf', thai: false), 'Gulf of Thailand');
      // Best season from the API's highSeasonMonths — the website's bestSeason() range logic.
      expect(bestSeason(const [1, 2, 3, 4, 11, 12], thai: false), 'Nov–Apr');
      expect(bestSeason(const [1, 2, 3, 4, 11, 12], thai: true), 'พ.ย.–เม.ย.');
      expect(bestSeason(const [2, 3, 4, 5, 6, 7, 8, 9], thai: false), 'Feb–Sep');
      expect(bestSeason(const [12, 1], thai: false), 'Dec–Jan');
      expect(bestSeason(const [7], thai: true), 'ก.ค.');
      expect(bestSeason(List.generate(12, (i) => i + 1), thai: false), 'All year');
      expect(bestSeason(List.generate(12, (i) => i + 1), thai: true), 'ทั้งปี');
      expect(bestSeason(const [], thai: false), '');
      expect(tao.highSeasonMonths, [2, 3, 4, 5, 6, 7, 8, 9]);
      expect(durationText(105, thai: false), '~1 h 45 min');
      expect(durationText(75, thai: true), '~1 ชม. 15 นาที');
      expect(durationText(60, thai: false), '~1 h');
    });

    test('splitTrips: bookable first, then 3 on-request, the rest behind "See all"', () {
      final items = [
        for (var i = 0; i < 5; i++) CatalogItem.fromJson(catalogItemJson('trip-$i')),
        CatalogItem.fromJson(coreTransferJson()),
      ];
      final s = splitTrips(items);
      expect(s.bookable.map((i) => i.slug), ['hdy-lipe-roundtrip']);
      expect(s.first.map((i) => i.slug), ['trip-0', 'trip-1', 'trip-2']);
      expect(s.more.map((i) => i.slug), ['trip-3', 'trip-4']);
      expect(bookableTransfer(items, 'lipe')?.slug, 'hdy-lipe-roundtrip');
      expect(bookableTransfer(items.take(5).toList(), 'lipe'), isNull);
    });
  });

  group('A2 ticket rules (same words as the website ticket-rules.ts)', () {
    test('too_late_today refund: cancelled, full refund with the amount (EN + TH)', () {
      final b = _booking(
        status: 'cancelled',
        cancelReason: 'too_late_today',
        payment: {'refundDue': true, 'refundReason': 'too_late_today', 'refundDueThb': 6800},
      );
      final en = ticketNotice(b, thai: false)!;
      expect(en.kind, 'too_late_today');
      expect(en.title, 'This booking was cancelled');
      expect(en.body, 'This booking was cancelled (too late to arrange today\'s van). We\'ll refund ฿6,800 in full.');
      expect(en.color, seaTone('booking', 'cancelled'));
      final th = ticketNotice(b, thai: true)!;
      expect(
        th.body,
        'การจองนี้ถูกยกเลิก (ชำระเงินช้าเกินกว่าจะจัดรถตู้ของวันนี้ได้ทัน) เราจะคืนเงิน ฿6,800 ให้คุณเต็มจำนวน',
      );
    });

    test('late_paid, duplicate, unknown reason, cancelled too late without refund, nothing', () {
      expect(
        ticketNotice(_booking(payment: {'refundDue': true, 'refundReason': 'late_paid'}), thai: false)!.body,
        'This booking was cancelled (paid after the hold ended). We\'ll refund you in full.',
      );
      final dup = ticketNotice(
        _booking(payment: {'refundDue': true, 'refundReason': 'duplicate', 'refundDueThb': 3400}),
        thai: false,
      )!;
      expect(dup.kind, 'duplicate');
      expect(dup.body, 'You paid twice — your trip is still on. We\'ll refund ฿3,400.');
      expect(dup.color, seaTone('booking', 'pending_payment'));
      expect(ticketNotice(_booking(payment: {'refundDue': true}), thai: false)!.kind, 'refund_due');
      expect(
        ticketNotice(_booking(status: 'cancelled', cancelReason: 'too_late_today'), thai: false)!.kind,
        'cancelled_too_late',
      );
      expect(ticketNotice(_booking(), thai: false), isNull);
      expect(ticketNotice(_booking(status: 'cancelled', cancelReason: 'payment_timeout'), thai: false), isNull);
    });

    test('pay errors use the shared token words; pay_in_progress waits, owner_only hints sign-in', () {
      for (final thai in [false, true]) {
        for (final code in ['owner_only', 'pay_in_progress', 'previous_checkout_open']) {
          final v = payErrorView(code, thai: thai);
          expect(v.text, seaErrorText(code, thai: thai));
          expect(v.text, isNot(seaErrorText('unknown', thai: thai)), reason: '$code has its own token');
        }
      }
      expect(payErrorView('pay_in_progress', thai: false).retryAfter, payRetry);
      expect(payErrorView('owner_only', thai: false).signInHint, isTrue);
      expect(payErrorView('owner_only', thai: false).retryAfter, Duration.zero);
    });

    test('gate feedback: needs_help never needs a phone; met_driver needs the key or a typed phone', () {
      expect(gateFeedbackProof('needs_help'), (guestKey: null, phone: null));
      expect(gateFeedbackProof('needs_help', guestKey: 'gk'), (guestKey: 'gk', phone: null));
      expect(gateFeedbackProof('met_driver'), isNull);
      expect(gateFeedbackProof('met_driver', phone: '  +66 81 '), (guestKey: null, phone: '+66 81'));
      expect(gateFeedbackProof('met_driver', guestKey: 'gk', phone: '+66'), (guestKey: 'gk', phone: null));
    });

    test('hold countdown counts down from holdSecondsLeft with elapsed time, not the clock', () {
      expect(holdLeftFromServer(null, Duration.zero), isNull);
      expect(holdLeftFromServer(900, Duration.zero), (expired: false, text: '15:00'));
      expect(holdLeftFromServer(900, const Duration(seconds: 28, milliseconds: 400)), (expired: false, text: '14:32'));
      expect(holdLeftFromServer(3725, Duration.zero), (expired: false, text: '1:02:05'));
      expect(holdLeftFromServer(5, const Duration(seconds: 5)), (expired: true, text: '0:00'));
      expect(holdLeftFromServer(0, Duration.zero)!.expired, isTrue);
    });

    test('masked phone is recognised', () {
      expect(
        looksMasked(
          GuestBooking.fromJson({
            ...bookingJson('ST-1'),
            'contact': {'name': 'A', 'phone': '•••• 78'},
          }),
        ),
        isTrue,
      );
      expect(looksMasked(_booking()), isFalse);
    });
  });
}
