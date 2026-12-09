# Contracts (PM ดูแล)

> **สัญญาที่เครื่องอ่านได้: `docs/api/openapi.yaml`** (ใช้ generate Dart client ของ 2 แอป) — ถ้าไฟล์นี้กับ OpenAPI ไม่ตรงกัน ให้ยึด OpenAPI + โค้ด

สัญญาระหว่าง `packages/*`, `/api/*` และ 3 กลุ่ม (รวม SEATOO App ในอนาคต) — เปลี่ยนเมื่อไหร่ต้องอัปเดตที่นี่ก่อนส่งงานให้ subagent

## Packages

### `@seatoo/domain` (pure TS — ใช้ได้ทุกที่ รวม `"use client"` และแอปมือถือ)

| Module                       | ใช้ทำอะไร                                                                                                                                                                                                                                      |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `concierge`                  | สินค้าเดียว `CONCIERGE` (3,400฿/คน, คอมรีสอร์ต 10%, สิ่งที่รวม/ไม่รวม), `guestTotal(pax)` (ราคาที่แขกจ่าย), `clampPax()`, `CUTOFF_CONFIG`, `connectionCutoff()`, `eligibilityFor()`, `eligibleFlights()`, `QUOTA_PER_FLIGHT` (=4), type `ConciergeBooking` |
| `guarantee`                  | type `GuaranteeCase` / `GuaranteeStatus`, `allowedNextStatuses()`, `canTransition()`, `evaluateDelay()`, `OVERNIGHT_CAP_PER_ROOM` (=1,500)                                                                                                    |
| `flights`                    | `GATEWAY_AIRPORTS`, `LiveFlightItem`                                                                                                                                                                                                          |
| `resorts`                    | `RESORTS` / `findResort()` — รีสอร์ตพาร์ตเนอร์เฉพาะข้อมูลที่แขกเห็นได้ (ไม่มีต้นทุน คอม partnerId)                                                                                                                                                          |
| `schedule`                   | `FLIGHTS`, `RETURN_FLIGHTS`, `OPERATORS`, `BOAT_SLOTS` (ตารางเวลาสาธารณะ), `RETURN_BOATS` / `isReturnBoat()` / `returnFlightsFor(boat)` (เรือขากลับจากหลีเป๊ะ, B-2)                                                                               |
| `contact`                    | `SUPPORT_PHONE`, `SUPPORT_WHATSAPP`, `TAT_LICENSE`                                                                                                                                                                                            |
| `clock`                      | `toMin()`, `toTime()`, `addDays()`, `nightsBetween()`                                                                                                                                                                                         |
| `types`, `format`, `journal` | ใช้ได้ทุกที่                                                                                                                                                                                                                                       |
| `catalog`                    | **ข้อมูลภายใน** (ต้นทุน คอม ส่วนลด บัญชีธนาคาร) — ใช้ฝั่ง server / backoffice เท่านั้น, ESLint ห้ามใช้ใน `components/{website,booking,account,shared}` และ `scripts/check-client-bundle.mjs` ตรวจหลัง build ว่าหน้าแขกไม่มีข้อมูลนี้ (S-8)                            |

**ห้าม** คำนวณราคา / cutoff / eligibility เองในหน้าเว็บ — เรียก domain หรือ API เท่านั้น

### `@seatoo/server` (server component / route handler เท่านั้น)

`auth`, `accounts` (สร้าง/เปลี่ยน role, อนุมัติ lead), `driver` (`driverRuns()`), `quote` (`quoteConcierge()` + `CONCIERGE_COSTS` — ต้นทุน/กำไร), `bookings`, `payments`, `messaging`, `db`, `notifications`, `flights-api`

### `@seatoo/design-tokens` (ใช้ได้ทุกที่) · Dart: `package:seatoo_tokens`

| TS                      | Dart                                 | ใช้ทำอะไร                                                                                                                     |
| ----------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `label(key, lang)`      | `seaLabel(key, thai:)`               | คำที่ผู้ใช้เห็น: `booking.*`, `guarantee.*`, `case.to.*` (ปุ่มเปลี่ยนสถานะเคส), `cause.*`, `checkin.*`, `role.*`, `lead.*`, `action.*` |
| `errorText(code, lang)` | `seaErrorText(code, thai:)`          | ข้อความของ error code จาก API (ไม่รู้จัก → `error.unknown`)                                                                       |
| `toneOf(kind, status)`  | `seaTone(kind, status)`              | สีของสถานะ `booking` / `guarantee` / `lead`                                                                                   |
| `colors`, CSS `--st-*`  | `SeaColors`, `SeaRadius`, `SeaSpace` | สี ระยะ มุมโค้ง                                                                                                                 |

แก้ที่ `packages/design-tokens/tokens.json` / `strings.json` แล้ว `npm run tokens` (CI ตรวจว่าไฟล์ที่ generate ตรงกัน)

## Brand kit (D-5)

