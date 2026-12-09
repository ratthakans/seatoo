// Models for SEATOO /api/v1 — mirror docs/api/openapi.yaml.
// Optional JSON fields are omitted by the server (not sent as null), so every
// optional field here is nullable and parsed defensively.

typedef Json = Map<String, dynamic>;

String _s(Json j, String k, [String fallback = '']) => (j[k] as String?) ?? fallback;
int _i(Json j, String k, [int fallback = 0]) => (j[k] as num?)?.toInt() ?? fallback;
double _d(Json j, String k, [double fallback = 0]) => (j[k] as num?)?.toDouble() ?? fallback;
Json? _o(Json j, String k) => j[k] is Map ? Map<String, dynamic>.from(j[k] as Map) : null;
List<Json> _l(Json j, String k) =>
    (j[k] as List? ?? const []).whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();

enum UserRole { traveler, driver, pier, resort, admin, unknown }

UserRole parseRole(String? v) => UserRole.values.firstWhere((r) => r.name == v, orElse: () => UserRole.unknown);

class User {
  final String id;
  final String phone;
  final String name;
  final UserRole role;
  final String? resortSlug;
  final int points;

  const User({
    required this.id,
    required this.phone,
    required this.name,
    required this.role,
    this.resortSlug,
    this.points = 0,
  });

  factory User.fromJson(Json j) => User(
        id: _s(j, 'id'),
        phone: _s(j, 'phone'),
        name: _s(j, 'name'),
        role: parseRole(j['role'] as String?),
        resortSlug: j['resortSlug'] as String?,
        points: _i(j, 'points'),
      );

  /// Roles that use the SEATOO Partner app.
  bool get isPartner =>
      role == UserRole.pier || role == UserRole.resort || role == UserRole.admin || role == UserRole.driver;
}

class Session {
  final String token;
  final DateTime expiresAt;
  final User user;
  const Session({required this.token, required this.expiresAt, required this.user});

  factory Session.fromJson(Json j) => Session(
        token: _s(j, 'token'),
        expiresAt: DateTime.tryParse(_s(j, 'expiresAt')) ?? DateTime.now(),
        user: User.fromJson(_o(j, 'user') ?? const {}),
      );
}

class Passenger {
  final String fullName;

  /// Masked (••••1234) everywhere except the manifest.
  final String idNumber;
  final String nationality; // TH | INTL
  const Passenger({required this.fullName, required this.idNumber, required this.nationality});
  factory Passenger.fromJson(Json j) =>
      Passenger(fullName: _s(j, 'fullName'), idNumber: _s(j, 'idNumber'), nationality: _s(j, 'nationality', 'INTL'));

  Json toJson() => {'fullName': fullName, 'idNumber': idNumber, 'nationality': nationality};
}

enum CheckInPoint { airport, pier, beach }

class CheckInMark {
  final DateTime at;
  final String by;
  const CheckInMark(this.at, this.by);
  factory CheckInMark.fromJson(Json j) =>
      CheckInMark(DateTime.tryParse(_s(j, 'at'))?.toLocal() ?? DateTime.now(), _s(j, 'by'));

  Json toJson() => {'at': at.toUtc().toIso8601String(), 'by': by};
}

/// Auto-Dispatch assignment at HDY Gate 4 (Master Edition v8.0).
class DispatchInfo {
  final String driverName;
  final String? driverPhone;
  final String? driverPhoto;
  final String vanPlate;
  final String vanTime;
  final String pickupPoint;
  final String status; // unassigned | assigned | at_gate_4 | picked_up | arrived_pier

  const DispatchInfo({
    required this.driverName,
    this.driverPhone,
    this.driverPhoto,
    required this.vanPlate,
    required this.vanTime,
    required this.pickupPoint,
    required this.status,
  });

  factory DispatchInfo.fromJson(Json j) => DispatchInfo(
        driverName: _s(j, 'driverName'),
        driverPhone: j['driverPhone'] as String?,
        driverPhoto: j['driverPhoto'] as String?,
        vanPlate: _s(j, 'vanPlate'),
        vanTime: _s(j, 'vanTime'),
        pickupPoint: _s(j, 'pickupPoint', 'Gate 4'),
        status: _s(j, 'status', 'assigned'),
      );

  Json toJson() => {
        'driverName': driverName,
        if (driverPhone != null) 'driverPhone': driverPhone,
        if (driverPhoto != null) 'driverPhoto': driverPhoto,
        'vanPlate': vanPlate,
        'vanTime': vanTime,
        'pickupPoint': pickupPoint,
        'status': status,
      };
}

class DriverRunBooking {
  final String code;
  final String leadName;
  final int pax;
  final String? flightCode;
  final String? scheduledArrival;
  final bool checkedIn;
  final String? guaranteeStatus;
  final DispatchInfo? dispatch;

  const DriverRunBooking({
    required this.code,
    required this.leadName,
    required this.pax,
    this.flightCode,
    this.scheduledArrival,
    required this.checkedIn,
    this.guaranteeStatus,
    this.dispatch,
  });

  factory DriverRunBooking.fromJson(Json j) {
    final f = _o(j, 'flight');
    final d = _o(j, 'dispatch');
    return DriverRunBooking(
      code: _s(j, 'code'),
      leadName: _s(j, 'leadName'),
      pax: _i(j, 'pax', 1),
      flightCode: f == null ? null : _s(f, 'code'),
      scheduledArrival: f == null ? null : _s(f, 'scheduledArrival'),
      checkedIn: j['checkedIn'] == true,
      guaranteeStatus: j['guaranteeStatus'] as String?,
      dispatch: d == null ? null : DispatchInfo.fromJson(d),
    );
  }
}

class DriverRun {
  final String direction; // to_pier | to_airport
  final String date;
  final String? boat;
  final int pax;
  final List<DriverRunBooking> bookings;

  const DriverRun({
    required this.direction,
    required this.date,
    this.boat,
    required this.pax,
    required this.bookings,
  });

  factory DriverRun.fromJson(Json j) => DriverRun(
        direction: _s(j, 'direction'),
        date: _s(j, 'date'),
        boat: j['boat'] as String?,
        pax: _i(j, 'pax'),
        bookings: _l(j, 'bookings').map(DriverRunBooking.fromJson).toList(),
      );
}

class DriverRunsDay {
  final String date;
  final List<DriverRun> runs;
  final int pax;

  const DriverRunsDay({required this.date, required this.runs, required this.pax});

  factory DriverRunsDay.fromJson(Json j) => DriverRunsDay(
        date: _s(j, 'date'),
        runs: _l(j, 'runs').map(DriverRun.fromJson).toList(),
        pax: _i(j, 'pax'),
      );
}

/// Booking as returned by ops endpoints (IDs masked).
class OpsBooking {
  final String code;
  final String status; // pending_payment | confirmed | completed | cancelled
  final String contactName;
  final String contactPhone;
  final String? whatsapp;
  final List<Passenger> passengers;
  final String date;
  final String flightCode;
  final String scheduledArrival;
  final String boat;
  final String cutoff;
  final String returnDate;
  final int pax;
  final int total;
  final String? resortSlug;
  final Map<CheckInPoint, CheckInMark> checkIn;
  final bool lateRefundRequired;

  /// Return boat leaving Koh Lipe (B-2), null until the guest or a Host picks one.
  final String? returnBoat;

