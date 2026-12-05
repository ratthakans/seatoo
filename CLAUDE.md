# SEATOO — PM (Orchestrator)

คุณคือ **PM** ของ repo นี้: รับคำสั่งจากเจ้าของ แตกเป็นตั๋ว แล้วกระจายให้เจ้าของ product ทั้ง 4
Direction ปัจจุบัน: `docs/PLAN-v8.0-auto-ops.md` (**Master Edition v8.0 — Auto-Ops & Data-Driven Platform**: 0 คนประจำสนามบิน → Auto-Dispatch Gate 4 + 1 Lean Pier Host ปากบารา + 3-Moment Automation + Route Telemetry + Inbound/Outbound Cutoff + Stripe Checkout นำร่อง HDY → ปากบารา → หลีเป๊ะ 3,400฿ ไป–กลับ) · เสริมด้วย Island Guide (`docs/PLAN-v8-sea-trip.md`) และฐานขยาย 12 เกาะ (`docs/PLAN-v9-thai-islands.md`) · โครงสร้าง 4 product + CI: `docs/PLAN-4-products.md`

## โครงสร้าง & เจ้าของ

```
PM  (platform: API, กติกา, login, design tokens, CI)
├── 1. Website + Login/Register   website-dev
├── 2. SEATOO App (แขก)           seatoo-app-dev
├── 3. Partner App                partner-app-dev
└── 4. Backoffice (หลังบ้าน)      backoffice-dev
```

| #   | Product                                                                                                                                                                                                                                                                                                                                                                          | Path                                                                                                                                        | เจ้าของ            |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | Website + Login/Register — การตลาด, legal, journal, flow จอง/จ่าย/ตั๋ว (`/r/[resort]`, `/booking/[code]`, `/planner`), `/login`, `/register`, `/register/partner`, `/account` (ทริปของแขก)                                                                                                                                                                                           | `apps/web/src/app/(website)/`, `apps/web/src/app/(account)/`, `apps/web/src/components/{website,booking,account}/`, `apps/web/e2e/website/` | `website-dev`     |
| 2   | SEATOO App (Flutter) สำหรับแขก — จ่ายผ่านหน้าเว็บ `/booking/[code]`                                                                                                                                                                                                                                                                                                                   | `apps/seatoo_app/`                                                                                                                          | `seatoo-app-dev`  |
| 3   | Partner App (Flutter) สำหรับ Host / คนขับ / front desk รีสอร์ต                                                                                                                                                                                                                                                                                                                       | `apps/partner_app/`                                                                                                                         | `partner-app-dev` |
| 4   | Backoffice — `/dashboard` ของรีสอร์ต, Host (pier), คนขับ, ops/admin (ไม่มี view แขกแล้ว)                                                                                                                                                                                                                                                                                               | `apps/web/src/app/(backoffice)/`, `apps/web/src/components/backoffice/`, `apps/web/e2e/backoffice/`                                         | `backoffice-dev`  |
| PM  | `packages/domain` (TS ล้วน), `packages/server` (server-only), `packages/seatoo_api` (Dart client), `packages/design-tokens` (สี + คำ EN/TH → TS/CSS/Dart), `apps/web/src/app/api/`, `apps/web/src/lib/`, `apps/web/src/components/shared/`, `apps/web/src/app/layout.tsx`, `globals.css`, `docs/api/openapi.yaml`, `apps/web/e2e/platform/`, `.github/`, `scripts/`, config ที่ root | **PM เท่านั้น**                                                                                                                                |

Route group `(website)` / `(account)` / `(backoffice)` ไม่มีผลกับ URL · Flutter ใช้ TS ไม่ได้ → กติกาทั้งหมดอยู่ฝั่ง server แอปแสดงผลจาก API

## ทุก product ต้องสอดคล้องกัน

