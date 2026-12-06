# SEATOO — บันทึกส่งต่องาน

อัปเดตวันที่ 6 ธันวาคม 2026 (เวลาไทย) บน `main` หลังทำ Live QA ครบทั้ง 4 product + ปรับโฉม SEATOO App (แพ็กเกจ + Offline Boarding Pass + แผนที่ Gate 4/Counter B + แท็บ Sea Guide) + ปรับโฉม Partner App + อัปเดต [Go-Live Checklist](../GO-LIVE-v8.0.md) ใช้ `git status --short --branch` และ `git log -8 --oneline` เช็กฐานก่อนเริ่มตั๋วใหม่

| คอมมิต                         | สิ่งที่มีในโค้ด                                                                                                                                                                                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0d3ab08` · Quick Polish Pack | จองตรง `/book`, `roomNumber` ตอนจองเว็บ, Gate 4 feedback ในแอปแขก, `zeroFeeRollover` สำหรับเคส Guarantee, รายชื่อขากลับและยืนยันรอบเรือใน Partner App                                                                                                      |
| `35ad4b1` · Design & UX       | พื้น linen `#f8f6f1` และการ์ดขอบบางครบทั้ง 4 product, Boarding Pass, ปุ่มแผนที่ Gate 4 บนลิงก์คนขับ, KPI + ค้นหาแขกฝั่ง Backoffice, ฟอร์มจอง 3 ขั้นใน SEATOO App, สลับ TH/EN และแถบคิวซิงก์ใน Partner App                                                 |
| `2dd3555` · Website Live QA   | แก้ครบทั้ง 8 Flow (Desktop + Mobile): Branded 404, server-hydrated `initialUser`, toast ไม่ทับ header, `roomNumber` บนตั๋ว, ไฟลท์บ่าย HDY, Hero cleanup, `/book` ค่าเริ่มต้นวันพรุ่งนี้                                                                   |
| `28ca099` · Backoffice Live QA| แก้บั๊ก Critical `callApi()` double-stringify (`invalid_contact` / `invalid_dispatch_event`), กันเขียนทับเบอร์ซ้ำ, sync ข้ามแท็บ, ฟิลเตอร์ยังไม่ชำระฝั่งรีสอร์ต, หัวข้อเรือขากลับคนขับ, COGS breakdown, `+45m` van buffer                                  |
| `f31d89c` · Flutter QA Pack   | แก้ Crash Critical `ResortScreen` (`ListView` ซ้อน `ListView` + controller leak), `roomNumber` + `guestMetDriverAt` บน `GuestBooking`, เลือกเรือกลับตอนจอง, Snackbar error, copy เบอร์แขก 1 แตะ, rollover ตกเรือ 13:30 → 09:30 วันถัดไป              |
| `fb81c56` · SEATOO App v2     | Full-bleed Koh Lipe Photo Hero, Bottom Nav 3 แท็บ, Featured Transfer Package card, Stay + Transfer resort bundles (`initialStay` auto-fill), Koh Lipe Experiences, Boarding Pass QR พร้อมปุ่มคัดลอกรหัส                                                 |
| `d28b19b` · Phase 1 World-Class | **Offline Boarding Pass Cache**, การ์ดคนขับ + ปุ่มโทร, แผนที่จุดนัดพบ Gate 4 & Counter B (Google Maps 1 แตะ), ราคาเทียบ `~US\$95`, แถบเกาะขยายอนาคต, รีวิวแขก + Trust/TAT strip, 1-Tap Island Experience Add-ons ในหน้าจอง                                |
| `77c453b` · Sea Guide Tab     | เปลี่ยนแท็บที่ 3 เป็น **`Sea Guide / คู่มือทะเล`** (multi-island architecture พร้อมแถบเลือกเกาะ)                                                                                                                                                         |
| Partner App UI + Go-Live      | ปรับโฉมหน้าล็อกอิน Partner App (gradient + สลับภาษา TH/EN + Role pills + offline badge), Account Bottom Sheet, NavigationBar เข้าชุด และเพิ่มส่วน Mobile App Store Release ใน `docs/GO-LIVE-v8.0.md`                                                      |

## จุดเริ่มตามผลิตภัณฑ์

| ผลิตภัณฑ์                   | จุดเริ่มในโค้ด                                                                                                                                                                                                                                                                                                             | CI               |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Website + Login/Register | [`/book`](<../../apps/web/src/app/(website)/book/page.tsx>) และ `/r/[resort]` ใช้ `ResortBooking` ร่วมกัน · `booking-ticket.tsx` แสดงตั๋วและ Gate 4 · `/account` รวมทริปแขก                                                                                                                                               | `ci:website`     |
| SEATOO App               | [`home_screen.dart`](../../apps/seatoo_app/lib/screens/home_screen.dart) (Explore + Packages + My Trips + Sea Guide) · [`book_screen.dart`](../../apps/seatoo_app/lib/screens/book_screen.dart) · [`trip_screen.dart`](../../apps/seatoo_app/lib/screens/trip_screen.dart) (Offline QR + Wayfinding Maps)                  | `ci:seatoo-app`  |
| Partner App              | [`login_screen.dart`](../../apps/partner_app/lib/screens/login_screen.dart) · [`home_screen.dart`](../../apps/partner_app/lib/screens/home_screen.dart) · `host_today_screen.dart` · `returns_screen.dart` · `driver_screen.dart` · `resort_screen.dart` · `cases_screen.dart`                                           | `ci:partner-app` |
| Backoffice               | [`admin-console.tsx`](../../apps/web/src/components/backoffice/admin-console.tsx) และ `views/auto-ops-panels.tsx` สำหรับ KPI, Gate 4 Dispatch และ Validation Gate 2 · `views/host-view.tsx` · `views/resort-view.tsx` · `views/driver-view.tsx` · `guarantee-cases.tsx`                                                 | `ci:backoffice`  |
| Platform                 | [`packages/server/src/auto-ops.ts`](../../packages/server/src/auto-ops.ts) และ `bookings.ts` · API ใน `apps/web/src/app/api` · [OpenAPI](../api/openapi.yaml) · [Contracts](CONTRACTS.md) · [`packages/seatoo_api`](../../packages/seatoo_api) · [`packages/design-tokens`](../../packages/design-tokens)                    | `ci:platform`    |

## ผลตรวจล่าสุด (All Green)

- **Format, Typecheck, ESLint & Build:** ผ่านทั้งหมด (`npm run format`, `npm run typecheck`, `npm run build`)
- **Packages & Flutter:**
  - `packages/seatoo_api`: `dart analyze --fatal-infos` 0 issues · `dart test` **12/12 ผ่าน**
  - `apps/seatoo_app`: `flutter analyze` 0 issues · `flutter test` **20/20 ผ่าน** (รวม Offline Boarding Pass)
  - `apps/partner_app`: `flutter analyze` 0 issues · `flutter test` **14/14 ผ่าน** (รวม Empty Resort regression)
- **Web E2E (Playwright):** Website 37/37, Backoffice 11/11 ผ่านครบ (รันแยกตาม `scripts/ci.sh <product> smoke`)
- **Production Readiness:** ขั้นตอนตั้งค่า Vercel Env, 7 Meta WhatsApp Templates, LINE Group รีสอร์ต และคำสั่ง Build iOS/Android Release อยู่ใน [Go-Live Checklist](../GO-LIVE-v8.0.md)