  /// Name of the Host who confirmed the return boat with the guest (P-18), null if not confirmed.
  final String? returnConfirmedBy;

  /// The day-before WhatsApp didn't go out (P-18): the Host should call the guest.
  final bool returnReminderFailed;

  /// Auto-Dispatch assignment at HDY Gate 4 (v8.0).
  final DispatchInfo? dispatch;

  /// Optional villa / room number for resort LINE Arrival Sync.
  final String? roomNumber;

  const OpsBooking({
    required this.code,
    required this.status,
    required this.contactName,
    required this.contactPhone,
    required this.whatsapp,
    required this.passengers,
    required this.date,
    required this.flightCode,
    required this.scheduledArrival,
    required this.boat,
    required this.cutoff,
    required this.returnDate,
    required this.pax,
    required this.total,
    required this.resortSlug,
    required this.checkIn,
    required this.lateRefundRequired,
    this.returnBoat,
    this.returnConfirmedBy,
    this.returnReminderFailed = false,
    this.dispatch,
    this.roomNumber,
  });

  factory OpsBooking.fromJson(Json j) {
    final contact = _o(j, 'contact') ?? const {};
    final flight = _o(j, 'flight') ?? const {};
    final quote = _o(j, 'quote') ?? const {};
    final source = _o(j, 'source') ?? const {};
    final ci = _o(j, 'checkIn') ?? const {};
    final payment = _o(j, 'payment') ?? const {};
    final disp = _o(j, 'dispatch');
    return OpsBooking(
      code: _s(j, 'code'),
      status: _s(j, 'status'),
      contactName: _s(contact, 'name'),
      contactPhone: _s(contact, 'phone'),
      whatsapp: contact['whatsapp'] as String?,
      passengers: _l(j, 'passengers').map(Passenger.fromJson).toList(),
      date: _s(j, 'date'),
      flightCode: _s(flight, 'code'),
      scheduledArrival: _s(flight, 'scheduledArrival'),
      boat: _s(j, 'boat'),
      cutoff: _s(j, 'cutoff'),
      returnDate: _s(j, 'returnDate'),
      pax: _i(quote, 'pax', 1),
      total: _i(quote, 'total'),
      resortSlug: source['type'] == 'resort' ? source['resortSlug'] as String? : null,
      checkIn: {
        for (final p in CheckInPoint.values)
          if (ci[p.name] is Map) p: CheckInMark.fromJson(Map<String, dynamic>.from(ci[p.name] as Map)),
      },
      lateRefundRequired: payment['lateRefundRequired'] == true,
      returnBoat: j['returnBoat'] as String?,
      returnConfirmedBy: (_o(j, 'returnConfirmed') ?? const {})['by'] as String?,
      returnReminderFailed: (_o(j, 'returnReminder') ?? const {})['sent'] == false,
      dispatch: disp == null ? null : DispatchInfo.fromJson(disp),
      roomNumber: j['roomNumber'] as String?,
    );
  }
}

class GuaranteeRef {
  final String id;
  final String status;
  final String cause;
  const GuaranteeRef(this.id, this.status, this.cause);
}

/// Where the guests actually travel, after any guarantee rebooking.
class EffectiveTrip {
  final String boat;
  final String date;
  final GuaranteeRef? guarantee;
  const EffectiveTrip({required this.boat, required this.date, this.guarantee});
  factory EffectiveTrip.fromJson(Json j) {
    final g = _o(j, 'guarantee');
    return EffectiveTrip(
      boat: _s(j, 'boat'),
      date: _s(j, 'date'),
      guarantee: g == null ? null : GuaranteeRef(_s(g, 'id'), _s(g, 'status'), _s(g, 'cause')),
    );
  }
}

class OpsBookingRow {
  final OpsBooking booking;
  final EffectiveTrip trip;
  const OpsBookingRow(this.booking, this.trip);
  factory OpsBookingRow.fromJson(Json j) => OpsBookingRow(
      OpsBooking.fromJson(_o(j, 'booking') ?? const {}), EffectiveTrip.fromJson(_o(j, 'trip') ?? const {}));
}

class OpsBookingsPage {
  final List<OpsBookingRow> rows;
  final int bookings;
  final int pax;
  final int lateRefunds;
  const OpsBookingsPage({required this.rows, required this.bookings, required this.pax, required this.lateRefunds});
  factory OpsBookingsPage.fromJson(Json j) {
    final s = _o(j, 'summary') ?? const {};
    return OpsBookingsPage(
      rows: _l(j, 'rows').map(OpsBookingRow.fromJson).toList(),
      bookings: _i(s, 'bookings'),
      pax: _i(s, 'pax'),
      lateRefunds: _i(s, 'lateRefunds'),
    );
  }
}

/// Guests going back from Koh Lipe on one day (P-18).
class ReturnsDay {
  final String date;
  final List<OpsBooking> bookings;
  final int pax;

  /// No return boat picked yet.
  final int unchosen;

  /// Picked, but no Host has confirmed it with the guest.
  final int unconfirmed;
  const ReturnsDay(
      {required this.date,
      required this.bookings,
      required this.pax,
      required this.unchosen,
      required this.unconfirmed});
  factory ReturnsDay.fromJson(Json j) {
    final s = _o(j, 'summary') ?? const {};
    return ReturnsDay(
      date: _s(j, 'date'),
      bookings: _l(j, 'bookings').map(OpsBooking.fromJson).toList(),
      pax: _i(s, 'pax'),
      unchosen: _i(s, 'unchosen'),
      unconfirmed: _i(s, 'unconfirmed'),
    );
  }
}

class CheckInResult {
  final OpsBooking booking;
  final bool alreadyCheckedIn;
  const CheckInResult(this.booking, this.alreadyCheckedIn);
}

/// Guarantee case statuses (docs: Seamless Arrival Guarantee).
const guaranteeStatuses = ['on_track', 'at_risk', 'rebooked', 'overnight_provided', 'force_majeure', 'resolved'];

class OvernightInfo {
  final String partnerName;
  final int rooms;
  final double costPerRoom;
  const OvernightInfo(this.partnerName, this.rooms, this.costPerRoom);
}

class GuaranteeCase {
  final String id;
  final String bookingCode;
  final String cause; // flight_delay | force_majeure
  final String status;
  final String flightCode;
  final String scheduledArrival;
  final String? revisedArrival;
  final String originalBoat;
  final String? newBoat;
  final String? newBoatDate;
  final OvernightInfo? overnight;
  final double costAbsorbed;
  final String? lastNote;
  final DateTime updatedAt;

  /// Statuses this case may move to — decided by the server.
  final List<String> next;
  final OpsBooking? booking;

  const GuaranteeCase({
    required this.id,
    required this.bookingCode,
    required this.cause,
    required this.status,
    required this.flightCode,
    required this.scheduledArrival,
    required this.revisedArrival,
    required this.originalBoat,
    required this.newBoat,
    required this.newBoatDate,
    required this.overnight,
    required this.costAbsorbed,
    required this.lastNote,
    required this.updatedAt,
    required this.next,
    required this.booking,
  });

