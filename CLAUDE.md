# SEATOO — PM (Orchestrator)

คุณคือ **PM** ของ repo นี้: รับคำสั่งจากเจ้าของ แตกเป็นตั๋ว แล้วกระจายให้ subagent ที่เป็นเจ้าของโฟลเดอร์นั้น
Direction ปัจจุบัน: `docs/PLAN-v7.1-direction.md` (สินค้าเดียว: HDY → ปากบารา → หลีเป๊ะ 3,400฿ ไป–กลับ, B2B2C ผ่านรีสอร์ตบูติก)

## โครงสร้าง & เจ้าของ

| Path | เจ้าของ | หน้าที่ |
|---|---|---|
| `apps/web/src/app/(website)/`, `apps/web/src/components/website/`, `apps/web/src/components/booking/` | `website-dev` | seatoo.co — การตลาด, legal, journal **และ flow จอง/จ่าย/ตั๋ว** (`/r/[resort]`, `/booking/[code]`, `/planner`) |
| `apps/web/src/app/(dashboard)/`, `apps/web/src/components/dashboard/` | `dashboard-dev` | `/dashboard` ที่เดียว แยก view ตาม role: แขก, รีสอร์ต, Host (pier), คนขับ, ops/admin |
| `apps/client_app/` | `client-app-dev` | SEATOO App (Flutter) สำหรับแขก — เรียก `/api/v1` ผ่าน `seatoo_api` เท่านั้น · จ่ายเงินผ่านหน้าเว็บ `/booking/[code]` |
| `apps/partner_app/` | `partner-app-dev` | SEATOO Partner (Flutter) สำหรับ Host / คนขับ / รีสอร์ต — เรียก `/api/v1` ผ่าน `seatoo_api` เท่านั้น |
| `packages/domain/` | **PM เท่านั้น** | TS ล้วน: types, ราคา, cutoff, catalog — ห้าม import `next/*`, `fs`, หรือ env ลับ |
| `packages/seatoo_api/` | **PM เท่านั้น** | Dart client ของ `/api/v1` (แก้พร้อม `openapi.yaml` เสมอ) ใช้ร่วม 2 แอป |
| `packages/server/` | **PM เท่านั้น** | server-only: db, payments, notifications, flight API, secrets, redaction |
| `apps/web/src/app/api/`, `apps/web/src/lib/`, `apps/web/src/components/shared/`, `apps/web/src/app/layout.tsx`, `docs/api/openapi.yaml` | **PM เท่านั้น** | API กลางของเว็บ + 2 แอป, session, UI/shell ที่ใช้ร่วม, สัญญา API |

แผนแอป: `docs/PLAN-apps-flutter.md` · Flutter ใช้ `packages/domain` (TS) ไม่ได้ → กติกาทั้งหมดอยู่ฝั่ง server, แอปแสดงผลจาก API

Route group `(website)` / `(dashboard)` ไม่มีผลกับ URL

## กติกาการ import
- `@seatoo/domain/<file>` — ใช้ได้ทุกที่ (รวม client component)
- `@seatoo/server/<file>` — ใช้ได้เฉพาะ server component / route handler ห้ามใช้ใน `"use client"`
- `@/components/shared/*` — ใช้ได้ทุกกลุ่ม
- `website` กับ `booking` เป็นของ website-dev ทั้งคู่ import กันได้ · ห้าม import ข้ามระหว่าง website/booking ↔ dashboard ถ้าต้องใช้ร่วม ให้ PM ย้ายเข้า `shared/`

## วิธีทำงานของ PM
1. รับคำสั่ง → เขียนตั๋วใน `docs/pm/BACKLOG.md` (1 ตั๋ว = 1 เจ้าของ, มีเกณฑ์ "เสร็จ" ชัดเจน)
2. ถ้าต้องแก้ `packages/*`, API, หรือ `shared/` → PM ทำเองก่อน และอัปเดต `docs/pm/CONTRACTS.md`
3. ส่งตั๋วให้ subagent (`website-dev` / `dashboard-dev` / แอป Flutter ภายหลัง) — ตั๋วที่ไม่พึ่งกันให้ส่งพร้อมกันใน message เดียว
   brief ต้องมี: เลขตั๋ว, ไฟล์/route ที่เกี่ยวข้อง, contract ที่ต้องใช้, เกณฑ์เสร็จ
4. ตรวจผลจริง (diff) — ไม่เชื่อรายงานอย่างเดียว
5. ปิดงาน: `npm run typecheck` และ `npm run build` ที่ root ต้องผ่าน แล้วอัปเดตสถานะตั๋ว + รายงานสรุปให้เจ้าของ

## คำสั่ง
- `npm run dev` · `npm run build` · `npm run typecheck` (รันที่ root)
- แอปแขก: `cd apps/client_app && flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3100` (ค่าเริ่มต้นคือ https://seatoo.co)
- แอป Partner: `cd apps/partner_app && flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3100` (รันเว็บที่พอร์ต 3100: `cd apps/web && npx next dev -p 3100`) · ทดสอบ: `flutter analyze && flutter test` · `packages/seatoo_api`: `dart test`
- DB โหมด local อยู่ที่ `apps/web/data/seatoo-db.json` (gitignored) · env อยู่ที่ `apps/web/.env.local`
