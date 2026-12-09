import 'dart:math' show Random;

import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_state.dart';
import '../ui.dart';

/// Book: date + flight → live eligibility/seats → travellers → create booking.
/// Every decision (eligibility, quota, price, boat, cutoff) comes from the server.
/// Pops with the new booking code; payment then happens on the web booking page.
class BookScreen extends StatefulWidget {
  const BookScreen({super.key, this.initialStay});
  final String? initialStay;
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
  final _roomNumber = TextEditingController();
  String? _returnBoat;
  bool _pdpa = false;
  bool _pdpaError = false;
  final _pdpaKey = GlobalKey();
  bool _busy = false;
  String? _error;

  /// R-23: one `Idempotency-Key` per booking form. The same key is sent again on retry (no second
  /// booking, no extra seats taken); a new one is made when flight, date, travellers or names change.
  String? _idemKey;
  String? _idemFor;

  String _idempotencyKeyFor(String signature) {
    if (_idemKey == null || _idemFor != signature) {
      final r = Random.secure();
      _idemKey = 'app-${List.generate(16, (_) => r.nextInt(256).toRadixString(16).padLeft(2, '0')).join()}';
      _idemFor = signature;
    }
    return _idemKey!;
  }

  bool _knownLoaded = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_knownLoaded) {
      _knownLoaded = true;
      final u = AppScope.of(context).user;
      if (u != null) {
        if (_phone.text.isEmpty && u.phone.isNotEmpty) _phone.text = u.phone;
        if (_contactName.text.isEmpty && u.name.isNotEmpty) _contactName.text = u.name;
      }
      if (_roomNumber.text.isEmpty && widget.initialStay != null && widget.initialStay!.isNotEmpty) {
        _roomNumber.text = widget.initialStay!;
      }
      _loadKnown();
    }
  }

  /// Suggested flights with SEATOO seats left for the chosen date (V-12).
  void _loadKnown() {
    final date = _date;
    AppScope.of(context).api
        .knownFlights(date: date)
        .then((f) {
          if (mounted && date == _date) setState(() => _known = f);
        })
        .catchError((_) {});
  }

  String? _airlineUrlFor(String code) {
    for (final f in _known) {
      if (f.code == code) return f.airlineUrl;
    }
    return null;
  }

  Future<void> _openAirline(String url) async {
    final app = AppScope.of(context);
    var ok = false;
    try {
      ok = await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
    } catch (_) {}
    if (!ok && mounted) showSnack(context, app.t('Couldn’t open the page.', 'เปิดหน้านี้ไม่ได้'), error: true);
  }

  @override
  void dispose() {
    for (final c in [_flight, _contactName, _phone, _whatsapp, _email, _roomNumber]) {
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
      if (a.eligibility.eligible && a.seatsLeft > 0 && !a.tooLateToday) {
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
    // A-9: Validate PDPA consent before sending a network request, show inline error & scroll directly to checkbox.
    if (!_pdpa) {
      setState(() {
        _pdpaError = true;
        _error = seaErrorText('pdpa_required', thai: app.thai);
      });
      final ctx = _pdpaKey.currentContext;
      if (ctx != null) {
        Scrollable.ensureVisible(ctx, duration: const Duration(milliseconds: 260), alignment: 0.4);
      }
      showSnack(context, seaErrorText('pdpa_required', thai: app.thai), error: true);
      return;
    }
    setState(() {
      _busy = true;
      _pdpaError = false;
      _error = null;
    });
    try {
      final stay = _roomNumber.text.trim();
      final flightCode = _avail!.eligibility.flightCode;
      final passengers = [
        for (final t in _travellers) NewPassenger(t.name.text.trim(), t.id.text.trim(), t.nationality),
      ];
      final signature = [
        flightCode,
        _date,
        '$_pax',
        for (final p in passengers) '${p.fullName}|${p.idNumber}|${p.nationality}',
      ].join('\n');
      final b = await app.api.createBooking(
        idempotencyKey: _idempotencyKeyFor(signature),
        flightCode: flightCode,
        date: _date,
        returnDate: _returnDate,
        contactName: _contactName.text.trim(),
        contactPhone: _phone.text.trim(),
        whatsapp: _whatsapp.text.trim(),
        email: _email.text.trim(),
        roomNumber: stay.isEmpty ? null : stay,
        returnBoat: _returnBoat,
        passengers: passengers,
        pdpaAccepted: _pdpa,
      );
      await app.rememberCode(b.code, guestKey: b.guestKey);
      if (mounted) Navigator.of(context).pop(b.code);
    } on ApiException catch (e) {
      final msg = errorText(e, app);
      if (mounted) {
        setState(() {
          _error = msg;
          // R-21: the server says today is too late for this flight → block it here too.
          if (e.code == 'too_late_today' && _avail != null) {
            _avail = FlightAvailability(
              date: _avail!.date,
              eligibility: _avail!.eligibility,
              lastGuaranteedBoat: _avail!.lastGuaranteedBoat,
              quota: _avail!.quota,
              seatsLeft: _avail!.seatsLeft,
              tooLateToday: true,
            );
          }
        });
        showSnack(context, msg, error: true);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _pickDate({required bool outbound}) async {
    final first = DateTime.parse('${outbound ? bangkokToday() : addDaysIso(_date, 1)}T00:00:00');
    final current = DateTime.parse('${outbound ? _date : _returnDate}T00:00:00');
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
        _loadKnown();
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
    final ok = a != null && a.eligibility.eligible && a.seatsLeft > 0 && !a.tooLateToday;

    return Scaffold(
      appBar: AppBar(title: Text(t('Book your transfer', 'จองการเดินทาง'))),
      bottomNavigationBar: ok && _quote != null
          ? SafeArea(
              top: false,
              child: Container(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                decoration: const BoxDecoration(
                  color: SeaColors.surface,
                  border: Border(top: BorderSide(color: SeaColors.hairline)),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  baht(_quote!.total),
                                  maxLines: 1,
                                  style: SeaType.style(SeaType.title, weight: FontWeight.w800, color: SeaColors.navy),
                                ),
                              ),
                              Text(
                                t('$_pax pax · round trip · held 30 min', '$_pax ท่าน · ไป–กลับ · กันที่นั่ง 30 นาที'),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 10),
                        FilledButton(
                          key: const Key('submit'),
                          style: FilledButton.styleFrom(backgroundColor: SeaColors.coral),
                          onPressed: _busy ? null : _submit,
                          child: _busy
                              ? const SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                )
                              : Text(t('Reserve', 'จองเลย')),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            )
          : null,
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 36),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        children: [
          _BookProgress(step: ok ? 1 : 0, thai: app.thai),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: SeaColors.seaLight,
              borderRadius: BorderRadius.circular(SeaRadius.md),
              border: Border.all(color: SeaColors.sea.withValues(alpha: 0.25)),
            ),
            child: Row(
              children: [
                const Icon(Icons.verified_outlined, size: 18, color: SeaColors.sea),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    t(
                      'Round trip: HDY Gate 4 van, Pak Bara speedboat and Koh Lipe longtail. ${seaLabel('guarantee.name', thai: false)} on eligible flights — terms on seatoo.co.',
                      'ไป–กลับ: รถตู้ Gate 4 + สปีดโบ๊ทปากบารา + หางยาวหลีเป๊ะ · ${seaLabel('guarantee.name', thai: true)}สำหรับเที่ยวบินที่เข้าเงื่อนไข ดูเงื่อนไขที่ seatoo.co',
                    ),
                    style: SeaType.style(SeaType.caption, weight: FontWeight.w600, color: SeaColors.navy),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Card(
            margin: EdgeInsets.zero,
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    t('1 · Your flight into Hat Yai (HDY)', '1 · ไฟลท์ที่บินเข้าหาดใหญ่ (HDY)'),
                    style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (final (offset, label) in [
                        (1, t('Tomorrow', 'พรุ่งนี้')),
                        (2, t('+2 days', 'มะรืน')),
                        (3, t('+3 days', 'อีก 3 วัน')),
                      ])
                        ChoiceChip(
                          label: Text(label),
                          selected: _date == addDaysIso(bangkokToday(), offset),
                          onSelected: (_) {
                            final next = addDaysIso(bangkokToday(), offset);
                            if (next == _date) return;
                            setState(() {
                              _date = next;
                              if (_returnDate.compareTo(_date) <= 0) {
                                _returnDate = addDaysIso(_date, 3);
                              }
                              _avail = null;
                            });
                            _loadKnown();
                          },
                        ),
                      OutlinedButton.icon(
                        key: const Key('date'),
                        onPressed: () => _pickDate(outbound: true),
                        icon: const Icon(Icons.event, size: 16),
                        label: Text(prettyDate(_date, thai: app.thai)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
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
                        style: seaPrimaryButton(),
                        onPressed: _busy ? null : _check,
                        child: Text(t('Check', 'ตรวจ')),
                      ),
                    ],
                  ),
                  if (_known.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final f in _known.where((f) => f.eligibility.eligible))
                          ActionChip(
                            key: Key('known-${f.code}'),
                            // R-21: too late today for this flight → greyed out with the server's reason.
                            tooltip: f.tooLateToday ? seaErrorText('too_late_today', thai: app.thai) : null,
                            avatar: Icon(
                              f.tooLateToday
                                  ? Icons.schedule
                                  : f.seatsLeft > 0
                                  ? Icons.check_circle
                                  : Icons.event_busy,
                              size: 16,
                              color: f.seatsLeft > 0 && !f.tooLateToday ? SeaColors.ok : SeaColors.muted,
                            ),
                            label: Text(
                              '${f.code} · ${f.arrive} · ${f.tooLateToday ? t('Too late today', 'วันนี้ไม่ทันแล้ว') : _seatsText(f.seatsLeft, app.thai)}',
                            ),
                            onPressed: f.seatsLeft > 0 && !f.tooLateToday
                                ? () {
                                    _flight.text = f.code;
                                    _check();
                                  }
                                : null,
                          ),
                      ],
                    ),
                    if (_known.any((f) => f.eligibility.eligible && f.tooLateToday)) ...[
                      const SizedBox(height: 6),
                      Text(
                        seaErrorText('too_late_today', thai: app.thai),
                        key: const Key('known-too-late-reason'),
                        style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.danger),
                      ),
                    ],
                    const SizedBox(height: 4),
                    Text(
                      t(
                        'Eligible morning flights (land by the guaranteed cutoff)',
                        'ไฟลท์เช้าที่เข้าเงื่อนไข (ลงจอดทันเวลาตัดรับ)',
                      ),
                      style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                    ),
                  ],
                ],
              ),
            ),
          ),
          if (a != null) ...[
            const SizedBox(height: 12),
            _AvailabilityCard(a: a, airlineUrl: _airlineUrlFor(a.eligibility.flightCode), onAirline: _openAirline),
          ],
          if (ok && _quote != null) ...[
            const SizedBox(height: 14),
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      t('2 · Travellers', '2 · ผู้เดินทาง'),
                      style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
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
                          child: Text('$_pax', style: SeaType.style(SeaType.title, weight: FontWeight.w800)),
                        ),
                        IconButton.filledTonal(
                          onPressed: _pax < a.seatsLeft.clamp(1, 6) ? () => _setPax(_pax + 1) : null,
                          icon: const Icon(Icons.add),
                        ),
                        const Spacer(),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              baht(_quote!.total),
                              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: SeaColors.navy),
                            ),
                            Text(
                              '${baht(_quote!.pricePerPerson)} × $_pax · ${t('round trip', 'ไป–กลับ')}',
                              style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                            ),
                          ],
                        ),
                      ],
                    ),
                    for (final (i, tr) in _travellers.indexed) ...[
                      const SizedBox(height: 12),
                      Text(
                        '${t('Traveller', 'ผู้เดินทาง')} ${i + 1}',
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 6),
                      TextField(
                        key: Key('name-$i'),
                        controller: tr.name,
                        textCapitalization: TextCapitalization.words,
                        decoration: InputDecoration(labelText: t('Full name as in passport', 'ชื่อ-นามสกุลตามบัตร')),
                      ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              key: Key('id-$i'),
                              controller: tr.id,
                              decoration: InputDecoration(
                                labelText: t('Passport / ID number', 'เลขพาสปอร์ต / บัตรประชาชน'),
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          SegmentedButton<String>(
                            segments: [
                              ButtonSegment(value: 'INTL', label: Text(t('Intl', 'ต่างชาติ'))),
                              ButtonSegment(value: 'TH', label: Text(t('Thai', 'ไทย'))),
                            ],
                            selected: {tr.nationality},
                            showSelectedIcon: false,
                            onSelectionChanged: (s) => setState(() => tr.nationality = s.first),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            t('3 · Contact & return', '3 · ข้อมูลติดต่อและขากลับ'),
                            style: SeaType.style(SeaType.body, weight: FontWeight.w800, color: SeaColors.navy),
                          ),
                        ),
                        if (_travellers.isNotEmpty)
                          TextButton(
                            onPressed: () {
                              final first = _travellers.first.name.text.trim();
                              if (first.isNotEmpty) setState(() => _contactName.text = first);
                            },
                            child: Text(t('Use Traveller 1', 'ใช้ชื่อคนที่ 1')),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    TextField(
                      key: const Key('contact-name'),
                      controller: _contactName,
                      decoration: InputDecoration(labelText: t('Contact name', 'ชื่อผู้ติดต่อ')),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      key: const Key('contact-phone'),
                      controller: _phone,
                      keyboardType: TextInputType.phone,
                      decoration: InputDecoration(labelText: t('Phone', 'เบอร์โทร'), hintText: '081-234-5678 / +66…'),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _whatsapp,
                      keyboardType: TextInputType.phone,
                      decoration: InputDecoration(
                        labelText: t('WhatsApp (for trip updates)', 'WhatsApp (รับแจ้งเตือน)'),
                        hintText: '+44… / +66…',
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _email,
                      keyboardType: TextInputType.emailAddress,
                      decoration: const InputDecoration(labelText: 'Email'),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _roomNumber,
                      decoration: InputDecoration(
                        labelText: t(
                          'Koh Lipe stay / room (optional)',
                          'ชื่อที่พักบนเกาะหลีเป๊ะ / เลขห้อง (ไม่บังคับ)',
                        ),
                        hintText: t('e.g. resort name, room 12', 'เช่น ชื่อรีสอร์ต ห้อง 12'),
                      ),
                    ),
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      onPressed: () => _pickDate(outbound: false),
                      icon: const Icon(Icons.event_repeat),
                      label: Text('${t('Return date', 'วันกลับ')}: ${prettyDate(_returnDate, thai: app.thai)}'),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      t('Return boat from Koh Lipe (optional)', 'รอบเรือขากลับจากเกาะหลีเป๊ะ (ไม่บังคับ)'),
                      style: SeaType.style(SeaType.small, weight: FontWeight.w600),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        ChoiceChip(
                          label: Text(t('Choose later', 'เลือกทีหลัง')),
                          selected: _returnBoat == null,
                          onSelected: (_) => setState(() => _returnBoat = null),
                        ),
                        for (final (boat, minHdy) in const [('09:30', '15:30'), ('11:30', '17:30'), ('13:30', '19:30')])
                          ChoiceChip(
                            label: Text('$boat (HDY ≥ $minHdy)'),
                            selected: _returnBoat == boat,
                            onSelected: (_) => setState(() => _returnBoat = boat),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Container(
                      key: _pdpaKey,
                      decoration: _pdpaError
                          ? BoxDecoration(
                              color: SeaColors.danger.withValues(alpha: 0.06),
                              borderRadius: BorderRadius.circular(SeaRadius.md),
                              border: Border.all(color: SeaColors.danger),
                            )
                          : null,
                      padding: _pdpaError ? const EdgeInsets.symmetric(horizontal: 8, vertical: 4) : EdgeInsets.zero,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          CheckboxListTile(
                            key: const Key('pdpa'),
                            contentPadding: EdgeInsets.zero,
                            value: _pdpa,
                            onChanged: (v) => setState(() {
                              _pdpa = v ?? false;
                              if (_pdpa) _pdpaError = false;
                            }),
                            controlAffinity: ListTileControlAffinity.leading,
                            title: Text(
                              t(
                                'I agree to the Terms and Privacy Policy, and to sharing passenger names and ID numbers with the Marine Department and transfer operators.',
                                'ยอมรับเงื่อนไขและนโยบายความเป็นส่วนตัว และยินยอมให้ส่งรายชื่อและเลขบัตรผู้โดยสารแก่กรมเจ้าท่าและผู้ให้บริการรถ–เรือ',
                              ),
                              style: SeaType.style(SeaType.small),
                            ),
                            subtitle: Wrap(
                              spacing: 12,
                              children: [
                                TextButton(
                                  onPressed: () => launchUrl(Uri.parse('${app.api.baseUrl}/terms')),
                                  child: Text(t('Terms', 'เงื่อนไข')),
                                ),
                                TextButton(
                                  onPressed: () => launchUrl(Uri.parse('${app.api.baseUrl}/privacy')),
                                  child: Text(t('Privacy', 'ความเป็นส่วนตัว')),
                                ),
                              ],
                            ),
                          ),
                          if (_pdpaError)
                            Padding(
                              padding: const EdgeInsets.only(left: 12, bottom: 6),
                              child: Text(
                                seaErrorText('pdpa_required', thai: app.thai),
                                style: SeaType.style(SeaType.caption, weight: FontWeight.w700, color: SeaColors.danger),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      t(
                        'Tarutao park fee (${baht(_quote!.parkFeeDueOnSite)} for this group) is paid on site. Free cancellation up to 48 hours before.',
                        'ค่าอุทยานตะรุเตา (${baht(_quote!.parkFeeDueOnSite)} สำหรับกลุ่มนี้) ชำระหน้างาน · ยกเลิกฟรีล่วงหน้า 48 ชั่วโมง',
                      ),
                      style: SeaType.style(SeaType.caption, color: SeaColors.muted),
                    ),
                  ],
                ),
              ),
            ),
          ],
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Text(_error!, style: const TextStyle(color: SeaColors.danger)),
            ),
        ],
      ),
    );
  }
}