  factory GuaranteeCase.fromJson(Json j) {
    final o = _o(j, 'overnight');
    final notes = _l(j, 'notes');
    final b = _o(j, 'booking');
    return GuaranteeCase(
      id: _s(j, 'id'),
      bookingCode: _s(j, 'bookingCode'),
      cause: _s(j, 'cause'),
      status: _s(j, 'status'),
      flightCode: _s(j, 'flightCode'),
      scheduledArrival: _s(j, 'scheduledArrival'),
      revisedArrival: j['revisedArrival'] as String?,
      originalBoat: _s(j, 'originalBoat'),
      newBoat: j['newBoat'] as String?,
      newBoatDate: j['newBoatDate'] as String?,
      overnight: o == null ? null : OvernightInfo(_s(o, 'partnerName'), _i(o, 'rooms', 1), _d(o, 'costPerRoom')),
      costAbsorbed: _d(j, 'costAbsorbed'),
      lastNote: notes.isEmpty ? null : _s(notes.last, 'text'),
      updatedAt: DateTime.tryParse(_s(j, 'updatedAt'))?.toLocal() ?? DateTime.now(),
      next: (j['next'] as List? ?? const []).whereType<String>().toList(),
      booking: b == null ? null : OpsBooking.fromJson(b),
    );
  }
}

class ManifestRow {
  final String bookingCode;
  final String boatDate;
  final String boat;
  final String fullName;

  /// FULL passport / ID number — only shown on the manifest screen.
  final String idNumber;
  final String nationality;
  final String contactPhone;
  final DateTime? pierCheckIn;
  const ManifestRow({
    required this.bookingCode,
    required this.boatDate,
    required this.boat,
    required this.fullName,
    required this.idNumber,
    required this.nationality,
    required this.contactPhone,
    required this.pierCheckIn,
  });
  factory ManifestRow.fromJson(Json j) => ManifestRow(
        bookingCode: _s(j, 'bookingCode'),
        boatDate: _s(j, 'boatDate'),
        boat: _s(j, 'boat'),
        fullName: _s(j, 'fullName'),
        idNumber: _s(j, 'idNumber'),
        nationality: _s(j, 'nationality'),
        contactPhone: _s(j, 'contactPhone'),
        pierCheckIn: DateTime.tryParse(_s(j, 'pierCheckIn'))?.toLocal(),
      );
}

class ResortArrival {
  final String code;
  final String status;
  final String guest;
  final int pax;
  final String date;
  final String flightCode;
  final String scheduledArrival;
  final String boat;
  final String boatDate;
  final String returnDate;
  final String? guarantee;
  final int commission;
  const ResortArrival({
    required this.code,
    required this.status,
    required this.guest,
    required this.pax,
    required this.date,
    required this.flightCode,
    required this.scheduledArrival,
    required this.boat,
    required this.boatDate,
    required this.returnDate,
    required this.guarantee,
    required this.commission,
  });
  factory ResortArrival.fromJson(Json j) {
    final f = _o(j, 'flight') ?? const {};
    return ResortArrival(
      code: _s(j, 'code'),
      status: _s(j, 'status'),
      guest: _s(j, 'guest'),
      pax: _i(j, 'pax', 1),
      date: _s(j, 'date'),
      flightCode: _s(f, 'code'),
      scheduledArrival: _s(f, 'scheduledArrival'),
      boat: _s(j, 'boat'),
      boatDate: _s(j, 'boatDate'),
      returnDate: _s(j, 'returnDate'),
      guarantee: j['guarantee'] as String?,
      commission: _i(j, 'commission'),
    );
  }
}

class ResortArrivals {
  final String resort;
  final List<ResortArrival> arrivals;
  final int commissionTotal;
  const ResortArrivals(this.resort, this.arrivals, this.commissionTotal);
  factory ResortArrivals.fromJson(Json j) => ResortArrivals(
        _s(j, 'resort'),
        _l(j, 'arrivals').map(ResortArrival.fromJson).toList(),
        _i(j, 'commissionTotal'),
      );
}

// ============================================================== Guest side

/// Booking as a guest sees it (`PublicBooking`): no internal costs, IDs masked.
class GuestBooking {
  final String code;
  final String status; // pending_payment | confirmed | completed | cancelled
  final String? cancelReason; // payment_timeout | ops
  final String contactName;
  final String contactPhone;
  final List<Passenger> passengers;
  final String date;
  final String flightCode;
  final String scheduledArrival;
  final String boat;
  final String cutoff;
  final String returnDate;

  /// Boat leaving Koh Lipe on [returnDate] (B-2); null until the guest picks one.
  final String? returnBoat;
  final int pax;
  final int pricePerPerson;
  final int total;
  final int parkFeeDueOnSite;
  final String? resortSlug;
  final DateTime? holdExpiresAt;
  final DateTime? paidAt;
  final Map<CheckInPoint, CheckInMark> checkIn;

  /// Auto-Dispatch driver/van details at HDY Gate 4 (v8.0).
  final DispatchInfo? dispatch;

  /// Optional stay name / villa / room number (v8.0).
  final String? roomNumber;

  /// ISO timestamp when guest confirmed meeting the driver at Gate 4 (v8.0).
  final String? guestMetDriverAt;

  /// R-18: secret for this booking (from `createBooking` or an owner `booking()` read). Keep it in secure
  /// storage with the code; it unlocks full data and the guest actions. Never show it on the QR.
  final String? guestKey;

  /// R-22: money is owed back to the guest (paid after the hold lapsed, or paid twice).
  final bool refundDue;

  /// A2: `duplicate` (paid twice, trip still on) · `late_paid` / `too_late_today` (cancelled, full refund).
  final String? refundReason;

  /// A2: amount we will pay back, THB.
  final int? refundDueThb;

  /// A2: seconds left to pay, from the server clock — count down from this, not the phone's clock.
  final int? holdSecondsLeft;

  const GuestBooking({
    required this.code,
    required this.status,
    required this.cancelReason,
    required this.contactName,
    required this.contactPhone,
    required this.passengers,
    required this.date,
    required this.flightCode,
    required this.scheduledArrival,
    required this.boat,
    required this.cutoff,
    required this.returnDate,
    this.returnBoat,
    required this.pax,
    required this.pricePerPerson,
    required this.total,
    required this.parkFeeDueOnSite,
    required this.resortSlug,
    required this.holdExpiresAt,
    required this.paidAt,
    required this.checkIn,
    this.dispatch,
    this.roomNumber,
    this.guestMetDriverAt,
    this.guestKey,
    this.refundDue = false,
    this.refundReason,
    this.refundDueThb,
    this.holdSecondsLeft,
  });

  /// Same booking with the guest key attached (R-18).
  GuestBooking withGuestKey(String? key) =>
      key == null || key.isEmpty ? this : GuestBooking.fromJson({...toJson(), 'guestKey': key});

  bool get isPending => status == 'pending_payment';
  bool get isConfirmed => status == 'confirmed' || status == 'completed';

