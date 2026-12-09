import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:seatoo_app/packages_catalog.dart';

/// Slug an island name the way our photo files are named: "Koh Phi Phi" -> "phi-phi".
String _slug(String nameEn) => nameEn.toLowerCase().replaceFirst(RegExp(r'^koh\s+'), '').replaceAll(' ', '-');

void main() {
  test('every island photo really shows that island; otherwise the neutral visual (null asset)', () {
    for (final d in seatooIslandsRoadmap) {
      for (final asset in [d.heroAsset, d.cardAsset]) {
        if (asset == null) continue;
        expect(asset, contains(_slug(d.nameEn)), reason: '${d.routeId} uses another island\'s photo: $asset');
        expect(File(asset).existsSync(), isTrue, reason: '$asset is not bundled');
      }
    }
  });

  test('Koh Chang, Koh Phangan and Koh Kood have no own photo, so they use the neutral visual', () {
    for (final id in ['chang', 'phangan', 'kood']) {
      final d = seatooIslandsRoadmap.firstWhere((d) => d.routeId == id);
      expect(d.heroAsset, isNull, reason: id);
      expect(d.cardAsset, isNull, reason: id);
    }
  });

  test('Koh Chang is info-only (no waitlist); other non-live islands take the waitlist', () {
    final chang = seatooIslandsRoadmap.firstWhere((d) => d.routeId == 'chang');
    expect(chang.status, 'info');
    expect(chang.isInfoOnly, isTrue);
    expect(chang.takesWaitlist, isFalse);
    expect(chang.live, isFalse);
    for (final d in seatooIslandsRoadmap.where((d) => !d.live && d.routeId != 'chang')) {
      expect(d.takesWaitlist, isTrue, reason: d.routeId);
      expect(d.isInfoOnly, isFalse, reason: d.routeId);
    }
  });
}
