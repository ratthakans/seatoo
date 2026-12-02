# SEATOO — แผน Web + Dashboard + 2 Flutter Apps

> สถานะ: **แผน (ยังไม่ลงมือ)** · ต่อยอดจาก `docs/PLAN-v7.1-direction.md` และ Phase 1 (`/api/v1`)

## 1. ภาพรวมผลิตภัณฑ์

| ช่องทาง | ใครใช้ | ทำอะไร | เทคโนโลยี |
|---|---|---|---|
| **Website** (seatoo.co) | ทุกคน | หน้าการตลาด + **จองและจ่ายได้เลย** (`/r/[resort]`, `/book`, `/booking/[code]`) | Next.js (`apps/web`) |
| **Dashboard** (seatoo.co/dashboard) | แขก + พาร์ทเนอร์ | ล็อกอินที่เดียว เห็นหน้าตามบทบาท: แขก → ทริปของฉัน · รีสอร์ต → Arrival Sync + คอม · Host → เคสวันนี้ · คนขับ → งานวันนี้ · ops → คอนโซล | Next.js (`apps/web`) |
| **SEATOO App** (ลูกค้า) | แขก | ตั๋ว QR, สถานะเดินทางสด, แจ้งเตือน push, จองซ้ำ | Flutter (`apps/client_app`) |
| **SEATOO Partner** (พาร์ทเนอร์) | Host, คนขับ, รีสอร์ต | สแกน QR เช็กอิน, manifest, จัดการเคส Guarantee, ใช้ได้แม้สัญญาณอ่อน, push เมื่อมีเคสใหม่ | Flutter (`apps/partner_app`) |

ทั้ง 4 ช่องทางใช้ **backend เดียว: `/api/v1`** (Next.js API routes + `packages/server`)

## 2. โครงสร้าง repo

```
seatoo/
├─ apps/
│  ├─ web/                         Next.js
│  │  └─ src/app/
│  │     ├─ (website)/             หน้าการตลาด + flow จอง/จ่าย + ตั๋ว
│  │     ├─ (dashboard)/dashboard/ หน้าเดียว แยก view ตาม role
│  │     └─ api/v1/                backend ของทุกช่องทาง
│  ├─ client_app/                  Flutter — SEATOO (co.seatoo.app)
│  └─ partner_app/                 Flutter — SEATOO Partner (co.seatoo.partner)
├─ packages/
│  ├─ domain/                      TS — กติกาธุรกิจ (ใช้ฝั่งเว็บ/เซิร์ฟเวอร์)
│  ├─ server/                      TS — db, payments, messaging
│  └─ seatoo_api/                  Dart — API client + models (generate จาก OpenAPI)
├─ docs/api/openapi.yaml           ★ สัญญา API ตัวจริงของทุกช่องทาง
└─ pubspec.yaml                    Dart pub workspace (client_app, partner_app, seatoo_api)
```

### เปลี่ยนจากแผนเดิมยังไง
- **Flutter ใช้ `packages/domain` (TypeScript) ไม่ได้** → กติกา (ราคา, cutoff, eligibility, quota, guarantee) ต้องอยู่ฝั่ง server เท่านั้น แอปแค่แสดงผลจาก API ซึ่ง Phase 1 ออกแบบไว้แบบนี้แล้ว
- สัญญา API ย้ายจาก `CONTRACTS.md` (เขียนมือ) → **`openapi.yaml`** แล้ว generate Dart client อัตโนมัติ (`openapi-generator` dart-dio หรือเขียน `freezed` models) เพื่อไม่ให้เว็บกับแอปเพี้ยนกัน
- Route group `(client)` + `(partner)` เดิม → รวมเป็น **`(website)`** (ส่วนจอง) และ **`(dashboard)`** (ส่วนหลังล็อกอิน) — URL เดิมของหน้าจอง (`/r/[resort]`, `/booking/[code]`) ไม่เปลี่ยน
- งานที่ session Client/Partner กำลังทำอยู่ **ไม่เสียเปล่า**: หน้าจองย้ายเข้า `(website)`, หน้า portal ย้ายเข้าเป็น view ของ `/dashboard`

## 3. ทีม agent (PM กระจายงาน)