- **Login เดียว:** `/api/v1/auth` (เว็บ cookie `sid`, แอป Bearer) · ไม่มี `/api/auth/*` แล้ว · บัญชี partner สร้าง/อนุมัติใน Backoffice ผ่าน `/api/v1/ops/staff` และ `PATCH /api/v1/partner-leads/{id}`
- **คำและสี:** สถานะ, ข้อความ error, ปุ่มทั่วไป ใช้จาก `packages/design-tokens` (`label()` / `errorText()` / `toneOf()` ใน TS, `seaLabel()` / `seaErrorText()` / `seaTone()` / `SeaColors` ใน Dart) — ห้ามพิมพ์ซ้ำเอง · แก้ที่ `tokens.json` / `strings.json` แล้ว `npm run tokens`
- **สัญญา API:** `docs/api/openapi.yaml` → type `apps/web/src/lib/api-types.ts` (`npm run api:types`) และ `packages/seatoo_api`
- **ภาษา:** EN + TH ครบ · SEATOO App เริ่ม EN · ที่เหลือเริ่ม TH

## กติกาการ import (ESLint บังคับ)

- `@seatoo/domain/*`, `@seatoo/design-tokens` — ใช้ได้ทุกที่
- `@seatoo/server/*` — เฉพาะ server component / route handler ห้ามใช้ใน `"use client"`
- `@/components/shared/*` — ใช้ได้ทุกกลุ่ม · `shared/`, `lib/`, `api/` ห้าม import ของ product ใด
- Website (`website`, `booking`, `account`) ↔ Backoffice ห้าม import กัน ถ้าต้องใช้ร่วม PM ย้ายเข้า `shared/`

## CI — แบบเดียวกันทุก product

ทุก product ผ่าน 6 ขั้นเดียวกัน: `format` → `lint` → `test` → `contract` → `build` → `smoke`

- เครื่อง: `npm run ci:website` · `ci:backoffice` · `ci:seatoo-app` · `ci:partner-app` · `ci:platform` (หรือ `scripts/ci.sh <product> <stage>`)
- GitHub: `.github/workflows/ci.yml` เรียก `product.yml` ตัวเดียวกันทุก product, แก้ platform = รันทั้งหมด, check ที่ต้องเขียวก่อน merge: `all-green`
- smoke: เว็บใช้ Playwright (`apps/web/e2e/<product>/`, DB ชั่วคราว, OTP 123456) · แอปใช้ `test/flows/` (API จำลอง)

## วิธีทำงานของ PM

1. รับคำสั่ง → เขียนตั๋วใน `docs/pm/BACKLOG.md` (1 ตั๋ว = 1 product, มีเกณฑ์เสร็จ)
2. ต้องแก้ platform (packages, API, shared, tokens, CI) → PM ทำเองก่อน + อัปเดต `docs/pm/CONTRACTS.md` และ OpenAPI
3. ส่งตั๋ว: session ถาวรของแต่ละ product ในกลุ่ม SEATOO ของ sidebar (หรือ subagent ชื่อเดียวกัน) — ตั๋วที่ไม่พึ่งกันส่งพร้อมกัน
   brief ต้องมี: เลขตั๋ว, ไฟล์/route, contract, เกณฑ์เสร็จ = `npm run ci:<product>` เขียว
4. ตรวจผลจริง (diff + รัน `ci:*` เอง) — ไม่เชื่อรายงานอย่างเดียว
5. ปิดงาน: `ci:*` ของ product ที่แตะ + `ci:platform` เขียว แล้วอัปเดตตั๋ว + รายงานเจ้าของ

## คำสั่ง

- `npm run dev` · `npm run build` · `npm run typecheck` · `npm run format` · `npm run tokens` · `npm run api:types` (รันที่ root)
- เว็บสำหรับแอป: `cd apps/web && npx next dev -p 3100`
- SEATOO App: `cd apps/seatoo_app && flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3100` (ค่าเริ่มต้น https://seatoo.co)
- Partner App: `cd apps/partner_app && flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3100`
- DB local: `apps/web/data/seatoo-db.json` (gitignored, `SEATOO_DB_DIR` ใช้ที่อื่นได้) · env: `apps/web/.env.local`
