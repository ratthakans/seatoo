import 'package:seatoo_tokens/seatoo_tokens.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('labels exist in both languages', () {
    expect(seaLabel('booking.confirmed', thai: false), 'Confirmed');
    expect(seaLabel('booking.confirmed', thai: true), 'ยืนยันแล้ว');
    expect(seaLabel('no.such.key', thai: true), 'no.such.key');
  });

  test('error codes fall back to a generic message', () {
    expect(seaErrorText('invalid_otp', thai: false), 'Incorrect code.');
    expect(seaErrorText('brand_new_code', thai: false), seaLabel('error.unknown', thai: false));
  });

  test('status tones match the website', () {
    expect(seaTone('booking', 'confirmed'), SeaColors.ok);
    expect(seaTone('guarantee', 'at_risk'), SeaColors.warn);
    expect(seaTone('guarantee', 'unknown'), SeaColors.muted);
  });

  test('type scale and brand fonts (D-5)', () {
    final s = SeaType.style(SeaType.body);
    expect(s.fontSize, 16);
    expect(s.height, 1.5);
    expect(s.fontFamily, 'packages/seatoo_tokens/PlusJakartaSans');
    expect(s.fontFamilyFallback, ['packages/seatoo_tokens/IBMPlexSansThai']);
    expect(SeaType.style(SeaType.h1, serif: true).fontFamily, 'packages/seatoo_tokens/InstrumentSerif');
  });
}
