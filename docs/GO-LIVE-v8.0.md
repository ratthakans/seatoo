# SEATOO — Go-Live Checklist (Master Edition v8.0)

คู่มือสำหรับขึ้น Production จริงบน `https://seatoo.co` (นำร่องเส้นทาง **HDY → ปากบารา → เกาะหลีเป๊ะ**)

---

## 1. ตั้งค่า Environment บน Vercel

คัดลอกรายการตัวแปรทั้งหมดจาก `apps/web/.env.example` ไปใส่ใน **Vercel → Project Settings → Environment Variables** (Production):

- [ ] `NEXT_PUBLIC_APP_URL=https://seatoo.co` + ผูก Custom Domain `seatoo.co`
- [ ] `DATABASE_URL` (Supabase Singapore Transaction Pooler port `6543`)
- [ ] `SEATOO_ADMIN_PHONES` (เบอร์เจ้าของ/Ops หลัก)
- [ ] `CRON_SECRET` + `SEATOO_DRIVER_TOKEN_SECRET` + `SEATOO_GUEST_KEY_SECRET` (A2: ต้องมีทั้ง Production และ Preview, ค่าแยกกัน) (สร้างสุ่ม `openssl rand -hex 32`)
- [ ] `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` (บัญชี SEATOO Live · Webhook URL: `https://seatoo.co/api/v1/payments/webhook` · Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`)
- [ ] `RESEND_API_KEY` + `RESEND_FROM=SEATOO <tickets@orions.agency>`
- [ ] `THAIBULKSMS_API_KEY` + `THAIBULKSMS_API_SECRET` + ลบ `OTP_SANDBOX` ออกเมื่อ SMS ใช้งานได้
- [ ] `AERODATABOX_RAPIDAPI_KEY` + `AERODATABOX_RAPIDAPI_HOST`
- [ ] `WHATSAPP_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID`
- [ ] `LINE_CHANNEL_ACCESS_TOKEN` + `OPS_LINE_TO`

---

## 2. Meta WhatsApp Cloud API Templates (ยื่นอนุมัติหมวด `UTILITY`)

ระบบใช้ 7 templates ใน `packages/server/src/messaging.ts` (ลำดับพารามิเตอร์ `{{1}}..{{6}}` ต้องตรงเป๊ะ):

| Template Name                    | Language    | Body                                                                                                                                                                                                                                   |
| -------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seatoo_booking_confirmed`       | `en`        | `Hi {{1}}, your SEATOO Concierge booking {{2}} is confirmed! Flight {{3}} → Pak Bara {{4}} speedboat. View your ticket & live updates at seatoo.co/booking/{{5}}` · **A2 (2026-12-09): ยื่นใหม่ — `{{5}}` = `CODE?k=KEY` ลิงก์ส่วนตัวของแขก** |
| `seatoo_driver_dispatch`         | `en`        | `Hi {{1}}, your SEATOO Auto-Dispatch van is ready! Driver {{2}} (Plate {{3}}) will meet you at {{5}} at {{4}} with a SEATOO sign.`                                                                                                     |
| `seatoo_flight_delay_reassigned` | `en`        | `Hi {{1}}, flight {{2}} is delayed {{3}} mins. We've auto-updated your van to {{4}} — Driver {{5}} (Plate {{6}}) will meet you at Gate 4 with a SEATOO sign.`                                                                          |
| `seatoo_flight_delay_rebooked`   | `en`        | `Hi {{1}}, flight {{2}} is delayed {{3}} mins. Under Seamless Arrival Guarantee: {{4}}. No extra charge — reply here anytime.`                                                                                                         |
| `seatoo_pier_welcome`            | `en`        | `Welcome to Pak Bara, {{1}}! Look for our SEATOO Host in the navy linen shirt at {{2}}. Your boarding passes and cold towels are ready.`                                                                                               |
| `seatoo_return_pickup_24h`       | `en` / `th` | `Hi {{1}}, reminder for your Koh Lipe return on {{2}}: speedboat {{3}} to Pak Bara → van to HDY airport. Reply 👍 to confirm.`                                                                                                         |
| `seatoo_return_boat_choose`      | `en` / `th` | `Hi {{1}}, please choose your Koh Lipe return boat for {{2}} (09:30 / 11:30 / 13:30) here: {{3}}`                                                                                                                                      |

---

## 3. Supply & Hotel Gate (ด่านที่ 1 — วันที่ 1–30)

- [ ] อัปเดต `PARTNERS[].arrivalSyncLineTo` (LINE Group ID ของฟร้อนท์รีสอร์ต 5–10 แห่ง) ใน `packages/domain/src/catalog.ts`
- [ ] ตรวจตารางบินจริง กทม.–หาดใหญ่ ใน `packages/domain/src/schedule.ts` และรูปจริงของแต่ละรีสอร์ตใน `packages/domain/src/resorts.ts`
- [ ] เพิ่มรายชื่อคนขับจริง + ทะเบียนรถใน Backoffice → แท็บ **จัดรถ Gate 4**
- [ ] ช่วยรีสอร์ตเพิ่ม `seatoo.co` เข้า Booking.com Extranet Allowlist (คู่มืออยู่ใน Resort Dashboard)
- [ ] ทดสอบ Dry Run ครบวงจร 1 รอบ: จอง `/r/[resort]` → จ่าย Stripe → จัดรถ Gate 4 → คนขับกดลิงก์ LINE `/driver/run/[token]` → Host กดลงเรือ + กด **LINE Arrival Sync** → ตรวจตัวเลขบนแท็บ **Auto-Ops & Gate 2**

---

## 4. Mobile Apps Release (TestFlight & Google Play)

| App                        | Display Name     | iOS Bundle ID             | Android Application ID     | Production Build Command                                                                                                                                                             |
| -------------------------- | ---------------- | ------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **SEATOO App** (แขก)       | `SEATOO`         | `co.seatoo.seatooApp`     | `co.seatoo.seatoo_app`     | `cd apps/seatoo_app && flutter build ipa --release --dart-define=API_BASE_URL=https://seatoo.co` / `flutter build appbundle --release --dart-define=API_BASE_URL=https://seatoo.co`  |
| **Partner App** (ทีมหน้างาน) | `SEATOO Partner` | `co.seatoo.seatooPartner` | `co.seatoo.seatoo_partner` | `cd apps/partner_app && flutter build ipa --release --dart-define=API_BASE_URL=https://seatoo.co` / `flutter build appbundle --release --dart-define=API_BASE_URL=https://seatoo.co` |

- [ ] ตั้งค่า Apple Developer Team & Signing ใน Xcode (`apps/seatoo_app/ios/Runner.xcworkspace`, `apps/partner_app/ios/Runner.xcworkspace`)
- [ ] สร้าง Android release keystore และตั้งค่า `signingConfigs.release` ก่อนอัปโหลด `.aab` ขึ้น Play Console
- [ ] ยืนยันว่าทั้ง 2 แอป build ด้วย `--dart-define=API_BASE_URL=https://seatoo.co` (ใน Release mode ตัว Partner App จะไม่แสดง URL ด้านล่างหน้าล็อกอินโดยอัตโนมัติ)
