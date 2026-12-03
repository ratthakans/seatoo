import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:seatoo_partner/ui.dart';

void main() {
  test('bangkokToday uses UTC+7 regardless of device timezone', () {
    // 2026-12-03 18:30 UTC is already 2026-12-04 in Bangkok
    expect(bangkokToday(DateTime.utc(2026, 12, 3, 18, 30)), '2026-12-04');
    expect(bangkokToday(DateTime.utc(2026, 12, 3, 16, 59)), '2026-12-03');
  });

  test('addDaysIso crosses month and year boundaries', () {
    expect(addDaysIso('2026-12-31', 1), '2027-01-01');
    expect(addDaysIso('2027-03-01', -1), '2027-02-28');
  });

  test('status labels and tones come from design tokens', () {
    expect(guaranteeLabel('rebooked'), 'เลื่อนรอบแล้ว');
    expect(guaranteeTone('at_risk'), SeaColors.warn);
  });

  test('theme uses the brand fonts from design tokens (D-5)', () {
    final theme = seatooTheme();
    expect(theme.textTheme.bodyMedium?.fontFamily, SeaFonts.themeFamily);
    expect(theme.textTheme.titleLarge?.fontFamilyFallback, SeaFonts.themeFallback);
    expect(SeaType.style(SeaType.caption).fontSize, 12);
  });

  test('client used by the app reports network errors as isNetwork', () async {
    final api = SeatooApi(baseUrl: 'http://x', httpClient: MockClient((_) async => throw http.ClientException('x')));
    expect(() => api.me(), throwsA(isA<ApiException>().having((e) => e.isNetwork, 'isNetwork', true)));
  });
}