- **โลโก้เดียว:** `components/shared/brand-mark.ts` (เส้น + สี) → React `BrandMark` / `SeatooMark` / `SeatooWordmark` / `SeatooLogo` ใน `shared/brand-logo.tsx` · ไฟล์ SVG `apps/web/public/brand/seatoo-mark{,-dark,-bare}.svg` + favicon `app/icon.svg` สร้างด้วย `npm run brand` (test ตรวจว่าไฟล์ตรงกับโค้ด) · คำ "seatoo" สีน้ำเงิน token (`text-brand-800`)
- **ฟอนต์ชุดเดียว (OFL):** Plus Jakarta Sans (ละติน), IBM Plex Sans Thai (ไทย, fallback), Instrument Serif (หัวข้อ editorial เท่านั้น) · TTF `packages/design-tokens/dart/fonts/` (แอป Flutter ผ่าน package `seatoo_tokens`) · woff2 `apps/web/src/app/fonts/` (`next/font/local`, build ไม่ต้องใช้เน็ต)
- **Type scale:** `tokens.json` `type` (caption 12 · small 14 · body 16 · lead 18 · title 20 · h3 24 · h2 30 · h1 36 · display 48) → TS `typeScale`, CSS `--st-text-*` / `--st-leading-*`, Dart `SeaType.style(SeaType.body)` · ขั้นเดียวกับ Tailwind `text-xs … text-5xl`
- **Flutter theme:** `ThemeData(fontFamily: SeaFonts.themeFamily, fontFamilyFallback: SeaFonts.themeFallback)`
- **เส้นทาง:** `components/shared/route-graphic.tsx` `<RouteGraphic lang tone compact />` (HDY —รถตู้— ปากบารา —สปีดโบ๊ท— เกาะหลีเป๊ะ, ชั่วโมงรถตู้จาก `CUTOFF_CONFIG.vanMin`)

## Storage (P-16, P-17)

- `@seatoo/server/db`: `readDb()` (snapshot, ห้ามแก้) · `mutateDb(db => …)` (อ่าน-แก้-บันทึกใต้ lock เดียว, throw = ไม่บันทึก, ห้ามเรียกซ้อน) · `kvUpdate(key, fn)` (ค่าเล็กๆ มีอายุ: OTP, rate limit)
- มี `DATABASE_URL` → Postgres (Supabase, transaction pooler port 6543): schema `seatoo` (ไม่เปิดผ่าน REST API ของ Supabase + เปิด RLS ไม่มี policy), ตาราง `users`, `sessions`, `bookings`, `guarantee_cases`, `delay_log`, `partner_leads` (คอลัมน์ `id`, `seq`, `data jsonb`, `updated_at`) + `kv` · สร้างตารางเองตอนเริ่ม · ทุกการเขียนใช้ `pg_advisory_xact_lock` → เช็กโควตาไฟลท์กับสร้างการจองอยู่ใน transaction เดียว
- ไม่มี `DATABASE_URL` → ไฟล์ `apps/web/data/seatoo-db.json` (dev/CI/smoke, มีบัญชี demo + OTP 123456) · Postgres ไม่มีบัญชี demo: admin มาจาก `SEATOO_ADMIN_PHONES`
- Cron (Vercel, `Authorization: Bearer $CRON_SECRET` หรือ admin): `/api/cron/flight-watch` ทุก 15 นาที · `/api/cron/return-reminders` ทุกวัน 10:00 น. (P-18): WhatsApp ถึงแขกที่กลับพรุ่งนี้ ครั้งเดียวต่อการจอง — มีรอบเรือ → `return_pickup_24h` {ชื่อ, วันที่, รอบเรือ}, ยังไม่เลือก → `return_boat_choose` {ชื่อ, วันที่, ลิงก์ตั๋ว} · ส่งไม่ได้ → `returnReminder.sent = false` ให้ Host โทร
- แขกเลือก/เปลี่ยนรอบเรือขากลับได้ทั้งตอน `confirmed` และ `completed` (อยู่บนเกาะแล้ว)
- OTP, จำกัดส่ง OTP, จำกัดใส่ผิด, rate limit ฟอร์ม lead อยู่ใน `kv` → ใช้ร่วมกันทุก instance

## Auth

- Login: `POST /api/v1/auth/otp {phone}` → `POST /api/v1/auth/verify {phone, otp, name?, client?}` → `{ token, expiresAt, user }`
  - เว็บ: ได้ cookie `sid` (httpOnly) อัตโนมัติ · แอป: ส่ง `client: "app"` แล้วเก็บ `token` ไว้ส่งเป็น `Authorization: Bearer <token>`
  - Sandbox OTP `123456` ใช้ได้เฉพาะ non-production หรือ `OTP_SANDBOX=1` (staging) · production ไม่มี SMS → 503 `otp_unavailable`
  - ส่ง OTP ได้ 3 ครั้ง/10 นาที/เบอร์ (429 `rate_limited`) · ใส่ผิดได้ 5 ครั้ง
