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

enum UserRole { traveler, driver, pier, captain, shop, resort, brand, admin, unknown }

UserRole parseRole(String? v) =>
    UserRole.values.firstWhere((r) => r.name == v, orElse: () => UserRole.unknown);

class User {
  final String id;
  final String phone;
  final String name;
  final UserRole role;
  final String? resortSlug;

  const User({required this.id, required this.phone, required this.name, required this.role, this.resortSlug});

  factory User.fromJson(Json j) => User(
        id: _s(j, 'id'),
        phone: _s(j, 'phone'),
        name: _s(j, 'name'),
        role: parseRole(j['role'] as String?),
        resortSlug: j['resortSlug'] as String?,
      );

  /// Roles that use the SEATOO Partner app.
  bool get isPartner => role == UserRole.pier || role == UserRole.resort || role == UserRole.admin || role == UserRole.driver;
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
}

enum CheckInPoint { airport, pier, beach }

class CheckInMark {
  final DateTime at;
  final String by;
  const CheckInMark(this.at, this.by);
  factory CheckInMark.fromJson(Json j) => CheckInMark(DateTime.tryParse(_s(j, 'at'))?.toLocal() ?? DateTime.now(), _s(j, 'by'));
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
  });

  factory OpsBooking.fromJson(Json j) {
    final contact = _o(j, 'contact') ?? const {};
    final flight = _o(j, 'flight') ?? const {};
    final quote = _o(j, 'quote') ?? const {};
    final source = _o(j, 'source') ?? const {};
    final ci = _o(j, 'checkIn') ?? const {};
    final payment = _o(j, 'payment') ?? const {};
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
  factory OpsBookingRow.fromJson(Json j) =>
      OpsBookingRow(OpsBooking.fromJson(_o(j, 'booking') ?? const {}), EffectiveTrip.fromJson(_o(j, 'trip') ?? const {}));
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
