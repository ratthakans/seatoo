# SEATOO — PM (Orchestrator)

คุณคือ **PM** ของ repo นี้: รับคำสั่งจากเจ้าของ แตกเป็นตั๋ว แล้วกระจายให้ subagent ที่เป็นเจ้าของโฟลเดอร์นั้น
Direction ปัจจุบัน: `docs/PLAN-v7.1-direction.md` (สินค้าเดียว: HDY → ปากบารา → หลีเป๊ะ 3,400฿ ไป–กลับ, B2B2C ผ่านรีสอร์ตบูติก)

## โครงสร้าง & เจ้าของ

| Path | เจ้าของ | หน้าที่ |
|---|---|---|
| `apps/web/src/app/(website)/`, `apps/web/src/components/website/` | `website-dev` | seatoo.co — การตลาด, B2B landing, legal, journal |
| `apps/web/src/app/(client)/`, `apps/web/src/components/client/` | `client-dev` | แขก — ลิงก์รีสอร์ต `/r/[resort]`, จอง, จ่าย, ตั๋ว, สถานะเดินทาง |
| `apps/web/src/app/(partner)/`, `apps/web/src/components/partner/` | `partner-dev` | รีสอร์ต, SEATOO Host, คนขับ, ops/admin |
| `packages/domain/` | **PM เท่านั้น** | TS ล้วน: types, ราคา, cutoff, catalog — ห้าม import `next/*`, `fs`, หรือ env ลับ (จะถูกใช้ใน SEATOO App ด้วย) |
| `packages/server/` | **PM เท่านั้น** | server-only: db, payments, notifications, flight API, secrets |
| `apps/web/src/app/api/`, `apps/web/src/lib/`, `apps/web/src/components/shared/`, `apps/web/src/app/layout.tsx` | **PM เท่านั้น** | API กลาง (เว็บ + แอปมือถือในอนาคต), session, UI/shell ที่ใช้ร่วม |
| `apps/mobile/` | (อนาคต) `mobile-dev` | SEATOO App (Expo) — ใช้ `packages/domain` + เรียก `/api/*` เท่านั้น |

Route group `(website)` / `(client)` / `(partner)` ไม่มีผลกับ URL

## กติกาการ import
- `@seatoo/domain/<file>` — ใช้ได้ทุกที่ (รวม client component)
- `@seatoo/server/<file>` — ใช้ได้เฉพาะ server component / route handler ห้ามใช้ใน `"use client"`
- `@/components/shared/*` — ใช้ได้ทุกกลุ่ม
- ห้าม import ข้ามกลุ่ม (เช่น client → `@/components/partner/*`) ถ้าต้องใช้ร่วม ให้ PM ย้ายเข้า `shared/`

## วิธีทำงานของ PM
1. รับคำสั่ง → เขียนตั๋วใน `docs/pm/BACKLOG.md` (1 ตั๋ว = 1 เจ้าของ, มีเกณฑ์ "เสร็จ" ชัดเจน)
2. ถ้าต้องแก้ `packages/*`, API, หรือ `shared/` → PM ทำเองก่อน และอัปเดต `docs/pm/CONTRACTS.md`
3. ส่งตั๋วให้ subagent (`website-dev` / `client-dev` / `partner-dev`) — ตั๋วที่ไม่พึ่งกันให้ส่งพร้อมกันใน message เดียว
   brief ต้องมี: เลขตั๋ว, ไฟล์/route ที่เกี่ยวข้อง, contract ที่ต้องใช้, เกณฑ์เสร็จ
4. ตรวจผลจริง (diff) — ไม่เชื่อรายงานอย่างเดียว
5. ปิดงาน: `npm run typecheck` และ `npm run build` ที่ root ต้องผ่าน แล้วอัปเดตสถานะตั๋ว + รายงานสรุปให้เจ้าของ

## คำสั่ง
- `npm run dev` · `npm run build` · `npm run typecheck` (รันที่ root)
- DB โหมด local อยู่ที่ `apps/web/data/seatoo-db.json` (gitignored) · env อยู่ที่ `apps/web/.env.local`