- `GET /api/v1/me` → `{ user, bookings: PublicBooking[] }` · 401 `{ error: "unauthorized" }` · `POST /api/v1/auth/logout`
- Roles ที่ใช้: `traveler`, `resort` (มี `resortSlug`), `pier` (= SEATOO Host), `driver`, `admin`
- **สมัคร/สร้างบัญชี (S-3):**
  - แขก: login ครั้งแรกด้วยเบอร์ + OTP = สมัคร (role `traveler`)
  - รีสอร์ต: `POST /api/v1/partner-leads` (ฟอร์มเว็บ) → ops `PATCH /api/v1/partner-leads/{id} {status:"approved", resortSlug, phone?}` → ได้บัญชี role `resort`
  - Host / คนขับ: ops `POST /api/v1/ops/staff {phone, name?, role: pier|driver|resort|traveler, resortSlug?}` (`traveler` = ถอดสิทธิ์) · `GET /api/v1/ops/staff`
  - `admin` ให้ผ่าน API ไม่ได้ (409 `cannot_change_admin`)
- เว็บ: หน้า `/login?next=…` (Website) · `openAuth(next)` จาก `shared/providers` พาไปหน้านี้

## API v1 — Guest (client-dev, SEATOO App)

| Method | Path                                 | Body / Query                                                                                                                                                                                           | Response                                                                                                                                |
| ------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/v1/eligibility`                | —                                                                                                                                                                                                      | `{ config, flights: [{ flight, eligibility }] }`                                                                                        |
| GET    | `/api/v1/eligibility`                | `?flight=FD3102&date=YYYY-MM-DD`                                                                                                                                                                       | `{ date, eligibility, lastGuaranteedBoat, quota, booked, seatsLeft }`                                                                   |
| GET    | `/api/v1/quote`                      | `?pax=2&resort=<slug>`                                                                                                                                                                                 | `{ product, pax, pricePerPerson, total, parkFeeDueOnSite }`                                                                             |
| POST   | `/api/v1/bookings`                   | `{ flightCode, date, returnDate, returnBoat? ("09:30"\|"11:30"\|"13:30"), resortSlug?, contact{name,phone,email?,whatsapp?}, passengers[{fullName,idNumber,nationality:"TH"\|"INTL"}], pdpaAccepted }` | `201 { booking }` (`pending_payment`)                                                                                                   |
| GET    | `/api/v1/bookings/:code`             | —                                                                                                                                                                                                      | `{ booking, guarantee: {status,newBoat,newBoatDate,overnight} \| null }`                                                                |
| POST   | `/api/v1/bookings/:code/pay`         | `{ method: "card" \| "promptpay" }`                                                                                                                                                                    | live: `{ status: "pending", checkoutUrl }` (หรือ `failed` + `failureMessage`) · sandbox: `{ status: "successful", provider: "sandbox" }` |
| PUT    | `/api/v1/bookings/:code/return-boat` | `{ returnBoat, phone? }` — เจ้าของที่ login อยู่ หรือเบอร์ตรงกับผู้ติดต่อ (B-2)                                                                                                                                    | `{ booking }` · error `invalid_return_boat` / `phone_mismatch` (403) / `not_found` / `booking_closed`                                   |

- Booking errors: `pdpa_required`, `invalid_date`, `date_in_past`, `return_before_outbound`, `invalid_contact`, `invalid_passengers`, `unknown_flight`, `lands_after_cutoff`, `unknown_resort`, `flight_quota_full` (409)
- จ่ายเงิน (S-10): **Stripe Checkout** — ส่ง browser ไปที่ `checkoutUrl` (หน้าของ Stripe: บัตร + 3-D Secure / PromptPay QR) → Stripe ส่งกลับมาที่ `/api/v1/payments/return?booking=` → redirect ไป **`/booking/:code`** · ยกเลิกที่หน้า Stripe → กลับ `/booking/:code` (ยัง `pending_payment`) · ไม่มีฟอร์มบัตรบนเว็บเรา ไม่มี public key
- `booking` ที่ส่งให้ guest: ไม่มีต้นทุน/กำไร/ค่าคอม, เลขบัตร/พาสปอร์ตถูก mask
- Hold: booking `pending_payment` จองที่ไว้ 30 นาที (`holdExpiresAt`, รีเซ็ตเมื่อเริ่มจ่าย) — หมดเวลา → `status: "cancelled"`, `cancelReason: "payment_timeout"`, pay ตอบ 409 `not_payable`
  - จ่ายเข้ามาหลังหมดเวลา (เช่น PromptPay): ถ้ายังมีที่ → confirmed, ถ้าเต็มแล้ว → คง cancelled + `payment.lateRefundRequired: true` ให้ ops คืนเงิน
- Sandbox: ไม่มี `STRIPE_SECRET_KEY` และไม่ใช่ production → pay สำเร็จทันที

## API v1 — Partner (partner-dev)

| Method | Path                                     | Role                                  | Body / Query                                                                                       | Response                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------ | ---------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/api/v1/resort/arrivals`                | resort (ของตัวเอง), admin (`?resort=`) | —                                                                                                  | `{ resort, arrivals[{code,status,guest,pax,date,flight,boat,boatDate,returnDate,guarantee,commission}], commissionTotal }`                                                                                                                                                                                                                                                                                                                                                                                                                       |
| GET    | `/api/v1/driver/runs`                    | driver, admin                         | `?date=` (ค่าเริ่มต้น วันนี้)                                                                             | `{ date, runs[{direction: to_pier\|to_airport, date, boat \| null, pax, bookings[{code, leadName (ชื่อแรก), pax, flight \| null, checkedIn, guaranteeStatus}]}], pax }` — ไม่มีเบอร์ / ID / เงิน (X-2)                                                                                                                                                                                                                                                                                                                                                 |
| GET    | `/api/v1/ops/guarantee-cases`            | admin, pier                           | `?all=1`                                                                                           | `{ cases: [GuaranteeCase & { booking }] }`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| PATCH  | `/api/v1/ops/guarantee-cases/:id`        | admin, pier                           | `{ status, note?, newBoat?, newBoatDate?, overnight?{partnerName,rooms,costPerRoom}, extraCost? }` | `{ case, next, overnightCapPerRoom }`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| POST   | `/api/v1/ops/force-majeure`              | admin                                 | `{ bookingCodes[], note? }`                                                                        | `{ cases }`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| GET    | `/api/v1/ops/bookings`                   | admin, pier                           | `?date=&status=&from=&q=&limit=`                                                                   | `{ rows: [{ booking (ID masked), trip: { boat, date, guarantee } }], summary: { bookings, pax, lateRefunds } }` — `from` = ทริปที่ยังไม่จบก่อนวันนั้น (วันไปหรือวันกลับ ≥ from) · `q` = ค้นหา support (P-22): รหัสจอง, ชื่อผู้ติดต่อ/ผู้โดยสาร, หรือเบอร์/WhatsApp ≥ 4 หลักรูปแบบไหนก็ได้ · `limit` เก็บทริปล่าสุด (สูงสุด 500, ถ้ามี `q` สูงสุด 50) · `from` ผิด = `invalid_date` 400                                                                                                                                                                                                   |
| POST   | `/api/v1/ops/bookings/:code/check-in`    | admin, pier                           | `{ point: "airport"\|"pier"\|"beach" }`                                                            | `{ booking, alreadyCheckedIn }` — idempotent, `beach` → completed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| GET    | `/api/v1/ops/returns`                    | admin, pier                           | `?date=` (ค่าเริ่มต้นวันนี้)                                                                              | `{ date, bookings: OpsBooking[], summary: { bookings, pax, unchosen, unconfirmed } }` — แขกที่กลับจากหลีเป๊ะวันนั้น (P-18)                                                                                                                                                                                                                                                                                                                                                                                                                               |
| POST   | `/api/v1/ops/bookings/:code/return-boat` | admin, pier                           | `{ returnBoat }`                                                                                   | `{ booking }` — Host ยืนยัน/ตั้งรอบเรือขากลับหลังคุยกับแขก → `returnConfirmed { at, by }` · แขกเปลี่ยนรอบเอง = ล้าง `returnConfirmed`                                                                                                                                                                                                                                                                                                                                                                                                                        |
| POST   | `/api/v1/ops/bookings/:code/refund`      | admin                                 | `{ amountThb?, reason? }`                                                                          | `{ booking }` — คืนผ่าน Stripe (PaymentIntent + idempotency key) ครั้งเดียวต่อการจอง (ค่าเริ่มต้น = เต็มจำนวน) · คืนเต็มก่อนเดินทาง → `cancelled` + `cancelReason: "refunded"` · ล้าง `lateRefundRequired` · error: `invalid_amount` 400, `not_paid`/`already_refunded`/`refund_in_progress`/`no_charge` 409, `refund_failed` 502 (ไม่บันทึกอะไร ลองใหม่ได้), `payments_unavailable` 503 · `booking.payment.refund` = `{ status, amountThb, by, requestedAt, refundedAt?, provider, reason?, refundId? }` (reason/refundId เฉพาะ admin) · แขกเห็นคำ `booking.refunded` |
| GET    | `/api/v1/ops/manifest`                   | admin, pier                           | `?date=` (required) `&boat=&format=csv`                                                            | `{ date, boat, rows[{bookingCode,boatDate,boat,fullName,idNumber,nationality,contactPhone,pierCheckIn}], pax }` — **ID เต็ม**, no-store                                                                                                                                                                                                                                                                                                                                                                                                           |
| GET    | `/api/v1/partner-leads`                  | admin                                 | —                                                                                                  | `{ leads }`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| GET    | `/api/v1/ops/delay-log`                  | admin                                 | `?from=YYYY-MM-DD`                                                                                 | `{ rows: FlightDelayRecord[], summary }`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

