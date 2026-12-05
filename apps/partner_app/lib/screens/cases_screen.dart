import 'package:material_ui/material_ui.dart';
import 'package:seatoo_api/seatoo_api.dart';

import '../app_state.dart';
import '../ui.dart';

/// Seamless Arrival Guarantee cases. The server decides which statuses a case may
/// move to (`next`), so the app never duplicates the rules.
class CasesScreen extends StatefulWidget {
  const CasesScreen({super.key});

  @override
  State<CasesScreen> createState() => _CasesScreenState();
}

class _CasesScreenState extends State<CasesScreen> {
  List<GuaranteeCase>? _cases;
  ApiException? _error;
  bool _all = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_cases == null && _error == null) _load();
  }

  Future<void> _load() async {
    final app = AppScope.of(context);
    try {
      final cases = await app.api.guaranteeCases(all: _all);
      cases.sort((a, b) => _rank(a.status).compareTo(_rank(b.status)));
      if (mounted) {
        setState(() {
          _cases = cases;
          _error = null;
        });
      }
    } on ApiException catch (e) {
      if (e.isUnauthorized) return app.handleUnauthorized();
      if (mounted) setState(() => _error = e);
    }
  }

  static int _rank(String s) =>
      const ['at_risk', 'force_majeure', 'rebooked', 'overnight_provided', 'on_track', 'resolved'].indexOf(s);

  Future<void> _act(GuaranteeCase c, String status) async {
    final result = await showModalBottomSheet<GuaranteeCase>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _ActionSheet(guaranteeCase: c, status: status, api: AppScope.of(context).api),
    );
    if (result != null && mounted) {
      showSnack(context, '${c.bookingCode} → ${guaranteeLabel(result.status)}');
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final cases = _cases;
    return Column(
      children: [
        Material(
          color: Colors.white,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            child: SegmentedButton<bool>(
              segments: const [
                ButtonSegment(value: false, label: Text('เปิดอยู่')),
                ButtonSegment(value: true, label: Text('ทั้งหมด')),
              ],
              selected: {_all},
              onSelectionChanged: (s) {
                setState(() => _all = s.first);
                _load();
              },
            ),
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _load,
            child: cases == null
                ? (_error != null
                      ? MessageView(icon: Icons.cloud_off, text: errorText(_error!), onRetry: _load)
                      : ListView(
                          padding: const EdgeInsets.only(top: 12),
                          children: const [SeaSkeletonCard(height: 120), SeaSkeletonCard(height: 120)],
                        ))
                : cases.isEmpty
                ? const MessageView(icon: Icons.verified, text: 'ไม่มีเคสค้าง — ทุกคนทันเรือ')
                : ListView(
                    padding: const EdgeInsets.only(bottom: 24),
                    children: [for (final c in cases) _CaseCard(guaranteeCase: c, onAction: (s) => _act(c, s))],
                  ),
          ),
        ),
      ],
    );
  }
}

class _CaseCard extends StatelessWidget {
  const _CaseCard({required this.guaranteeCase, required this.onAction});
  final GuaranteeCase guaranteeCase;
  final ValueChanged<String> onAction;