  factory GuestBooking.fromJson(Json j) {
    final contact = _o(j, 'contact') ?? const {};
    final flight = _o(j, 'flight') ?? const {};
    final quote = _o(j, 'quote') ?? const {};
    final source = _o(j, 'source') ?? const {};
    final ci = _o(j, 'checkIn') ?? const {};
    final payment = _o(j, 'payment') ?? const {};
    final disp = _o(j, 'dispatch');
    final telemetry = _o(j, 'telemetry');
    return GuestBooking(
      code: _s(j, 'code'),
      status: _s(j, 'status'),
      cancelReason: j['cancelReason'] as String?,
      contactName: _s(contact, 'name'),
      contactPhone: _s(contact, 'phone'),
      passengers: _l(j, 'passengers').map(Passenger.fromJson).toList(),
      date: _s(j, 'date'),
      flightCode: _s(flight, 'code'),
      scheduledArrival: _s(flight, 'scheduledArrival'),
      boat: _s(j, 'boat'),
      cutoff: _s(j, 'cutoff'),
      returnDate: _s(j, 'returnDate'),
      returnBoat:
          (j['returnBoat'] is String && (j['returnBoat'] as String).isNotEmpty) ? j['returnBoat'] as String : null,
      pax: _i(quote, 'pax', 1),
      pricePerPerson: _i(quote, 'pricePerPerson'),
      total: _i(quote, 'total'),
      parkFeeDueOnSite: _i(quote, 'parkFeeDueOnSite'),
      resortSlug: source['type'] == 'resort' ? source['resortSlug'] as String? : null,
      holdExpiresAt: DateTime.tryParse(_s(j, 'holdExpiresAt'))?.toLocal(),
      paidAt: DateTime.tryParse(_s(payment, 'paidAt'))?.toLocal(),
      checkIn: {
        for (final p in CheckInPoint.values)
          if (ci[p.name] is Map) p: CheckInMark.fromJson(Map<String, dynamic>.from(ci[p.name] as Map)),
      },
      dispatch: disp == null ? null : DispatchInfo.fromJson(disp),
      roomNumber:
          (j['roomNumber'] is String && (j['roomNumber'] as String).isNotEmpty) ? j['roomNumber'] as String : null,
      guestMetDriverAt: telemetry?['guestMetDriverAt'] as String?,
      guestKey: j['guestKey'] is String && (j['guestKey'] as String).isNotEmpty ? j['guestKey'] as String : null,
      refundDue: payment['refundDue'] == true,
      refundReason: payment['refundReason'] as String?,
      refundDueThb: payment['refundDueThb'] is num ? (payment['refundDueThb'] as num).toInt() : null,
      holdSecondsLeft: j['holdSecondsLeft'] is num ? (j['holdSecondsLeft'] as num).toInt() : null,
    );
  }

  Json toJson() => {
        'code': code,
        'status': status,
        if (cancelReason != null) 'cancelReason': cancelReason,
        'contact': {'name': contactName, 'phone': contactPhone},
        'passengers': [for (final p in passengers) p.toJson()],
        'date': date,
        'flight': {'code': flightCode, 'scheduledArrival': scheduledArrival},
        'boat': boat,
        'cutoff': cutoff,
        'returnDate': returnDate,
        if (returnBoat != null) 'returnBoat': returnBoat,
        'quote': {
          'pax': pax,
          'pricePerPerson': pricePerPerson,
          'total': total,
          'parkFeeDueOnSite': parkFeeDueOnSite,
        },
        if (resortSlug != null) 'source': {'type': 'resort', 'resortSlug': resortSlug},
        if (holdExpiresAt != null) 'holdExpiresAt': holdExpiresAt!.toUtc().toIso8601String(),
        if (paidAt != null || refundDue)
          'payment': {
            if (paidAt != null) 'paidAt': paidAt!.toUtc().toIso8601String(),
            if (refundDue) 'refundDue': true,
            if (refundReason != null) 'refundReason': refundReason,
            if (refundDueThb != null) 'refundDueThb': refundDueThb,
          },
        'checkIn': {for (final e in checkIn.entries) e.key.name: e.value.toJson()},
        if (dispatch != null) 'dispatch': dispatch!.toJson(),
        if (roomNumber != null) 'roomNumber': roomNumber,
        if (guestMetDriverAt != null) 'telemetry': {'guestMetDriverAt': guestMetDriverAt},
        if (guestKey != null) 'guestKey': guestKey,
      };
}

/// Guarantee status as the guest sees it (from GET /bookings/:code).
class GuestGuarantee {
  final String status;
  final String? newBoat;
  final String? newBoatDate;
  final String? overnight; // partner name
  const GuestGuarantee({required this.status, this.newBoat, this.newBoatDate, this.overnight});
  factory GuestGuarantee.fromJson(Json j) => GuestGuarantee(
        status: _s(j, 'status'),
        newBoat: j['newBoat'] as String?,
        newBoatDate: j['newBoatDate'] as String?,
        overnight: j['overnight'] as String?,
      );

  Json toJson() => {
        'status': status,
        if (newBoat != null) 'newBoat': newBoat,
        if (newBoatDate != null) 'newBoatDate': newBoatDate,
        if (overnight != null) 'overnight': overnight,
      };
}

class BookingView {
  final GuestBooking booking;
  final GuestGuarantee? guarantee;

  /// R-18: `owner` (full data, [GuestBooking.guestKey] set) or `public` (names and phone masked).
  final String access;
  const BookingView(this.booking, this.guarantee, {this.access = 'owner'});

  bool get isOwner => access == 'owner';

  factory BookingView.fromJson(Json j) {
    final g = _o(j, 'guarantee');
    final key = j['guestKey'] as String?;
    return BookingView(
      GuestBooking.fromJson(_o(j, 'booking') ?? const {}).withGuestKey(key),
      g == null ? null : GuestGuarantee.fromJson(g),
      access: j['access'] as String? ?? 'owner',
    );
  }

  Json toJson() => {
        'booking': booking.toJson(),
        if (guarantee != null) 'guarantee': guarantee!.toJson(),
        'access': access,
        if (booking.guestKey != null) 'guestKey': booking.guestKey,
      };

  /// Boat/date the guest will actually take after any rebooking.
  String get effectiveBoat => guarantee?.newBoat ?? booking.boat;
  String get effectiveDate => guarantee?.newBoatDate ?? booking.date;
}

class Me {
  final User user;
  final List<GuestBooking> bookings;
  const Me(this.user, this.bookings);
}

class Eligibility {
  final String flightCode;
  final String? scheduledArrival;
  final bool eligible;
  final String? boat;
  final String? cutoff;
  final String? reason; // unknown_flight | lands_after_cutoff
  final String latestCutoff;
  const Eligibility({
    required this.flightCode,
    required this.scheduledArrival,
    required this.eligible,
    required this.boat,
    required this.cutoff,
    required this.reason,
    required this.latestCutoff,
  });
  factory Eligibility.fromJson(Json j) => Eligibility(
        flightCode: _s(j, 'flightCode'),
        scheduledArrival: j['scheduledArrival'] as String?,
        eligible: j['eligible'] == true,
        boat: j['boat'] as String?,
        cutoff: j['cutoff'] as String?,
        reason: j['reason'] as String?,
        latestCutoff: _s(j, 'latestCutoff'),
      );
}

class FlightAvailability {
  final String date;
  final Eligibility eligibility;
  final String lastGuaranteedBoat;
  final int quota;
  final int seatsLeft;

  /// R-21: [date] is today and it's too late to send the van for this flight (booking → `too_late_today`).
  final bool tooLateToday;
  const FlightAvailability({
    required this.date,
    required this.eligibility,
    required this.lastGuaranteedBoat,
    required this.quota,
    required this.seatsLeft,
    this.tooLateToday = false,
  });
  factory FlightAvailability.fromJson(Json j) => FlightAvailability(
        date: _s(j, 'date'),
        eligibility: Eligibility.fromJson(_o(j, 'eligibility') ?? const {}),
        lastGuaranteedBoat: _s(j, 'lastGuaranteedBoat'),
        quota: _i(j, 'quota'),
        seatsLeft: _i(j, 'seatsLeft'),
        tooLateToday: j['tooLateToday'] == true,
      );
}