- `booking` ใน case: ID ถูก mask ทุก role, ไม่มี email/chargeId; role `pier` เห็น `estimatedCost/estimatedContribution/resortCommission` = 0 (ID เต็มจะมีเฉพาะ manifest P-13)
- Case errors: `case_not_found` (404), `invalid_transition` (409), `new_boat_required`, `overnight_details_required`, `overnight_over_cap` (เฉพาะ flight_delay)
- สถานะเคส: `at_risk → rebooked | overnight_provided | force_majeure | on_track | resolved` (ดู `allowedNextStatuses()`)

## API v1 — Public (website-dev)

| Method | Path                    | Body                                                                                                  | Response                                                                                           |
| ------ | ----------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| POST   | `/api/v1/partner-leads` | `{ resort, contact, email, role?, phone?, rooms?, intent: "info"\|"call"\|"loi", message?, website }` | `201 { ok }` · 400 `resort_and_contact_required` / `invalid_email` · 429 `rate_limited` (5/ชม./IP) |

- `website` = honeypot: ฟิลด์ซ่อน (`aria-hidden`, `tabIndex=-1`, autocomplete off) ต้องว่างเสมอ
- Type สำหรับ booking ฝั่งแขก: `PublicBooking` จาก `@seatoo/domain/concierge` · check-in: `CheckInPoint`, `CHECK_IN_POINTS`