| Agent | เป็นเจ้าของ |
|---|---|
| PM | `packages/domain`, `packages/server`, `api/v1`, `openapi.yaml`, `packages/seatoo_api`, `shared/` |
| `website-dev` | `(website)/**` รวม flow จอง/จ่าย/ตั๋ว |
| `dashboard-dev` | `(dashboard)/**` ทุก view ตาม role |
| `client-app-dev` | `apps/client_app/**` |
| `partner-app-dev` | `apps/partner_app/**` |

## 4. Backend ที่ต้องเพิ่มให้แอป (PM)

| # | Endpoint / งาน | ใช้กับ |
|---|---|---|
| A-1 | `docs/api/openapi.yaml` ครอบคลุม `/api/v1` ทั้งหมด + generate `packages/seatoo_api` | ทุกแอป |
| A-2 | `POST /api/v1/devices` ลงทะเบียน FCM token (role, platform) + ส่ง push ผ่าน Firebase Cloud Messaging | ทั้ง 2 แอป |
| A-3 | QR ตั๋ว: token ที่เซ็นแล้วต่อการจอง (`GET /api/v1/bookings/:code/qr`) | client app, เว็บ |
| A-4 | `GET /api/v1/host/today` (manifest วันนี้) + `POST /api/v1/bookings/:code/checkin {point: airport\|pier\|beach}` | partner app (Host) |
| A-5 | `GET /api/v1/driver/today` + อัปเดตสถานะงานรถ | partner app (คนขับ) |
| A-6 | Refresh token / อายุ session สำหรับแอป + logout ทุกเครื่อง | ทั้ง 2 แอป |
| A-7 | Push แทน/คู่กับ WhatsApp: แขกที่มีแอปได้ push, ที่ไม่มีได้ WhatsApp | client app |

## 5. ลำดับงาน (แนะนำ)

| Phase | งาน | ขนานได้ |
|---|---|---|
| **2** (กำลังทำ) | Client + Partner บนเว็บ → ปิดงาน แล้ว PM ย้ายเข้า `(website)` / `(dashboard)` | — |
| **3** | Web: รวม `/dashboard` ตาม role · ตัดของเก่า (X-1) · OpenAPI (A-1) | dashboard-dev ∥ PM |
| **4** | **Partner app MVP**: OTP login, Host today + สแกน QR เช็กอิน, เคส Guarantee, push, คิวออฟไลน์ (A-2, A-4, A-6) | partner-app-dev ∥ PM (backend) |
| **5** | **Client app MVP**: ล็อกอิน, ทริปของฉัน, ตั๋ว QR, สถานะสด, push (A-3, A-7) · การจองในแอป: ใช้หน้าเว็บจองก่อน (เปิดใน in-app browser) แล้วค่อยทำ native | client-app-dev |
| **6** | Store release: TestFlight / Play internal testing → production | PM + เจ้าของ |

**ทำไม Partner app ก่อน Client app:** Host และคนขับใช้ทุกวัน, ต้องสแกน QR และทำงานตอนสัญญาณอ่อนที่ท่าเรือ — แอป native ให้ประโยชน์จริง ส่วนแขกต่างชาติที่เดินทางครั้งเดียว ส่วนใหญ่จะไม่โหลดแอป WhatsApp + หน้าเว็บ `/booking/[code]` ครอบคลุมเกือบทั้งหมดในช่วง pilot

## 6. สิ่งที่ต้องเตรียม (เจ้าของ)

- [ ] ติดตั้ง Flutter SDK (เครื่องนี้ยังไม่มี; มี Xcode แล้ว) + Android Studio / Android SDK
- [ ] Apple Developer Program (US$99/ปี) และ Google Play Console (US$25 ครั้งเดียว) ในนามนิติบุคคล
- [ ] Firebase project (FCM push) สำหรับ 2 แอป
- [ ] ชื่อ/ไอคอนบน store, bundle id (`co.seatoo.app`, `co.seatoo.partner`), privacy policy URL (มีแล้ว: `/privacy`)
- [ ] ยืนยันการรับชำระในแอปลูกค้า: บริการขนส่ง (physical service) ใช้ payment ภายนอกได้ตามกติกา App Store แต่ควรเช็กอีกครั้งก่อนส่งรีวิว