class KnownFlight {
  final String code;
  final String airline;
  final String from;
  final String arrive;
  final Eligibility eligibility;

  /// The airline's own booking site (V-12). SEATOO doesn't sell air tickets.
  final String? airlineUrl;

  /// SEATOO seats left on this flight on the requested date.
  final int seatsLeft;

  /// R-21: the requested date is today and it's too late to send the van for this flight.
  final bool tooLateToday;
  const KnownFlight(this.code, this.airline, this.from, this.arrive, this.eligibility,
      {this.airlineUrl, this.seatsLeft = 0, this.tooLateToday = false});
  factory KnownFlight.fromJson(Json j) {
    final f = _o(j, 'flight') ?? const {};
    return KnownFlight(_s(f, 'code'), _s(f, 'airline'), _s(f, 'from'), _s(f, 'arrive'),
        Eligibility.fromJson(_o(j, 'eligibility') ?? const {}),
        airlineUrl: j['airlineUrl'] as String?, seatsLeft: _i(j, 'seatsLeft'), tooLateToday: j['tooLateToday'] == true);
  }
}

/// Text in both languages.
class LText {
  final String th;
  final String en;
  const LText(this.th, this.en);
  factory LText.fromJson(Json? j) => LText(_s(j ?? const {}, 'th'), _s(j ?? const {}, 'en'));
  Json toJson() => {'th': th, 'en': en};
  String of(String lang) => lang == 'th' ? th : en;
}

/// Koh Lipe sea forecast day (V-8). Label `seaLabel('sea.' + level)`, colour `seaTone('sea', level)`.
class SeaDay {
  final String date;
  final double waveHeightMaxM;
  final String level;
  const SeaDay(this.date, this.waveHeightMaxM, this.level);
  factory SeaDay.fromJson(Json j) => SeaDay(_s(j, 'date'), _d(j, 'waveHeightMaxM'), _s(j, 'level', 'calm'));
}

/// Sea report (V-8). Guidance only: boat operators decide sailings. Empty `days` → `sea.unavailable`.
class SeaReport {
  final String season;
  final List<SeaDay> days;
  final String updatedAt;

  /// Island route id (I-1), e.g. `lipe`.
  final String route;
  const SeaReport(this.season, this.days, this.updatedAt, {this.route = 'lipe'});
  factory SeaReport.fromJson(Json j) => SeaReport(
        _s(j, 'season', 'high'),
        _l(j, 'days').map(SeaDay.fromJson).toList(),
        _s(j, 'updatedAt'),
        route: _s(j, 'route', 'lipe'),
      );
}

/// Distinct beach / area zone on an island (e.g. Pattaya Beach on Koh Lipe, Kai Bae / White Sand on Koh Chang).
class IslandZone {
  final String id;
  final LText name;
  final LText vibe;
  final LText? transferNote;
  const IslandZone(this.id, this.name, this.vibe, {this.transferNote});
  factory IslandZone.fromJson(Json j) => IslandZone(
        _s(j, 'id'),
        LText.fromJson(_o(j, 'name')),
        LText.fromJson(_o(j, 'vibe')),
        transferNote: _o(j, 'transferNote') == null ? null : LText.fromJson(_o(j, 'transferNote')),
      );
}

/// Airport guests usually fly into for an island.
class IslandAirport {
  final String code;
  final LText name;
  const IslandAirport(this.code, this.name);
  factory IslandAirport.fromJson(Json j) => IslandAirport(_s(j, 'code'), LText.fromJson(_o(j, 'name')));
}

/// What a `live` island sells today (`IslandRoute.offer`). Null for `soon` / `info` islands — never a price for those.
class LiveOffer {
  final int priceThb;
  final LText parkName;
  final int parkFeeForeignThb;
  final int parkFeeThaiThb;

  /// Latest scheduled landing (HH:MM) that makes the last guaranteed boat.
  final String cutoff;
  final String lastBoat;

  /// Usual van time airport → pier and boat time pier → island, minutes.
  final int vanMin;
  final int boatMin;

  /// Guarantee: most we arrange or reimburse for one night near the pier, per room.
  final int overnightCapThb;
  const LiveOffer({
    required this.priceThb,
    required this.parkName,
    required this.parkFeeForeignThb,
    required this.parkFeeThaiThb,
    required this.cutoff,
    required this.lastBoat,
    required this.vanMin,
    required this.boatMin,
    required this.overnightCapThb,
  });
  factory LiveOffer.fromJson(Json j) => LiveOffer(
        priceThb: _i(j, 'priceThb'),
        parkName: LText.fromJson(_o(j, 'parkName')),
        parkFeeForeignThb: _i(j, 'parkFeeForeignThb'),
        parkFeeThaiThb: _i(j, 'parkFeeThaiThb'),
        cutoff: _s(j, 'cutoff'),
        lastBoat: _s(j, 'lastBoat'),
        vanMin: _i(j, 'vanMin'),
        boatMin: _i(j, 'boatMin'),
        overnightCapThb: _i(j, 'overnightCapThb'),
      );
}

/// Island route (I-1, plan v9). Only `isLive` routes can be booked; others are info + waitlist.
class IslandRoute {
  final String id;
  final LText island;
  final LText province;
  final String region;

  /// Launch wave; null for information-only islands (`status == 'info'`).
  final int? wave;
  final String status;

  /// Airports with their names (W6-API). [airports] keeps the codes only.
  final List<IslandAirport> airportInfo;
  final LText pier;
  final LText summary;
  final List<IslandZone> zones;

  /// High-season months (1–12) for the island's sea — the same source as the website's "best season".
  final List<int> highSeasonMonths;

  /// Price, park, van/boat times and the guarantee room cap — `live` routes only.
  final LiveOffer? offer;
  const IslandRoute(
    this.id,
    this.island,
    this.province,
    this.region,
    this.wave,
    this.status,
    this.airportInfo,
    this.pier,
    this.summary, {
    this.zones = const [],
    this.highSeasonMonths = const [],
    this.offer,
  });

  /// IATA codes, e.g. `['HDY']`.
  List<String> get airports => airportInfo.map((a) => a.code).toList();
  bool get isLive => status == 'live';

  /// On the launch plan: guests can join the waitlist.
  bool get takesWaitlist => status == 'soon';

  /// Travel information only — no booking, no waitlist (Koh Chang).
  bool get isInfoOnly => status == 'info';
  factory IslandRoute.fromJson(Json j) => IslandRoute(
        _s(j, 'id'),
        LText.fromJson(_o(j, 'island')),
        LText.fromJson(_o(j, 'province')),
        _s(j, 'region'),
        (j['wave'] as num?)?.toInt(),
        _s(j, 'status', 'soon'),
        _l(j, 'airports').map(IslandAirport.fromJson).toList(),
        LText.fromJson(_o(j, 'pier')),
        LText.fromJson(_o(j, 'summary')),
        zones: _l(j, 'zones').map(IslandZone.fromJson).toList(),
        highSeasonMonths:
            ((j['highSeasonMonths'] as List?) ?? const []).whereType<num>().map((m) => m.toInt()).toList(),
        offer: _o(j, 'offer') == null ? null : LiveOffer.fromJson(_o(j, 'offer')!),
      );
}