## API v1 — Trip info (Phase 8, public, ไม่ต้อง login)

| Method | Path                   | Query                 | Response                                                                                                                                                                                                                                                                                                |
| ------ | ---------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/v1/eligibility`  | `?date=` (ไม่ใส่ = วันนี้) | `{ date, config, flights: [{ flight, eligibility, airlineUrl, seatsLeft }], returnFlights: [{ ..., airlineUrl }] }` — V-12: แนะนำเที่ยวบิน **ไม่ขายตั๋วเครื่องบิน** ปุ่ม "จองกับสายการบิน" (`flight.book_with_airline`) ลิงก์ไป `airlineUrl` (null = ไม่มีลิงก์) · `seatsLeft` = ที่ว่าง SEATOO ของเที่ยวนั้น (0 → `flight.full`) |
| GET    | `/api/v1/sea`          | —                     | `SeaReport { season, days[{date, waveHeightMaxM, level}], source, updatedAt }` — V-8: Open-Meteo, cache 30 นาที, ล่ม = `days: []` · **ใช้เป็นข้อมูลประกอบเท่านั้น** ต้องมีข้อความว่า "เรือออกหรือไม่ ผู้ให้บริการเรือเป็นคนตัดสิน" · คำ: `sea.*`, `season.*` + `toneOf("sea"\|"season", …)`                                     |
| GET    | `/api/v1/island-guide` | —                     | `{ sections: GuideSection[] }` 4 หมวด islands/diving/water/food — บทความ journal + พาร์ตเนอร์ (ตอนนี้ว่าง จนกว่าจะมีพาร์ตเนอร์จริง V-1 ห้ามใส่ข้อมูลสมมุติ) · Dart: `sea()`, `islandGuide()`, `knownFlights(date:)`                                                                                                     |

- `flight.seats_left` มี `{n}` — `label()` / `seaLabel()` ไม่แทนค่าให้ ผู้เรียกต้อง `.replace("{n}", …)` เอง

## API v1 — Island routes + waitlist (Phase 9, plan v9)

| Method | Path                                                           | Body / Query                                                               | Response                                                                                                                                                                                 |
| ------ | -------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/v1/routes`                                               | —                                                                          | `{ routes: IslandRoute[] }` — `lipe` live + 6 เกาะคลื่น 2 (`soon`) · ใช้ทำหน้า `/islands`, ตัวเลือกเกาะ                                                                                        |
| GET    | `/api/v1/sea` · `/api/v1/island-guide` · `/api/v1/eligibility` | `?route=`                                                                  | ไม่ใส่ = `lipe` (ของเดิมไม่เปลี่ยน) · route ไม่รู้จัก → 400 `unknown_route` · eligibility ของเกาะที่ยังไม่เปิด → 409 `route_not_live` · island-guide เกาะอื่นได้ `sections: []` (journal/พาร์ตเนอร์มีแต่หลีเป๊ะ) |
| POST   | `/api/v1/bookings`                                             | `route?`                                                                   | ไม่ใส่ = `lipe` · เกาะยังไม่เปิด → 409 `route_not_live` · booking มีฟิลด์ `route` (การจองเก่าไม่มี = `lipe`)                                                                                        |
| POST   | `/api/v1/waitlist`                                             | `{ route, name?, phone?, email?, lang?, consent: true, source?, website }` | `201 { ok }` · 400 `unknown_route`/`consent_required`/`contact_required` · 409 `route_is_live` · 429 · ซ้ำเกาะ+เบอร์/อีเมลเดิม = ไม่เพิ่ม · `website` = honeypot                                |
| GET    | `/api/v1/ops/waitlist`                                         | admin                                                                      | `{ entries, counts }` — `counts` มีทุกเกาะที่ยังไม่เปิด                                                                                                                                         |

- **กติกา:** เกาะ `soon` แสดงได้แค่ข้อมูลทั่วไปจาก `IslandRoute` + ปุ่มลงชื่อรอ ห้ามโชว์ตารางเรือ ราคา หรือพาร์ตเนอร์ จนกว่าเกาะจะผ่านเช็กลิสต์ plan v9 §4 แล้ว PM เปลี่ยนเป็น `live`
- ฤดูต่างกันตามทะเล: อ่าวไทย (เต่า พะงัน) มรสุม พ.ย.–ธ.ค. · อันดามัน/ตราด มิ.ย.–ก.ย.
- Dart: `routes()`, `sea(route:)`, `islandGuide(route:)`, `joinWaitlist(...)`, `IslandRoute.isLive`

## API v1 — Master Edition v8.0 Auto-Ops, Driver Magic Link & Telemetry