  @override
  Widget build(BuildContext context) {
    final c = guaranteeCase;
    final b = c.booking;
    final fm = c.cause == 'force_majeure';
    return Card(
      key: Key('case-${c.id}'),
      color: Colors.white,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Text(
                  c.bookingCode,
                  style: const TextStyle(fontWeight: FontWeight.w800, color: SeaColors.navy),
                ),
                const SizedBox(width: 8),
                Pill(guaranteeLabel(c.status), color: guaranteeTone(c.status)),
                if (c.status != 'force_majeure') ...[
                  const SizedBox(width: 6),
                  Pill(
                    seaLabel('cause.${c.cause}', thai: true),
                    icon: fm ? Icons.thunderstorm : Icons.flight,
                    color: fm ? guaranteeTone('force_majeure') : SeaColors.muted,
                  ),
                ],
              ],
            ),
            const SizedBox(height: 6),
            if (b != null)
              Text(
                '${b.contactName} · ${b.pax} ท่าน · โทร ${b.contactPhone}',
                style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
              ),
            Text(
              '${c.flightCode} ลง ${c.scheduledArrival}${c.revisedArrival != null ? ' → ${c.revisedArrival}' : ''} · เรือเดิม ${c.originalBoat}'
              '${c.newBoat != null ? ' · เรือใหม่ ${c.newBoat} ${c.newBoatDate != null ? thaiDate(c.newBoatDate!) : ''}' : ''}',
              style: const TextStyle(color: SeaColors.muted, fontSize: 13),
            ),
            if (c.overnight != null)
              Text(
                'ที่พัก: ${c.overnight!.partnerName} ×${c.overnight!.rooms} ห้อง',
                style: const TextStyle(fontSize: 13),
              ),
            if (fm)
              Text(
                'งดเดินเรือ: เลื่อนรอบให้ฟรี · แขกชำระค่าที่พักเอง',
                style: SeaType.style(SeaType.caption, color: SeaColors.warn),
              ),
            if (c.lastNote != null)
              Text('บันทึกล่าสุด: ${c.lastNote}', style: SeaType.style(SeaType.caption, color: SeaColors.muted)),
            if (c.next.isNotEmpty) ...[
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final s in c.next)
                    FilledButton.tonal(
                      key: Key('action-${c.id}-$s'),
                      onPressed: () => onAction(s),
                      child: Text(_actionLabel(s)),
                    ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Button word for moving a case to [s] (from design tokens).
String _actionLabel(String s) => seaLabel('case.to.$s', thai: true);

/// Collects what the chosen status needs, then calls PATCH.
class _ActionSheet extends StatefulWidget {
  const _ActionSheet({required this.guaranteeCase, required this.status, required this.api});
  final GuaranteeCase guaranteeCase;
  final String status;
  final SeatooApi api;

  @override
  State<_ActionSheet> createState() => _ActionSheetState();
}

class _ActionSheetState extends State<_ActionSheet> {
  static const _boats = ['09:30', '11:30', '13:30'];
  late String _boatDate = widget.guaranteeCase.originalBoat == '13:30'
      ? addDaysIso(widget.guaranteeCase.booking?.date ?? bangkokToday(), 1)
      : (widget.guaranteeCase.booking?.date ?? bangkokToday());
  late String _boat = switch (widget.guaranteeCase.originalBoat) {
    '09:30' => '11:30',
    '11:30' => '13:30',
    _ => '09:30',
  };
  bool _zeroFeeRollover = true;
  final _partner = TextEditingController();
  final _rooms = TextEditingController(text: '1');
  final _cost = TextEditingController();
  final _note = TextEditingController();
  bool _busy = false;
  String? _error;

  bool get _needsBoat => widget.status == 'rebooked' || widget.status == 'overnight_provided';
  bool get _needsOvernight => widget.status == 'overnight_provided';
  bool get _seatooPays => widget.guaranteeCase.cause == 'flight_delay';

  @override
  void dispose() {
    for (final c in [_partner, _rooms, _cost, _note]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final c = await widget.api.updateGuaranteeCase(
        widget.guaranteeCase.id,
        status: widget.status,
        note: _note.text.trim(),
        newBoat: _needsBoat ? _boat : null,
        newBoatDate: _needsBoat ? _boatDate : null,
        zeroFeeRollover: _needsBoat ? _zeroFeeRollover : null,
        overnightPartner: _needsOvernight ? _partner.text.trim() : null,
        rooms: _needsOvernight ? int.tryParse(_rooms.text) : null,
        costPerRoom: _needsOvernight ? num.tryParse(_cost.text) : null,
      );
      if (mounted) Navigator.of(context).pop(c);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = errorText(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
    child: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              '${widget.guaranteeCase.bookingCode} → ${_actionLabel(widget.status)}',
              style: SeaType.style(SeaType.lead, weight: FontWeight.w800),
            ),
            const SizedBox(height: 12),
            if (_needsBoat) ...[
              const Text('รอบเรือใหม่'),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                children: [
                  for (final b in _boats)
                    ChoiceChip(label: Text(b), selected: _boat == b, onSelected: (_) => setState(() => _boat = b)),
                ],
              ),
              const SizedBox(height: 8),
              OutlinedButton.icon(
                icon: const Icon(Icons.event),
                label: Text('วันที่ ${thaiDate(_boatDate)}'),
                onPressed: () async {
                  final now = DateTime.parse('${bangkokToday()}T00:00:00');
                  final picked = await showDatePicker(
                    context: context,
                    initialDate: DateTime.tryParse('${_boatDate}T00:00:00') ?? now,
                    firstDate: now.subtract(const Duration(days: 1)),
                    lastDate: now.add(const Duration(days: 60)),
                  );
                  if (picked != null) {
                    setState(
                      () => _boatDate =
                          '${picked.year.toString().padLeft(4, '0')}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}',
                    );
                  }
                },
              ),
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                value: _zeroFeeRollover,
                onChanged: (v) => setState(() => _zeroFeeRollover = v ?? true),
                title: const Text('เลื่อนเรือฟรี 0฿ (Zero-Fee Rollover)'),
              ),
            ],
            if (_needsOvernight) ...[
              const SizedBox(height: 12),
              TextField(
                controller: _partner,
                decoration: const InputDecoration(labelText: 'ชื่อที่พักใกล้ท่าเรือ'),
              ),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _rooms,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'จำนวนห้อง'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: TextField(
                      controller: _cost,
                      keyboardType: TextInputType.number,
                      decoration: InputDecoration(
                        labelText: 'ราคาต่อห้อง (฿)',
                        helperText: _seatooPays ? 'SEATOO จ่าย · ไม่เกิน ฿1,500' : 'แขกชำระเอง',
                      ),
                    ),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 12),
            TextField(
              controller: _note,
              decoration: const InputDecoration(labelText: 'บันทึก (ไม่บังคับ)'),
            ),
            if (_error != null) ...[
              const SizedBox(height: 8),
              Text(_error!, style: const TextStyle(color: SeaColors.danger)),
            ],
            const SizedBox(height: 16),
            FilledButton(
              key: const Key('confirm-action'),
              onPressed: _busy ? null : _submit,
              child: _busy
                  ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : Text(actionLabel('confirm')),
            ),
          ],
        ),
      ),
    ),
  );
}