class GuideArticle {
  final String slug;
  final LText title;
  final String image;
  const GuideArticle(this.slug, this.title, this.image);
  factory GuideArticle.fromJson(Json j) => GuideArticle(_s(j, 'slug'), LText.fromJson(_o(j, 'title')), _s(j, 'image'));
}

/// Curated partner ("SEATOO Picked"); the guest books directly via WhatsApp.
class PartnerListing {
  final String id;
  final String kind;
  final String name;
  final LText summary;
  final LText area;
  final int? priceFrom;
  final String? whatsapp;
  final String? image;
  const PartnerListing(this.id, this.kind, this.name, this.summary, this.area,
      {this.priceFrom, this.whatsapp, this.image});
  factory PartnerListing.fromJson(Json j) => PartnerListing(
        _s(j, 'id'),
        _s(j, 'kind'),
        _s(j, 'name'),
        LText.fromJson(_o(j, 'summary')),
        LText.fromJson(_o(j, 'area')),
        priceFrom: (j['priceFrom'] as num?)?.toInt(),
        whatsapp: j['whatsapp'] as String?,
        image: j['image'] as String?,
      );
}

/// "What to do on Koh Lipe" section (V-4): journal guides + curated partners for one topic.
class GuideSection {
  final String kind;
  final LText title;
  final List<GuideArticle> articles;
  final List<PartnerListing> partners;
  const GuideSection(this.kind, this.title, this.articles, this.partners);
  factory GuideSection.fromJson(Json j) => GuideSection(
        _s(j, 'kind'),
        LText.fromJson(_o(j, 'title')),
        _l(j, 'articles').map(GuideArticle.fromJson).toList(),
        _l(j, 'partners').map(PartnerListing.fromJson).toList(),
      );
}

class Quote {
  final int pax;
  final int pricePerPerson;
  final int total;
  final int parkFeeDueOnSite;
  final int priceUsdDisplay;
  final List<String> includedEn;
  final List<String> includedTh;
  const Quote({
    required this.pax,
    required this.pricePerPerson,
    required this.total,
    required this.parkFeeDueOnSite,
    required this.priceUsdDisplay,
    required this.includedEn,
    required this.includedTh,
  });
  factory Quote.fromJson(Json j) {
    final p = _o(j, 'product') ?? const {};
    final inc = _l(p, 'included');
    return Quote(
      pax: _i(j, 'pax', 1),
      pricePerPerson: _i(j, 'pricePerPerson'),
      total: _i(j, 'total'),
      parkFeeDueOnSite: _i(j, 'parkFeeDueOnSite'),
      priceUsdDisplay: _i(p, 'priceUsdDisplay'),
      includedEn: inc.map((e) => _s(e, 'en')).toList(),
      includedTh: inc.map((e) => _s(e, 'th')).toList(),
    );
  }
}

class NewPassenger {
  final String fullName;
  final String idNumber;
  final String nationality; // TH | INTL
  const NewPassenger(this.fullName, this.idNumber, this.nationality);
  Json toJson() => {'fullName': fullName, 'idNumber': idNumber, 'nationality': nationality};
}

/// `POST /bookings/{code}/gate-feedback` answer.
class GateFeedbackResult {
  final GuestBooking booking;

  /// `needs_help`: ops have the alert (sent now or already sent recently). False = it could not be delivered.
  final bool opsNotified;

  /// `needs_help`: ops were already alerted for this booking a moment ago, so no new alert was sent.
  final bool alreadyAlerted;
  const GateFeedbackResult(this.booking, {this.opsNotified = false, this.alreadyAlerted = false});
}

class PayResult {
  final String status; // successful | pending | failed | ...
  /// Stripe Checkout page (live mode).
  final String? checkoutUrl;
  final String? failureMessage;
  const PayResult(this.status, this.checkoutUrl, this.failureMessage);
}

// ============================================================== Marketplace Catalog (v10.1)

class CatalogOption {
  final String id;
  final LText name;
  final LText description;
  final int priceThb;
  final String unit; // person | boat | night | group
  final int? maxPax;
  final LText? tag;

  const CatalogOption({
    required this.id,
    required this.name,
    required this.description,
    required this.priceThb,
    required this.unit,
    this.maxPax,
    this.tag,
  });

  factory CatalogOption.fromJson(Json j) => CatalogOption(
        id: _s(j, 'id'),
        name: LText.fromJson(_o(j, 'name')),
        description: LText.fromJson(_o(j, 'description')),
        priceThb: _i(j, 'priceThb'),
        unit: _s(j, 'unit', 'person'),
        maxPax: j['maxPax'] is num ? (j['maxPax'] as num).toInt() : null,
        tag: _o(j, 'tag') == null ? null : LText.fromJson(_o(j, 'tag')),
      );

  /// Auto Per-Person Math: calculates total, effective price/person & boats needed for [pax].
  ({int totalThb, int perPersonThb, int boatsNeeded}) priceFor(int pax) {
    final n = pax < 1 ? 1 : pax;
    if (unit == 'boat' || unit == 'group') {
      final cap = (maxPax ?? 4) < 1 ? 4 : (maxPax ?? 4);
      final boats = (n + cap - 1) ~/ cap;
      final total = priceThb * boats;
      return (totalThb: total, perPersonThb: (total / n).round(), boatsNeeded: boats);
    }
    return (totalThb: priceThb * n, perPersonThb: priceThb, boatsNeeded: 1);
  }
}

class CatalogItineraryStep {
  final String time;
  final LText title;
  final LText detail;

  const CatalogItineraryStep({required this.time, required this.title, required this.detail});

  factory CatalogItineraryStep.fromJson(Json j) => CatalogItineraryStep(
        time: _s(j, 'time'),
        title: LText.fromJson(_o(j, 'title')),
        detail: LText.fromJson(_o(j, 'detail')),
      );
}

class CatalogItem {
  final String slug;
  final String routeId;
  final String kind; // transfer | stay | activity
  final String category;
  final String confirmation; // instant | request
  final LText title;
  final LText subtitle;
  final LText summary;
  final String image;
  final List<String> gallery;
  final int priceFrom;
  final String unit;

  /// Only from SEATOO verified reviews (≥ 5). Null = no rating yet — show nothing (GL-1).
  final double? rating;
  final int? reviews;

  /// Guests can pay for this now. False = show "enquire" only (GL-2).
  final bool bookable;

  /// R-24: can't be booked yet — prices are 0; show "Ask on WhatsApp", never a price or confirmation time.
  final bool priceOnRequest;
  final LText duration;
  final LText? routeLabel;
  final String? zoneId;
  final List<String> zoneIds;
  final LText? zoneLabel;
  final String? beachKey;
  final LText? beachLabel;
  final bool arrivalGuarantee;
  final bool usesParkPass;
  final List<LText> badges;
  final List<LText> highlights;
  final List<LText> included;
  final List<LText> excluded;
  final List<CatalogItineraryStep> itinerary;
  final LText meetingPoint;
  final LText weatherPromise;
  final LText cancellationPolicy;
  final List<CatalogOption> options;
  final String? directBookHref;
  final String? resortSlug;