| Method     | Path                                      | Role                               | Body / Query                                                                               | Response                                                                                                                       |
| ---------- | ----------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| GET / POST | `/api/v1/ops/drivers`                     | admin, pier                        | `{ id?, name, phone, vanPlate, vehicle?, photoUrl?, active? }`                             | `{ drivers }` / `{ driver }` — ทะเบียนคนขับรถตู้ Gate 4                                                                            |
| PATCH      | `/api/v1/ops/bookings/:code/dispatch`     | admin, pier                        | `{ driverId?, driverName?, vanPlate?, vanTime?, pickupPoint?, roomNumber?, notifyGuest? }` | `{ booking, magicToken, magicUrl, notified }` — จัดคิวรถ Gate 4 + ส่ง WhatsApp `seatoo_driver_dispatch` + สร้างลิงก์ 1-tap สำหรับคนขับ |
| POST       | `/api/v1/ops/bookings/:code/arrival-sync` | admin, pier                        | `{ etaHHMM? }`                                                                             | `{ sent, provider, message, booking }` — ยิง LINE Arrival Sync เข้ากลุ่มฟร้อนท์รีสอร์ต (รวม roomNumber + pontoonProtocol)              |
| POST       | `/api/v1/driver/events`                   | driver/pier/admin หรือ `magicToken` | `{ bookingCode?, magicToken?, event: "at_gate_4"\|"picked_up"\|"arrived_pier" }`           | `{ ok, bookingCode, status, telemetry, pierWelcomeSent }` — เก็บ Route Telemetry + ยิง `pier_welcome` อัตโนมัติ                     |
| GET        | `/api/v1/driver/magic/:token`             | public (signed 48h token)          | —                                                                                          | `{ code, date, boat, leadName, pax, flight, dispatch, telemetry }` — หน้า `/driver/run/[token]` (PDPA: ไม่มีเบอร์/ID/เงิน)          |
| POST       | `/api/v1/bookings/:code/gate-feedback`    | guest (owner หรือเบอร์ตรง)           | `{ feedback: "met_driver"\|"needs_help", phone? }`                                         | `{ booking }` — Safety net กรณี 0 คนประจำสนามบิน (`needs_help` ยิง LINE ด่วนเข้า Ops)                                               |
| GET        | `/api/v1/ops/telemetry`                   | admin, pier                        | —                                                                                          | `{ configured, observed, dynamicRecommendation, airlines }` — Route Telemetry & Dynamic Cutoff Engine                          |
| GET        | `/api/v1/ops/metrics`                     | admin                              | —                                                                                          | `{ paymentProvider: "stripe", paidPax, avgContributionPerPaxThb, completionRatePct, leanBreakEvenPax, gate2 }`                 |

- **Inbound Cutoff (v8.0):** `inboundMinFlightTime("09:30")` = `"15:30"` (`11:30` → `"17:30"`, `13:30` → `"19:30"`) · `RETURN_FLIGHTS` ทุกไฟลท์ผ่านเกณฑ์แล้ว
- **Stripe Checkout Active:** `packages/server/src/quote.ts` คำนวณต้นทุน Stripe Thailand จริง (`estimateStripeFee`) แยก PromptPay vs Card/Intl และ `publicBooking()` ส่ง `payment.refund` ให้แขกเห็นครบทั้งคืนเต็มและคืนบางส่วน
- **Crons:** `/api/cron/flight-watch` (ทุก 15 นาที — ข้ามการเรียก AeroDataBox ถ้าไม่มี confirmed booking วันนี้, ยิง Auto-Delay WhatsApp เมื่อดีเลย์) · `/api/cron/ops-sync` (ทุก 10 นาที — ยิงแจ้งเตือน Pier Host ก่อนรถตู้ถึง 15 นาที + LINE Arrival Sync ก่อนเรือเทียบโป๊ะ 15 นาที)

## Server jobs

- `GET /api/cron/flight-watch` (Vercel Cron ทุก 15 นาที, `Bearer CRON_SECRET` หรือ admin session): บันทึก delay log + เปิดเคส `at_risk` อัตโนมัติ — **เฉพาะข้อมูลสดจาก AeroDataBox** ไม่บันทึกข้อมูลจำลอง
- Stripe webhook: `/api/v1/payments/webhook` — ต้องผ่านลายเซ็น `Stripe-Signature` (`STRIPE_WEBHOOK_SECRET`) แล้วยังดึง Checkout Session จาก Stripe มาตรวจ สถานะ/สกุลเงิน/ยอด ก่อน mark paid · event: `checkout.session.completed`, `checkout.session.async_payment_succeeded` · env: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`

## Messaging (ทำงานเมื่อมี env)

- WhatsApp templates ที่ต้องสร้างใน Meta: `seatoo_booking_confirmed`, `seatoo_flight_delay_rebooked`, `seatoo_pier_welcome`, `seatoo_return_pickup_24h`
- LINE Arrival Sync: ส่งไปที่ `Partner.arrivalSyncLineTo` ของรีสอร์ต (`arrivalSyncText()`)

## Security headers (S-9)

ทุก response (หน้า + API) จาก `apps/web/next.config.ts`: `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (ปิด camera / mic / geolocation / payment), ไม่มี `x-powered-by` · ห้ามฝังหน้าเว็บใน iframe — แอปเปิดหน้า `/booking/[code]` ใน browser/webview ได้ตามเดิม · smoke `platform` ตรวจ

