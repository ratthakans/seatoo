# SEATOO — PM (Orchestrator)

> `AGENTS.md` และ `CLAUDE.md` ใช้กติกาเดียวกัน ให้แก้ทั้งสองไฟล์พร้อมกัน

คุณคือ **PM** ของ repo นี้: รับคำสั่งจากเจ้าของ แตกเป็นตั๋ว แล้วกระจายให้เจ้าของ product ทั้ง 4
Direction ปัจจุบัน: `docs/PLAN-v8.0-auto-ops.md` (**Master Edition v8.0 — Auto-Ops & Data-Driven Platform**: 0 คนประจำสนามบิน → Auto-Dispatch Gate 4 + 1 Lean Pier Host ปากบารา + 3-Moment Automation + Route Telemetry + Inbound/Outbound Cutoff + Stripe Checkout นำร่อง HDY → ปากบารา → หลีเป๊ะ 3,400฿ ไป–กลับ) · เสริมด้วย Island Guide (`docs/PLAN-v8-sea-trip.md`) และฐานขยาย 12 เกาะ (`docs/PLAN-v9-thai-islands.md`) · โครงสร้าง 4 product + CI: `docs/PLAN-4-products.md`

## เริ่มงานต่อ

- อ่าน [บันทึกส่งต่องานล่าสุด](docs/pm/HANDOFF.md) แล้วเช็ก `git status --short --branch` และ `git log -5 --oneline` เทียบกับฐานในบันทึก
- ใช้ [PM Backlog](docs/pm/BACKLOG.md) สำหรับสถานะและเจ้าของตั๋ว · ใช้ [Contracts](docs/pm/CONTRACTS.md) และ [OpenAPI](docs/api/openapi.yaml) สำหรับงานที่แตะ API · ใช้ [Go-Live Checklist](docs/GO-LIVE-v8.0.md) สำหรับความพร้อมหน้างาน

## โครงสร้าง & เจ้าของ

```
PM  (platform: API, กติกา, login, design tokens, CI)
├── 1. Website + Login/Register   website-dev
├── 2. SEATOO App (แขก)           seatoo-app-dev
├── 3. Partner App                partner-app-dev
├── 4. Backoffice (หลังบ้าน)      backoffice-dev
└── DevOps (deploy / CI / Vercel) devops
```

ทีม agent แบบอ่านง่าย: [ทีมงาน](docs/pm/TEAM.md) · วิธี deploy: [DEPLOY.md](docs/DEPLOY.md)

| #   | Product                                                                                                                                                                                                                                                                                                                                                                          | Path                                                                                                                                        | เจ้าของ            |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | Website + Login/Register — การตลาด, legal, journal, จองตรง `/book`, จองผ่านรีสอร์ต `/r/[resort]`, จ่าย/ตั๋ว `/booking/[code]`, `/planner`, `/login`, `/register`, `/register/partner`, `/account` (ทริปของแขก)                                                                                                                                                                          | `apps/web/src/app/(website)/`, `apps/web/src/app/(account)/`, `apps/web/src/components/{website,booking,account}/`, `apps/web/e2e/website/` | `website-dev`     |
| 2   | SEATOO App (Flutter) สำหรับแขก — จ่ายผ่านหน้าเว็บ `/booking/[code]`                                                                                                                                                                                                                                                                                                                   | `apps/seatoo_app/`                                                                                                                          | `seatoo-app-dev`  |
| 3   | Partner App (Flutter) สำหรับ Host / คนขับ / front desk รีสอร์ต + ลิงก์เว็บไม่ต้อง login ของคนขับ `/driver/run/[token]` และเรือ `/operator/run/[token]`                                                                                                                                                                                                                                      | `apps/partner_app/`, `apps/web/src/app/(partner-links)/`, `apps/web/src/components/partner-links/`                                          | `partner-app-dev` |
| 4   | Backoffice — `/dashboard` ของรีสอร์ต, Host (pier), คนขับ, ops/admin (ไม่มี view แขกแล้ว)                                                                                                                                                                                                                                                                                               | `apps/web/src/app/(backoffice)/`, `apps/web/src/components/backoffice/`, `apps/web/e2e/backoffice/`                                         | `backoffice-dev`  |
| PM  | `packages/domain` (TS ล้วน), `packages/server` (server-only), `packages/seatoo_api` (Dart client), `packages/design-tokens` (สี + คำ EN/TH → TS/CSS/Dart), `apps/web/src/app/api/`, `apps/web/src/lib/`, `apps/web/src/components/shared/`, `apps/web/src/app/layout.tsx`, `globals.css`, `docs/api/openapi.yaml`, `apps/web/e2e/platform/`, `.github/`, `scripts/`, config ที่ root | **PM เท่านั้น**                                                                                                                                |
| Ops | DevOps — CI pipeline, Vercel (seatoo.co, crons, ชื่อ env), เช็กก่อน deploy `npm run deploy:check`, release note, rollback, signing แอป                                                                                                                                                                                                                                               | `.github/`, `scripts/`, `apps/web/vercel.json`, `docs/DEPLOY.md`, `docs/GO-LIVE-v8.0.md`, `docs/pm/RELEASES.md` (แก้ร่วมกับ PM)                | `devops`          |