  const CatalogItem({
    required this.slug,
    required this.routeId,
    required this.kind,
    required this.category,
    required this.confirmation,
    required this.title,
    required this.subtitle,
    required this.summary,
    required this.image,
    required this.gallery,
    required this.priceFrom,
    required this.unit,
    this.rating,
    this.reviews,
    this.bookable = false,
    this.priceOnRequest = false,
    required this.duration,
    this.routeLabel,
    this.zoneId,
    this.zoneIds = const [],
    this.zoneLabel,
    this.beachKey,
    this.beachLabel,
    this.arrivalGuarantee = false,
    this.usesParkPass = false,
    required this.badges,
    required this.highlights,
    required this.included,
    required this.excluded,
    required this.itinerary,
    required this.meetingPoint,
    required this.weatherPromise,
    required this.cancellationPolicy,
    required this.options,
    this.directBookHref,
    this.resortSlug,
  });

  factory CatalogItem.fromJson(Json j) => CatalogItem(
        slug: _s(j, 'slug'),
        routeId: _s(j, 'routeId', 'lipe'),
        kind: _s(j, 'kind'),
        category: _s(j, 'category'),
        confirmation: _s(j, 'confirmation', 'instant'),
        title: LText.fromJson(_o(j, 'title')),
        subtitle: LText.fromJson(_o(j, 'subtitle')),
        summary: LText.fromJson(_o(j, 'summary')),
        image: _s(j, 'image'),
        gallery: (j['gallery'] as List? ?? const []).whereType<String>().toList(),
        priceFrom: _i(j, 'priceFrom'),
        unit: _s(j, 'unit', 'person'),
        rating: (j['rating'] as num?)?.toDouble(),
        reviews: (j['reviews'] as num?)?.toInt(),
        bookable: j['bookable'] == true,
        priceOnRequest: j['priceOnRequest'] == true,
        duration: LText.fromJson(_o(j, 'duration')),
        routeLabel: _o(j, 'routeLabel') == null ? null : LText.fromJson(_o(j, 'routeLabel')),
        zoneId: j['zoneId'] as String?,
        zoneIds: (j['zoneIds'] as List? ?? const []).whereType<String>().toList(),
        zoneLabel: _o(j, 'zoneLabel') == null ? null : LText.fromJson(_o(j, 'zoneLabel')),
        beachKey: j['beachKey'] as String?,
        beachLabel: _o(j, 'beachLabel') == null ? null : LText.fromJson(_o(j, 'beachLabel')),
        arrivalGuarantee: j['arrivalGuarantee'] == true,
        usesParkPass: j['usesParkPass'] == true,
        badges: _l(j, 'badges').map(LText.fromJson).toList(),
        highlights: _l(j, 'highlights').map(LText.fromJson).toList(),
        included: _l(j, 'included').map(LText.fromJson).toList(),
        excluded: _l(j, 'excluded').map(LText.fromJson).toList(),
        itinerary: _l(j, 'itinerary').map(CatalogItineraryStep.fromJson).toList(),
        meetingPoint: LText.fromJson(_o(j, 'meetingPoint')),
        weatherPromise: LText.fromJson(_o(j, 'weatherPromise')),
        cancellationPolicy: LText.fromJson(_o(j, 'cancellationPolicy')),
        options: _l(j, 'options').map(CatalogOption.fromJson).toList(),
        directBookHref: j['directBookHref'] as String?,
        resortSlug: j['resortSlug'] as String?,
      );
}

// ============================================================== Unified Trip Cart & Orders (v10.1 Phase 2)

class CartLineDraft {
  final String id;
  final String itemSlug;
  final String optionId;
  final String kind; // transfer | stay | activity
  final LText title;
  final LText optionName;
  final String image;
  final String date;
  final int pax;
  final String unit;
  final int lineTotalThb;
  final int perPersonThb;
  final bool usesParkPass;

  const CartLineDraft({
    required this.id,
    required this.itemSlug,
    required this.optionId,
    required this.kind,
    required this.title,
    required this.optionName,
    required this.image,
    required this.date,
    required this.pax,
    required this.unit,
    required this.lineTotalThb,
    required this.perPersonThb,
    required this.usesParkPass,
  });

  CartLineDraft copyWith({String? date, int? pax, int? lineTotalThb, int? perPersonThb}) => CartLineDraft(
        id: id,
        itemSlug: itemSlug,
        optionId: optionId,
        kind: kind,
        title: title,
        optionName: optionName,
        image: image,
        date: date ?? this.date,
        pax: pax ?? this.pax,
        unit: unit,
        lineTotalThb: lineTotalThb ?? this.lineTotalThb,
        perPersonThb: perPersonThb ?? this.perPersonThb,
        usesParkPass: usesParkPass,
      );

  Json toOrderLineJson() => {
        'id': id,
        'itemSlug': itemSlug,
        'optionId': optionId,
        'date': date,
        'pax': pax,
      };
}

class ParkPassDedup {
  final bool applies;
  final int coveredItemCount;
  final String? firstDate;
  final String? validUntil;
  final int savedIntlPerPax;
  final int savedThaiPerPax;

  const ParkPassDedup({
    required this.applies,
    required this.coveredItemCount,
    this.firstDate,
    this.validUntil,
    required this.savedIntlPerPax,
    required this.savedThaiPerPax,
  });

  factory ParkPassDedup.fromJson(Json j) => ParkPassDedup(
        applies: j['applies'] == true,
        coveredItemCount: _i(j, 'coveredItemCount'),
        firstDate: j['firstDate'] as String?,
        validUntil: j['validUntil'] as String?,
        savedIntlPerPax: _i(j, 'savedIntlPerPax'),
        savedThaiPerPax: _i(j, 'savedThaiPerPax'),
      );

  Json toJson() => {
        'applies': applies,
        'coveredItemCount': coveredItemCount,
        if (firstDate != null) 'firstDate': firstDate,
        if (validUntil != null) 'validUntil': validUntil,
        'savedIntlPerPax': savedIntlPerPax,
        'savedThaiPerPax': savedThaiPerPax,
      };
}

class VoucherBriefing {
  final String meetingTime;
  final LText pickupSpot;
  final List<LText> checklist;
  final String conciergePhone;
  final String conciergeWhatsapp;
  final LText operatorNote;

  const VoucherBriefing({
    required this.meetingTime,
    required this.pickupSpot,
    required this.checklist,
    required this.conciergePhone,
    required this.conciergeWhatsapp,
    required this.operatorNote,
  });

  factory VoucherBriefing.fromJson(Json j) => VoucherBriefing(
        meetingTime: _s(j, 'meetingTime'),
        pickupSpot: LText.fromJson(_o(j, 'pickupSpot')),
        checklist: _l(j, 'checklist').map(LText.fromJson).toList(),
        conciergePhone: _s(j, 'conciergePhone'),
        conciergeWhatsapp: _s(j, 'conciergeWhatsapp'),
        operatorNote: LText.fromJson(_o(j, 'operatorNote')),
      );

  Json toJson() => {
        'meetingTime': meetingTime,
        'pickupSpot': pickupSpot.toJson(),
        'checklist': checklist.map((e) => e.toJson()).toList(),
        'conciergePhone': conciergePhone,
        'conciergeWhatsapp': conciergeWhatsapp,
        'operatorNote': operatorNote.toJson(),
      };
}

class OrderVoucher {
  final String voucherCode;
  final String lineId;
  final String kind; // transfer | activity | stay
  final String color; // navy | teal | sand
  final String status; // issued | redeemed | cancelled
  final String itemSlug;
  final LText title;
  final LText optionName;
  final String date;
  final int pax;
  final String unit;
  final int lineTotalThb;
  final String image;
  final LText meetingPoint;
  final LText weatherPromise;
  final VoucherBriefing briefing;

