import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_state.dart';
import '../ui.dart';

/// Book: date + flight → live eligibility/seats → travellers → create booking.
/// Every decision (eligibility, quota, price, boat, cutoff) comes from the server.
/// Pops with the new booking code; payment then happens on the web booking page.
class BookScreen extends StatefulWidget {
  const BookScreen({super.key});
  @override
  State<BookScreen> createState() => _BookScreenState();
}

class _Traveller {
  final name = TextEditingController();
  final id = TextEditingController();
  String nationality = 'INTL';
  void dispose() {
    name.dispose();
    id.dispose();
  }
}

class _BookScreenState extends State<BookScreen> {
  late String _date = addDaysIso(bangkokToday(), 1);
  late String _returnDate = addDaysIso(_date, 3);
  final _flight = TextEditingController();
  List<KnownFlight> _known = [];
  FlightAvailability? _avail;
  Quote? _quote;
  int _pax = 2;
  final List<_Traveller> _travellers = [_Traveller(), _Traveller()];
  final _contactName = TextEditingController();
  final _phone = TextEditingController();
  final _whatsapp = TextEditingController();
  final _email = TextEditingController();
  bool _pdpa = false;
  bool _busy = false;
  String? _error;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_known.isEmpty) {
      AppScope.of(context).api
          .knownFlights()
          .then((f) {
            if (mounted) setState(() => _known = f);
          })
          .catchError((_) {});
    }
  }

  @override
  void dispose() {
    for (final c in [_flight, _contactName, _phone, _whatsapp, _email]) {
      c.dispose();
    }
    for (final t in _travellers) {
      t.dispose();
    }
    super.dispose();
  }

  Future<void> _check() async {
    final app = AppScope.of(context);
    final code = _flight.text.trim().toUpperCase().replaceAll(' ', '');
    if (code.isEmpty) return;
    setState(() {
      _busy = true;
      _error = null;
      _avail = null;
    });
    try {
      final a = await app.api.availability(code, _date);
      Quote? q;
      if (a.eligibility.eligible && a.seatsLeft > 0) {
        _pax = _pax.clamp(1, a.seatsLeft.clamp(1, 6));
        q = await app.api.quote(_pax);
      }
      setState(() {
        _avail = a;
        _quote = q;
        _syncTravellers();
      });
    } on ApiException catch (e) {
      setState(() => _error = errorText(e, app));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _syncTravellers() {
    while (_travellers.length < _pax) {
      _travellers.add(_Traveller());
    }
    while (_travellers.length > _pax) {
      _travellers.removeLast().dispose();
    }
  }

  Future<void> _setPax(int n) async {
    final app = AppScope.of(context);
    setState(() {
      _pax = n;
      _syncTravellers();
    });
    try {
      final q = await app.api.quote(n);
      if (mounted) setState(() => _quote = q);
    } catch (_) {}
  }

  Future<void> _submit() async {
    final app = AppScope.of(context);
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final b = await app.api.createBooking(
        flightCode: _avail!.eligibility.flightCode,
        date: _date,
        returnDate: _returnDate,
        contactName: _contactName.text.trim(),
        contactPhone: _phone.text.trim(),
        whatsapp: _whatsapp.text.trim(),
        email: _email.text.trim(),
        passengers: [
          for (final t in _travellers)
            NewPassenger(t.name.text.trim(), t.id.text.trim(), t.nationality),
        ],
        pdpaAccepted: _pdpa,
      );
      await app.rememberCode(b.code);
      if (mounted) Navigator.of(context).pop(b.code);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = errorText(e, app));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _pickDate({required bool outbound}) async {
    final first = DateTime.parse(
      '${outbound ? bangkokToday() : addDaysIso(_date, 1)}T00:00:00',
    );
    final current = DateTime.parse(
      '${outbound ? _date : _returnDate}T00:00:00',
    );
    final picked = await showDatePicker(
      context: context,
      initialDate: current.isBefore(first) ? first : current,
      firstDate: first,
      lastDate: first.add(const Duration(days: 365)),
    );
    if (picked == null) return;
    setState(() {
      if (outbound) {
        _date = isoOf(picked);
        if (_returnDate.compareTo(_date) <= 0) {
          _returnDate = addDaysIso(_date, 3);
        }
        _avail = null;
      } else {
        _returnDate = isoOf(picked);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final a = _avail;
    final ok = a != null && a.eligibility.eligible && a.seatsLeft > 0;

    return Scaffold(
      appBar: AppBar(title: Text(t('Book your transfer', 'จองการเดินทาง'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        children: [
          Text(
            t(
              '1 · Your flight into Hat Yai (HDY)',
              '1 · ไฟลท์ที่บินเข้าหาดใหญ่ (HDY)',
            ),
            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
          ),
          const SizedBox(height: 8),
          OutlinedButton.icon(
            key: const Key('date'),
            onPressed: () => _pickDate(outbound: true),
            icon: const Icon(Icons.event),
            label: Text(
              '${t('Arrival date', 'วันที่ลงจอด')}: ${prettyDate(_date, thai: app.thai)}',
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: TextField(
                  key: const Key('flight'),
                  controller: _flight,
                  textCapitalization: TextCapitalization.characters,
                  decoration: InputDecoration(
                    labelText: t('Flight number', 'เลขไฟลท์'),
                    hintText: 'FD3102',
                    prefixIcon: const Icon(Icons.flight_land),
                  ),
                  onSubmitted: (_) => _check(),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(
                key: const Key('check'),
                onPressed: _busy ? null : _check,
                child: Text(t('Check', 'ตรวจ')),
              ),
            ],
          ),
          if (_known.isNotEmpty) ...[
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final f in _known.where((f) => f.eligibility.eligible))
                  ActionChip(
                    avatar: const Icon(
                      Icons.check_circle,
                      size: 16,
                      color: SeaColors.ok,
                    ),
                    label: Text('${f.code} · ${f.arrive}'),
                    onPressed: () {
                      _flight.text = f.code;
                      _check();
                    },
                  ),
              ],
            ),
            Text(
              t(
                'Eligible morning flights (land by the guaranteed cutoff)',
                'ไฟลท์เช้าที่เข้าเงื่อนไข (ลงจอดทันเวลาตัดรับ)',
              ),
              style: const TextStyle(color: SeaColors.muted, fontSize: 12),
            ),
          ],
          if (a != null) ...[
            const SizedBox(height: 12),
            _AvailabilityCard(a: a),
          ],
          if (ok && _quote != null) ...[
            const SizedBox(height: 20),
            Text(
              t('2 · Travellers', '2 · ผู้เดินทาง'),
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                IconButton.filledTonal(
                  onPressed: _pax > 1 ? () => _setPax(_pax - 1) : null,
                  icon: const Icon(Icons.remove),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Text(
                    '$_pax',
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                IconButton.filledTonal(
                  onPressed: _pax < a.seatsLeft.clamp(1, 6)
                      ? () => _setPax(_pax + 1)
                      : null,
                  icon: const Icon(Icons.add),
                ),
                const Spacer(),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      baht(_quote!.total),
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w800,
                        color: SeaColors.navy,
                      ),
                    ),
                    Text(
                      '${baht(_quote!.pricePerPerson)} × $_pax · ${t('round trip', 'ไป–กลับ')}',
                      style: const TextStyle(
                        color: SeaColors.muted,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            for (final (i, tr) in _travellers.indexed) ...[
              const SizedBox(height: 10),
              Text(
                '${t('Traveller', 'ผู้เดินทาง')} ${i + 1}',
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 6),
              TextField(
                key: Key('name-$i'),
                controller: tr.name,
                textCapitalization: TextCapitalization.words,
                decoration: InputDecoration(
                  labelText: t(
                    'Full name as in passport',
                    'ชื่อ-นามสกุลตามบัตร',
                  ),
                ),
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      key: Key('id-$i'),
                      controller: tr.id,
                      decoration: InputDecoration(
                        labelText: t(
                          'Passport / ID number',
                          'เลขพาสปอร์ต / บัตรประชาชน',
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  SegmentedButton<String>(
                    segments: [
                      ButtonSegment(
                        value: 'INTL',
                        label: Text(t('Intl', 'ต่างชาติ')),
                      ),
                      ButtonSegment(value: 'TH', label: Text(t('Thai', 'ไทย'))),
                    ],
                    selected: {tr.nationality},
                    showSelectedIcon: false,
                    onSelectionChanged: (s) =>
                        setState(() => tr.nationality = s.first),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 20),
            Text(
              t('3 · Contact & return', '3 · ข้อมูลติดต่อและขากลับ'),
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
            ),
            const SizedBox(height: 8),
            TextField(
              key: const Key('contact-name'),
              controller: _contactName,
              decoration: InputDecoration(
                labelText: t('Contact name', 'ชื่อผู้ติดต่อ'),
              ),
            ),
            const SizedBox(height: 8),
            TextField(
              key: const Key('contact-phone'),
              controller: _phone,
              keyboardType: TextInputType.phone,
              decoration: InputDecoration(labelText: t('Phone', 'เบอร์โทร')),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _whatsapp,
              keyboardType: TextInputType.phone,
              decoration: InputDecoration(
                labelText: t(
                  'WhatsApp (for trip updates)',
                  'WhatsApp (รับแจ้งเตือน)',
                ),
                hintText: '+44…',
              ),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(labelText: 'Email'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () => _pickDate(outbound: false),
              icon: const Icon(Icons.event_repeat),
              label: Text(
                '${t('Return date', 'วันกลับ')}: ${prettyDate(_returnDate, thai: app.thai)}',
              ),
            ),
            const SizedBox(height: 12),
            CheckboxListTile(
              key: const Key('pdpa'),
              contentPadding: EdgeInsets.zero,
              value: _pdpa,
              onChanged: (v) => setState(() => _pdpa = v ?? false),
              controlAffinity: ListTileControlAffinity.leading,
              title: Text(
                t(
                  'I agree to the Terms and Privacy Policy, and to sharing passenger names and ID numbers with the Marine Department and transfer operators.',
                  'ยอมรับเงื่อนไขและนโยบายความเป็นส่วนตัว และยินยอมให้ส่งรายชื่อและเลขบัตรผู้โดยสารแก่กรมเจ้าท่าและผู้ให้บริการรถ–เรือ',
                ),
              ),
              subtitle: Wrap(
                spacing: 12,
                children: [
                  TextButton(
                    onPressed: () =>
                        launchUrl(Uri.parse('${app.api.baseUrl}/terms')),
                    child: Text(t('Terms', 'เงื่อนไข')),
                  ),
                  TextButton(
                    onPressed: () =>
                        launchUrl(Uri.parse('${app.api.baseUrl}/privacy')),
                    child: Text(t('Privacy', 'ความเป็นส่วนตัว')),
                  ),
                ],
              ),
            ),
            Text(
              t(
                'Tarutao park fee (${baht(_quote!.parkFeeDueOnSite)} for this group) is paid on site.',
                'ค่าอุทยานตะรุเตา (${baht(_quote!.parkFeeDueOnSite)} สำหรับกลุ่มนี้) ชำระหน้างาน',
              ),
              style: const TextStyle(color: SeaColors.muted, fontSize: 12),
            ),
          ],
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Text(
                _error!,
                style: const TextStyle(color: SeaColors.danger),
              ),
            ),
          if (ok && _quote != null) ...[
            const SizedBox(height: 16),
            FilledButton(
              key: const Key('submit'),
              onPressed: _busy ? null : _submit,
              child: _busy
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : Text('${t('Reserve', 'จองเลย')} · ${baht(_quote!.total)}'),
            ),
            const SizedBox(height: 6),
            Text(
              t(
                'Seats are held for 30 minutes while you pay.',
                'ระบบกันที่นั่งให้ 30 นาทีระหว่างชำระเงิน',
              ),
              textAlign: TextAlign.center,
              style: const TextStyle(color: SeaColors.muted, fontSize: 12),
            ),
          ],
        ],
      ),
    );
  }
}

class _AvailabilityCard extends StatelessWidget {
  const _AvailabilityCard({required this.a});
  final FlightAvailability a;
  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final e = a.eligibility;
    if (!e.eligible) {
      final why = e.reason == 'unknown_flight'
          ? t(
              'We don’t have ${e.flightCode} on our Hat Yai schedule.',
              'ไม่พบ ${e.flightCode} ในตารางบินหาดใหญ่',
            )
          : t(
              '${e.flightCode} lands at ${e.scheduledArrival}, after the ${e.latestCutoff} cutoff for the last guaranteed boat (${a.lastGuaranteedBoat}). Pick an earlier flight above.',
              '${e.flightCode} ลงจอด ${e.scheduledArrival} ช้ากว่าเวลาตัดรับ ${e.latestCutoff} ของเรือรอบสุดท้ายที่รับประกัน (${a.lastGuaranteedBoat}) เลือกไฟลท์ที่เร็วกว่าด้านบน',
            );
      return Card(
        margin: EdgeInsets.zero,
        color: const Color(0xFFFEF2F2),
        child: ListTile(
          leading: const Icon(Icons.block, color: SeaColors.danger),
          title: Text(why),
        ),
      );
    }
    if (a.seatsLeft <= 0) {
      return Card(
        margin: EdgeInsets.zero,
        color: const Color(0xFFFEF2F2),
        child: ListTile(
          leading: const Icon(Icons.event_busy, color: SeaColors.danger),
          title: Text(
            t('This flight is full on that date.', 'ไฟลท์นี้เต็มแล้วในวันนั้น'),
          ),
        ),
      );
    }
    return Card(
      key: const Key('eligible'),
      margin: EdgeInsets.zero,
      color: const Color(0xFFF0FDF4),
      child: ListTile(
        leading: const Icon(Icons.check_circle, color: SeaColors.ok),
        title: Text(
          t(
            '${e.flightCode} lands ${e.scheduledArrival} → speedboat ${e.boat}',
            '${e.flightCode} ลง ${e.scheduledArrival} → สปีดโบ๊ท ${e.boat}',
          ),
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        subtitle: Text(
          t(
            'Guaranteed connection (cutoff ${e.cutoff}) · ${a.seatsLeft} seats left',
            'รับประกันต่อเรือ (ตัดรับ ${e.cutoff}) · เหลือ ${a.seatsLeft} ที่',
          ),
        ),
      ),
    );
  }
}