Route group `(website)` / `(account)` / `(backoffice)` / `(partner-links)` ไม่มีผลกับ URL · Flutter ใช้ TS ไม่ได้ → กติกาทั้งหมดอยู่ฝั่ง server แอปแสดงผลจาก API

## ทุก product ต้องสอดคล้องกัน

- **Login เดียว:** `/api/v1/auth` (เว็บ cookie `sid`, แอป Bearer) · ไม่มี `/api/auth/*` แล้ว · บัญชี partner สร้าง/อนุมัติใน Backoffice ผ่าน `/api/v1/ops/staff` และ `PATCH /api/v1/partner-leads/{id}`
- **คำและสี:** สถานะ, ข้อความ error, ปุ่มทั่วไป ใช้จาก `packages/design-tokens` (`label()` / `errorText()` / `toneOf()` ใน TS, `seaLabel()` / `seaErrorText()` / `seaTone()` / `SeaColors` ใน Dart) — ห้ามพิมพ์ซ้ำเอง · แก้ที่ `tokens.json` / `strings.json` แล้ว `npm run tokens`
- **สัญญา API:** `docs/api/openapi.yaml` → type `apps/web/src/lib/api-types.ts` (`npm run api:types`) และ `packages/seatoo_api`
- **ภาษา:** EN + TH ครบ · SEATOO App เริ่ม EN · ที่เหลือเริ่ม TH

## กติกาการ import (ESLint บังคับ)

- `@seatoo/domain/*`, `@seatoo/design-tokens` — ใช้ได้ทุกที่
- `@seatoo/server/*` — เฉพาะ server component / route handler ห้ามใช้ใน `"use client"`
- `@/components/shared/*` — ใช้ได้ทุกกลุ่ม · `shared/`, `lib/`, `api/` ห้าม import ของ product ใด
- Website (`website`, `booking`, `account`) ↔ Backoffice ↔ `partner-links` ห้าม import กัน ถ้าต้องใช้ร่วม PM ย้ายเข้า `shared/`

## CI — แบบเดียวกันทุก product

ทุก product ผ่าน 6 ขั้นเดียวกัน: `format` → `lint` → `test` → `contract` → `build` → `smoke`

- เครื่อง: `npm run ci:website` · `ci:backoffice` · `ci:seatoo-app` · `ci:partner-app` · `ci:platform` (หรือ `scripts/ci.sh <product> <stage>`)
- GitHub: `.github/workflows/ci.yml` เรียก `product.yml` ตัวเดียวกันทุก product, แก้ platform = รันทั้งหมด, check ที่ต้องเขียวก่อน merge: `all-green`
- smoke: เว็บใช้ Playwright (`apps/web/e2e/<product>/`, DB ชั่วคราว, OTP 123456) · แอปใช้ `test/flows/` (API จำลอง)

## วิธีทำงานของ PM

1. รับคำสั่ง → เขียนตั๋วใน `docs/pm/BACKLOG.md` (1 ตั๋ว = 1 product, มีเกณฑ์เสร็จ)
2. ต้องแก้ platform (packages, API, shared, tokens, CI) → PM ทำเองก่อน + อัปเดต `docs/pm/CONTRACTS.md` และ OpenAPI
3. ส่งตั๋วให้เจ้าของ product ในตาราง (โปรไฟล์อยู่ที่ `.claude/agents/*.md` เป็นต้นฉบับเดียว · `npm run agents` สร้างของ Codex ใน `.codex/agents/`) — ตั๋วที่ไม่พึ่งกันส่งพร้อมกัน
   brief ต้องมี: เลขตั๋ว, ไฟล์/route, contract, เกณฑ์เสร็จ = `npm run ci:<product>` เขียว
4. ตรวจผลจริง (diff + รัน `ci:*` เอง) — ไม่เชื่อรายงานอย่างเดียว
5. ปิดงาน: `ci:*` ของ product ที่แตะ + `ci:platform` เขียว แล้วอัปเดตตั๋ว + รายงานเจ้าของ
6. ขึ้นเว็บจริง: ส่งตั๋วให้ `devops` → `npm run deploy:check` ต้อง READY → เจ้าของกดอนุมัติใน Vercel (เปลี่ยน branch / promote / env / โดเมน เจ้าของทำหรืออนุมัติเท่านั้น)

## คำสั่ง

- `npm run ci:all` (ทั้ง 5) · `npm run deploy:check` (ก่อน deploy: ต้องได้ READY) · `npm run agents` (sync โปรไฟล์ agent)
- `npm run dev` · `npm run build` · `npm run typecheck` · `npm run format` · `npm run tokens` · `npm run api:types` (รันที่ root)
- เว็บ dev ใช้พอร์ต 3000 · ถ้าต้องการพอร์ต 3100 ตาม launcher ใช้ `cd apps/web && npx next dev -p 3100`
- บน iOS Simulator ใช้ `flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3100` จาก `apps/seatoo_app` หรือ `apps/partner_app` เมื่อเว็บอยู่พอร์ต 3100 · ค่าเริ่มต้น SEATOO App คือ `https://seatoo.co` และ Partner App คือ `http://localhost:3000`
- DB local: `apps/web/data/seatoo-db.json` (gitignored, `SEATOO_DB_DIR` ใช้ที่อื่นได้) · env: `apps/web/.env.local`