## API เดิม (legacy) · `/api/auth/*` ลบแล้ว (S-3) · search / trips / splits / flights / misc / advisory / admin / payments/promptpay ลบแล้ว (X-1, smoke `platform` ตรวจว่า 404)

`/api/partner` + trip model ลบแล้ว (X-2). ที่ยังเหลือ: `/api/cron/flight-watch` (Vercel cron: บันทึกเวลาลงจอด + เปิดเคสการันตี) · `/api/payments/webhook` (alias ของ Omise) ลบแล้ว (S-10)

## Route status `info` (GL-4, 2026-12-09)

- `IslandRoute.status`: `live` (จองได้) · `soon` (อยู่ในแผนเปิด: ข้อมูล + ลงชื่อรอ) · `info` (ข้อมูลการเดินทางอย่างเดียว ไม่มีคลื่น ไม่รับลงชื่อรอ — เกาะช้าง)
- `wave` ไม่มีสำหรับ `info` · `POST /api/v1/waitlist` กับเกาะ `info` → 409 `waitlist_closed` · Wave 2 Insights / `counts` นับเฉพาะ `soon`
- Dart: `IslandRoute.wave` เป็น `int?`, เพิ่ม `takesWaitlist`, `isInfoOnly`
- UI: `info` ต้องไม่มีคำว่า "เร็วๆ นี้" ไม่มีฟอร์มลงชื่อรอ ไม่มีราคา/ปุ่มจอง และห้ามใช้รูปของเกาะอื่น

## ขายจริงเฉพาะของที่มีสัญญา + คะแนนจริงเท่านั้น (GL-1/GL-2/GL-3, 2026-12-09)

- `CatalogItem.bookable` (boolean) จาก `BOOKABLE_SLUGS` ใน `packages/domain/src/marketplace.ts` — ตอนนี้มีแค่ `hdy-lipe-roundtrip` · เพิ่ม slug ได้เมื่อเซ็นพาร์ตเนอร์แล้ว (+ ใบอนุญาต ททท. ถ้าเป็นที่พัก/แพ็ก)
- `POST /api/v1/orders` มีรายการที่ไม่ bookable → **409 `{ error: "item_not_bookable", notBookable: [slug…] }`** (ข้อความ: `errorText("item_not_bookable")` · ปุ่ม: `label("action.ask_whatsapp")`) · `evaluateCart()` ข้ามรายการนั้นและคืน `notBookable: string[]`
- UI: รายการไม่ bookable ห้ามมีปุ่มใส่ตะกร้า/จ่าย → แสดง "สอบถามทาง WhatsApp" (`SUPPORT_WHATSAPP`) ยังโชว์ข้อมูลและราคาอ้างอิงได้
- `rating` / `reviews` ไม่มีใน domain แล้ว (ทั้ง catalog และ `RESORTS`) · server เติมให้จากรีวิวจริงเมื่อ ≥ 5 (`withVerifiedRatings`, ใช้ใน `/api/v1/catalog` และ `/catalog/{slug}`) · ไม่มีค่า = ไม่แสดงดาวเลย
- Dart: `CatalogItem.rating` → `double?`, `reviews` → `int?`, เพิ่ม `bookable` (default false)
- รถ+เรือ (`kind: transfer`) จ่ายผ่าน `/orders` ไม่ได้ → 409 `use_booking_flow` · ขายผ่าน `POST /api/v1/bookings` (`/book`) เท่านั้น (R-1)
- คนขับบันทึกงานผ่าน magic link เท่านั้น: `/driver/events` ด้วย session คนขับ → 403 `use_driver_link` · `/driver/runs` เฉพาะ pier/admin (R-3)
- `GET /orders/[code]` ซ่อนเลข ID เหมือน bookings (R-6) · `POST /ops/vouchers/{code}/redeem` เฉพาะ `pier`/`admin` (R-11)
- Production: รหัสทดสอบ 123456 เข้าได้เฉพาะแขก ไม่ใช่ staff (R-2) · ต้องตั้ง `SEATOO_DRIVER_TOKEN_SECRET` หรือ `CRON_SECRET` (R-13)
- ส่วนลดแพ็ก 5/8% คิดเฉพาะรายการที่ไม่ใช่ transfer · `POINTS_REDEMPTION_ENABLED = false` → server ไม่สนใจ `redeemPoints` (ยังได้แต้มตามปกติ)

### Wave A (R-18..R-24, 9 Dec 2026)