class _BookProgress extends StatelessWidget {
  const _BookProgress({required this.step, required this.thai});
  final int step;
  final bool thai;

  @override
  Widget build(BuildContext context) {
    final labels = thai
        ? const ['1. ไฟลท์', '2. ผู้เดินทาง', '3. ชำระเงิน']
        : const ['1. Flight', '2. Details', '3. Pay'];
    return Row(
      children: [
        for (var i = 0; i < labels.length; i++) ...[
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: i <= step ? SeaColors.navy : SeaColors.surface,
              borderRadius: BorderRadius.circular(SeaRadius.pill),
              border: Border.all(color: i <= step ? SeaColors.navy : SeaColors.hairline),
            ),
            child: Text(
              labels[i],
              style: SeaType.style(
                SeaType.caption,
                weight: FontWeight.w700,
                color: i <= step ? Colors.white : SeaColors.muted,
              ),
            ),
          ),
          if (i < labels.length - 1) Expanded(child: Container(height: 1.5, color: SeaColors.hairline)),
        ],
      ],
    );
  }
}

class _AvailabilityCard extends StatelessWidget {
  const _AvailabilityCard({required this.a, this.airlineUrl, required this.onAirline});
  final FlightAvailability a;
  final String? airlineUrl;
  final void Function(String url) onAirline;
  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final t = app.t;
    final e = a.eligibility;
    if (a.tooLateToday) {
      // R-21: today's boat for this flight can't be reached any more — the server decides.
      return Card(
        key: const Key('too-late-today'),
        margin: EdgeInsets.zero,
        color: SeaColors.danger.withValues(alpha: 0.06),
        child: ListTile(
          leading: const Icon(Icons.schedule, color: SeaColors.danger),
          title: Text(seaErrorText('too_late_today', thai: app.thai)),
          subtitle: Text(
            t(
              'It is too late today to meet ${e.flightCode} at Gate 4 and reach the boat. Pick tomorrow or a later date above.',
              'วันนี้ไม่ทันรับ ${e.flightCode} ที่ Gate 4 และต่อเรือแล้ว เลือกวันพรุ่งนี้หรือวันอื่นด้านบน',
            ),
          ),
        ),
      );
    }
    if (!e.eligible) {
      final why = e.reason == 'unknown_flight'
          ? t('We don’t have ${e.flightCode} on our Hat Yai schedule.', 'ไม่พบ ${e.flightCode} ในตารางบินหาดใหญ่')
          : t(
              '${e.flightCode} lands at ${e.scheduledArrival}, after the ${e.latestCutoff} cutoff for the last guaranteed boat (${a.lastGuaranteedBoat}). Pick an earlier flight above.',
              '${e.flightCode} ลงจอด ${e.scheduledArrival} ช้ากว่าเวลาตัดรับ ${e.latestCutoff} ของเรือรอบสุดท้ายที่รับประกัน (${a.lastGuaranteedBoat}) เลือกไฟลท์ที่เร็วกว่าด้านบน',
            );
      return Card(
        key: const Key('ineligible'),
        margin: EdgeInsets.zero,
        color: SeaColors.danger.withValues(alpha: 0.06),
        child: ListTile(
          leading: const Icon(Icons.block, color: SeaColors.danger),
          title: Text(why),
        ),
      );
    }
    if (a.seatsLeft <= 0) {
      return Card(
        margin: EdgeInsets.zero,
        color: SeaColors.danger.withValues(alpha: 0.06),
        child: ListTile(
          leading: const Icon(Icons.event_busy, color: SeaColors.danger),
          title: Text(t('This flight is full on that date.', 'ไฟลท์นี้เต็มแล้วในวันนั้น')),
          subtitle: Text(seaLabel('flight.full', thai: app.thai)),
        ),
      );
    }
    return Card(
      key: const Key('eligible'),
      margin: EdgeInsets.zero,
      color: SeaColors.ok.withValues(alpha: 0.08),
      child: ListTile(
        leading: const Icon(Icons.check_circle, color: SeaColors.ok),
        title: Text(
          t(
            '${e.flightCode} lands ${e.scheduledArrival} → speedboat ${e.boat}',
            '${e.flightCode} ลง ${e.scheduledArrival} → สปีดโบ๊ท ${e.boat}',
          ),
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${t('Guaranteed connection (cutoff ${e.cutoff})', 'รับประกันต่อเรือ (ตัดรับ ${e.cutoff})')} · '
              '${_seatsText(a.seatsLeft, app.thai)}',
            ),
            if (airlineUrl != null)
              TextButton.icon(
                key: const Key('book-airline'),
                style: TextButton.styleFrom(padding: EdgeInsets.zero),
                onPressed: () => onAirline(airlineUrl!),
                icon: const Icon(Icons.open_in_new, size: 16),
                label: Text(seaLabel('flight.book_with_airline', thai: app.thai)),
              ),
          ],
        ),
      ),
    );
  }
}

/// "{n} seats left" / "Full" from the shared words (V-12).
String _seatsText(int n, bool thai) =>
    n > 0 ? seaLabel('flight.seats_left', thai: thai).replaceAll('{n}', '$n') : seaLabel('flight.full', thai: thai);