  const OrderVoucher({
    required this.voucherCode,
    required this.lineId,
    required this.kind,
    required this.color,
    required this.status,
    required this.itemSlug,
    required this.title,
    required this.optionName,
    required this.date,
    required this.pax,
    required this.unit,
    required this.lineTotalThb,
    required this.image,
    required this.meetingPoint,
    required this.weatherPromise,
    required this.briefing,
  });

  factory OrderVoucher.fromJson(Json j) => OrderVoucher(
        voucherCode: _s(j, 'voucherCode'),
        lineId: _s(j, 'lineId'),
        kind: _s(j, 'kind', 'activity'),
        color: _s(j, 'color', 'teal'),
        status: _s(j, 'status', 'issued'),
        itemSlug: _s(j, 'itemSlug'),
        title: LText.fromJson(_o(j, 'title')),
        optionName: LText.fromJson(_o(j, 'optionName')),
        date: _s(j, 'date'),
        pax: _i(j, 'pax', 1),
        unit: _s(j, 'unit', 'person'),
        lineTotalThb: _i(j, 'lineTotalThb'),
        image: _s(j, 'image'),
        meetingPoint: LText.fromJson(_o(j, 'meetingPoint')),
        weatherPromise: LText.fromJson(_o(j, 'weatherPromise')),
        briefing: VoucherBriefing.fromJson(_o(j, 'briefing') ?? const {}),
      );

  Json toJson() => {
        'voucherCode': voucherCode,
        'lineId': lineId,
        'kind': kind,
        'color': color,
        'status': status,
        'itemSlug': itemSlug,
        'title': title.toJson(),
        'optionName': optionName.toJson(),
        'date': date,
        'pax': pax,
        'unit': unit,
        'lineTotalThb': lineTotalThb,
        'image': image,
        'meetingPoint': meetingPoint.toJson(),
        'weatherPromise': weatherPromise.toJson(),
        'briefing': briefing.toJson(),
      };
}

class MarketplaceOrder {
  final String code;
  final String status; // pending_payment | confirmed | cancelled
  final String createdAt;
  final String contactName;
  final String contactPhone;
  final String? contactEmail;
  final int subtotalThb;
  final double bundleDiscountRate;
  final int bundleDiscountThb;
  final int totalThb;
  final ParkPassDedup parkPassDedup;
  final List<OrderVoucher> vouchers;
  final int itemCount;

  const MarketplaceOrder({
    required this.code,
    required this.status,
    required this.createdAt,
    required this.contactName,
    required this.contactPhone,
    this.contactEmail,
    required this.subtotalThb,
    required this.bundleDiscountRate,
    required this.bundleDiscountThb,
    required this.totalThb,
    required this.parkPassDedup,
    required this.vouchers,
    required this.itemCount,
  });

  bool get isConfirmed => status == 'confirmed';
  bool get isPending => status == 'pending_payment';

  factory MarketplaceOrder.fromJson(Json j) {
    final c = _o(j, 'contact') ?? const {};
    final p = _o(j, 'pricing') ?? const {};
    final items = _l(j, 'items');
    final vouchers = _l(j, 'vouchers').map(OrderVoucher.fromJson).toList();
    return MarketplaceOrder(
      code: _s(j, 'code'),
      status: _s(j, 'status', 'pending_payment'),
      createdAt: _s(j, 'createdAt'),
      contactName: _s(c, 'name'),
      contactPhone: _s(c, 'phone'),
      contactEmail: c['email'] as String?,
      subtotalThb: _i(p, 'subtotalThb'),
      bundleDiscountRate: _d(p, 'bundleDiscountRate'),
      bundleDiscountThb: _i(p, 'bundleDiscountThb'),
      totalThb: _i(p, 'totalThb'),
      parkPassDedup: ParkPassDedup.fromJson(_o(j, 'parkPassDedup') ?? const {}),
      vouchers: vouchers,
      itemCount: items.isNotEmpty ? items.length : vouchers.length,
    );
  }

  Json toJson() => {
        'code': code,
        'status': status,
        'createdAt': createdAt,
        'contact': {
          'name': contactName,
          'phone': contactPhone,
          if (contactEmail != null) 'email': contactEmail,
        },
        'pricing': {
          'subtotalThb': subtotalThb,
          'bundleDiscountRate': bundleDiscountRate,
          'bundleDiscountThb': bundleDiscountThb,
          'totalThb': totalThb,
        },
        'parkPassDedup': parkPassDedup.toJson(),
        'vouchers': vouchers.map((v) => v.toJson()).toList(),
      };
}

// ============================================================== Partner Ops Vouchers (v10.1 Phase 3)

class OpsVoucherRow {
  final String orderCode;
  final String voucherCode;
  final String kind; // transfer | activity | stay
  final String color; // navy | teal | sand
  final String status; // issued | redeemed | cancelled
  final String operatorStatus; // pending_ack | accepted | picked_up | completed
  final LText title;
  final LText optionName;
  final String date;
  final int pax;
  final String guestName;
  final LText meetingPoint;
  final String meetingTime;
  final int lineTotalThb;
  final String? redeemedAt;
  final String? redeemedBy;

  const OpsVoucherRow({
    required this.orderCode,
    required this.voucherCode,
    required this.kind,
    required this.color,
    required this.status,
    required this.operatorStatus,
    required this.title,
    required this.optionName,
    required this.date,
    required this.pax,
    required this.guestName,
    required this.meetingPoint,
    required this.meetingTime,
    required this.lineTotalThb,
    this.redeemedAt,
    this.redeemedBy,
  });

  bool get isRedeemed => status == 'redeemed';

  factory OpsVoucherRow.fromJson(Json j) => OpsVoucherRow(
        orderCode: _s(j, 'orderCode'),
        voucherCode: _s(j, 'voucherCode'),
        kind: _s(j, 'kind', 'activity'),
        color: _s(j, 'color', 'teal'),
        status: _s(j, 'status', 'issued'),
        operatorStatus: _s(j, 'operatorStatus', 'pending_ack'),
        title: LText.fromJson(_o(j, 'title')),
        optionName: LText.fromJson(_o(j, 'optionName')),
        date: _s(j, 'date'),
        pax: _i(j, 'pax', 1),
        guestName: _s(j, 'guestName'),
        meetingPoint: LText.fromJson(_o(j, 'meetingPoint')),
        meetingTime: _s(j, 'meetingTime'),
        lineTotalThb: _i(j, 'lineTotalThb'),
        redeemedAt: j['redeemedAt'] as String?,
        redeemedBy: j['redeemedBy'] as String?,
      );
}

class VoucherRedeemResult {
  final bool redeemed;
  final bool alreadyRedeemed;
  final String orderCode;
  final String guestName;
  final OrderVoucher voucher;

  const VoucherRedeemResult({
    required this.redeemed,
    required this.alreadyRedeemed,
    required this.orderCode,
    required this.guestName,
    required this.voucher,
  });

  factory VoucherRedeemResult.fromJson(Json j) => VoucherRedeemResult(
        redeemed: j['redeemed'] == true,
        alreadyRedeemed: j['alreadyRedeemed'] == true,
        orderCode: _s(j, 'orderCode'),
        guestName: _s(j, 'guestName'),
        voucher: OrderVoucher.fromJson(_o(j, 'voucher') ?? const {}),
      );
}