- **R-18 Booking codes are not secrets** (the code is on the QR): `GET /bookings/{code}` without proof → `access: "public"` with masked names, phone, email and no room number · with proof (signed-in owner / `?k=` / `X-Booking-Key`) → `access: "owner"` + `guestKey` · `POST /bookings` returns `guestKey` → store it with the code (web: localStorage; app: secure storage) · return-boat / gate-feedback accept `key` (or the phone the guest types) — **never** send back the phone from the GET · links in WhatsApp/email = `/booking/CODE?k=KEY` · new codes: `ST-` + 10 chars (crypto) · 30 unknown codes or failed proofs per IP per hour → 429 `rate_limited`
- **R-19** `GET /ops/vouchers`: `pier` and `admin` only · only admin gets `magicToken` · operator link: 410 `link_expired` 2 days after the trip · redeem only on the trip day ±1 (409 `voucher_not_redeemable`)
- **R-20** The driver link is tied to the driver who has the van now: after switching driver → 410 `link_replaced` · booking cancelled → 410 `booking_cancelled` (do not retry queued steps; tell the driver) · a new driver never inherits the old driver's photo or phone · re-issuing a link checks the driver is active
- **R-21** Booking for today → 409 `too_late_today` when the flight lands in under 2 h · `GET /eligibility?flight=&date=` has `tooLateToday`
- **R-22** Switching card ↔ PromptPay closes the old Stripe page first (if it can't be closed → `failureMessage: "previous_checkout_open"`) · a second payment on an already-paid booking is recorded in `payment.duplicateCharges` + LINE alert to ops · guests see `payment.refundDue`
- **R-23** web `/book` and the app send `Idempotency-Key` (one per booking form)
- **R-24** Catalog (API + `listCatalog()` + `findGuestCatalogItem()`): unsigned stays are hidden (404) · other unsigned items get `priceOnRequest: true`, price 0, `confirmation: "request"` → show "Ask on WhatsApp" with no price, no confirmation time and no partner name · Backoffice uses `listCatalog({ includeUnsigned: true })`

### Wave A2 (review fixes, 9 Dec 2026)

- **WhatsApp `booking_confirmed`**: new param `{{5}}` = `CODE?k=KEY` → ticket link opens the full view. Template must be re-submitted to Meta (GO-LIVE §2).
- **Proof first**: GET `/bookings/{code}`, return-boat, gate-feedback and `/pay` never answer `rate_limited` to a caller with the key / sign-in. Only unknown codes count per IP (30/h). A wrong typed phone counts **per booking** (5/h → 429).
- **Phone proof**: Thai rules as login, plus foreign numbers match on the last 9 digits. Masked phone shows 2 digits (`•••• 78`).
- **`needs_help`** ("can't find my driver") works with the code alone on the trip day ±1 for a confirmed booking. `met_driver` and return-boat still need proof. Response `booking` is masked unless the caller proved ownership.
- **Public (masked) view** drops `source.resortSlug`, driver name/photo/plate (dispatch keeps `status`, `vanTime`, `pickupPoint`), staff names in `checkIn`/`returnConfirmed`, `returnReminder`, `telemetry`.
- **`/pay`**: 403 `owner_only` (switch method without proof), 409 `pay_in_progress`, 429. If Stripe can't confirm the old page is closed → `previous_checkout_open` (never a second page).
- **Paid too late for today** (R-21 at payment): booking `cancelled` + `cancelReason: too_late_today`, `payment.refundReason: too_late_today`, LINE to ops.
- **PublicBooking.payment** gains `refundReason` + `refundDueThb`; booking gains `holdSecondsLeft`.
- **Secret**: `SEATOO_GUEST_KEY_SECRET` required on every Vercel environment (no fallback). POST /bookings fails before holding seats if missing.
- **Catalog guest view** (unsigned items): `arrivalGuarantee: false`, cancellation policy → "ask on WhatsApp".

## W6 follow-up: แอปไม่เก็บข้อมูลซ้ำเอง (W6-API, 2026-12-10)

- `GET /api/v1/routes` แต่ละเกาะมีเพิ่ม
  - `highSeasonMonths: number[]` (1–12 เรียงจากน้อยไปมาก เช่น อันดามัน `[1,2,3,4,11,12]` = พ.ย.–เม.ย.) — แหล่งเดียวกับ `bestSeason()` ของเว็บ
  - `offer: LiveOffer | null` — เฉพาะเกาะ `live` (ตอนนี้หลีเป๊ะ): `priceThb`, `parkName`, `parkFeeForeignThb`, `parkFeeThaiThb`, `cutoff`, `lastBoat`, `vanMin`, `boatMin`, `overnightCapThb` · เกาะ `soon`/`info` = `null` เสมอ (ห้ามมีราคา)
  - ที่มา: `@seatoo/domain/route-offer` (`publicRoutes()`) — เว็บ `islands.ts` ใช้ตัวเดียวกัน
- `POST /bookings/{code}/gate-feedback` 200 มี `opsNotified`, `alreadyAlerted` (เฉพาะ `needs_help`) — `opsNotified:false` = แจ้งทีมไม่สำเร็จ ให้แขกโทร/WhatsApp
- Dart `seatoo_api`
  - `IslandRoute.airportInfo` (`IslandAirport{code,name}`) · `airports` ยังเป็นรหัสเหมือนเดิม
  - `IslandRoute.highSeasonMonths`, `IslandRoute.offer` (`LiveOffer`)
  - `pay(code, method:, guestKey:)` ส่ง `key` → เปลี่ยนวิธีจ่ายได้โดยไม่โดน `owner_only`
  - `gateFeedback()` คืน `GateFeedbackResult{booking, opsNotified, alreadyAlerted}` (เดิมคืน `GuestBooking`)
